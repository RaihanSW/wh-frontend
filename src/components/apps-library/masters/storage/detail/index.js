import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import "../../../dashboard/storage/storage.css";

const getServiceResult = (response) => {
  const result = response.data?.warehouse?.results;

  if (result?.is_success !== true) {
    throw new Error(result?.message || "Permintaan gagal diproses.");
  }

  return result;
};

const getServiceData = (response) => {
  const result = getServiceResult(response);
  if (result.data === undefined || result.data === null) {
    throw new Error("Respons server tidak berisi data.");
  }
  return result.data;
};

const getErrorMessage = (error, fallbackMessage) =>
  error?.response?.data?.warehouse?.results?.message ||
  error?.message ||
  fallbackMessage;

const getBackendStorage = () => {
  const backendStorage = process.env.REACT_APP_BACKEND_STORAGE;
  if (!backendStorage) {
    throw new Error("REACT_APP_BACKEND_STORAGE belum dikonfigurasi.");
  }
  return backendStorage.replace(/\/+$/, "");
};

const normalizeStatus = (status) =>
  String(status ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "");

const getPlotTileClass = (status) => {
  switch (normalizeStatus(status)) {
    case "empty":
    case "available":
    case "ready":
      return "storage-plot-tile--empty text-slate-800";
    case "occupied":
    case "full":
    case "inuse":
    case "used":
      return "storage-plot-tile--occupied text-slate-800";
    case "maintenance":
      return "border-amber-400 bg-amber-200 text-amber-950 shadow-[0_3px_0_rgba(251,191,36,0.85),0_6px_9px_rgba(180,83,9,0.28)]";
    case "unavailable":
      return "border-gray-950 bg-gradient-to-br from-gray-600 via-gray-900 to-black text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),0_3px_0_rgba(0,0,0,0.9),0_6px_9px_rgba(0,0,0,0.4)]";
    case "road":
      return "storage-plot-tile--road text-slate-700";
    default:
      return "border-slate-400 bg-slate-300 text-slate-800 shadow-[0_2px_0_rgba(148,163,184,0.75),0_4px_7px_rgba(51,65,85,0.2)]";
  }
};

const StorageDetail = () => {
  const { uid } = useParams();
  const navigate = useNavigate();
  const [storage, setStorage] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(uid));
  const [error, setError] = useState("");
  const [reloadDetail, setReloadDetail] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadStorage = async () => {
      if (!uid) {
        setStorage(null);
        setError("UID storage tidak ditemukan.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const backendStorage = getBackendStorage();
        const response = await axios.get(
          `${backendStorage}/storage/${encodeURIComponent(uid)}`
        );
        const data = getServiceData(response);

        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Format detail storage dari server tidak sesuai.");
        }

        if (isMounted) {
          setStorage(data);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(getErrorMessage(requestError, "Gagal memuat detail storage."));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadStorage();

    return () => {
      isMounted = false;
    };
  }, [uid, reloadDetail]);

  const status = storage?.status_name ?? storage?.status ?? "Unknown";
  const storageName = storage?.name ?? storage?.storage_name ?? "Storage";
  const plotLabel = storage?.name ?? storage?.uid ?? uid ?? "Storage";
  const plotPosition =
    storage?.x_row != null || storage?.y_row != null
      ? `X: ${storage?.x_row ?? "-"}, Y: ${storage?.y_row ?? "-"}`
      : "-";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-[100px] flex justify-center px-4">
        <p className="text-gray-600">Memuat detail storage...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-[100px] pb-20 px-4 sm:px-6 lg:px-8 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
          <h1 className="text-3xl font-bold text-slate-800">Detail Storage</h1>
          <button
            type="button"
            onClick={() => navigate("/Master/Storage")}
            className="inline-flex items-center gap-2 self-start rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ArrowLeft size={16} />
            Kembali
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
          >
            {error}
            {uid && (
              <button
                type="button"
                onClick={() => setReloadDetail((current) => current + 1)}
                className="ml-3 font-semibold underline"
              >
                Coba muat lagi
              </button>
            )}
          </div>
        )}

        {storage && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
            <div className="border-b border-slate-100 bg-slate-50/50 p-6 sm:p-8">
              <h2 className="mb-6 text-md font-bold uppercase tracking-wider text-[#345D98]">
                Informasi Storage
              </h2>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
                  <h3 className="mb-1 text-base font-semibold text-slate-800">
                    Plot Storage
                  </h3>
                  <p className="mb-4 text-sm text-slate-500">
                    Status plot: {String(status)}
                  </p>
                  <div className="flex min-h-64 items-center justify-center rounded-lg border border-slate-100 bg-slate-50 p-4">
                    <button
                      type="button"
                      disabled
                      title={`${plotLabel} - ${String(status)}`}
                      aria-label={`${plotLabel} - ${String(status)}`}
                      className={`storage-plot-tile flex h-48 w-48 flex-col items-center justify-center rounded-xl p-4 text-center shadow-lg disabled:cursor-default ${getPlotTileClass(
                        status
                      )}`}
                    >
                      <span className="break-words text-xl font-bold">
                        {plotLabel}
                      </span>
                      <span className="mt-2 text-sm font-semibold">
                        {String(status)}
                      </span>
                    </button>
                  </div>
                </div>
                <div className="grid min-w-0 grid-cols-1 content-start gap-5 md:grid-cols-2">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase text-slate-600">
                      UID
                    </p>
                    <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
                      {storage.uid ?? uid}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase text-slate-600">
                      Nama Storage
                    </p>
                    <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
                      {storageName}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase text-slate-600">
                      Status
                    </p>
                    <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
                      {String(status)}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase text-slate-600">
                      Block Layout
                    </p>
                    <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
                      {storage.block_name ??
                        storage.block_layout_name ??
                        storage.block_id ??
                        "-"}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase text-slate-600">
                      Posisi Plot
                    </p>
                    <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800">
                      {plotPosition}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default StorageDetail;
