import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowLeft } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import "../../../dashboard/storage/storage.css";

const emptyForm = {
  warehouse_id: "",
  block_name: "",
  floor: "",
  x_sum: "0",
  y_sum: "0",
};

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

const normalizePlotStatus = (plotCell) =>
  String(plotCell?.status_name ?? plotCell ?? "")
    .trim()
    .toLowerCase();

const getPlotCoordinate = (coordinate, fallback) => {
  const parsedCoordinate = Number(coordinate);
  return Number.isInteger(parsedCoordinate) && parsedCoordinate > 0
    ? parsedCoordinate
    : fallback;
};

const getPlotTileClass = (status) => {
  switch (status) {
    case "empty":
      return "storage-plot-tile--empty";
    case "occupied":
      return "storage-plot-tile--occupied";
    case "maintenance":
      return "border-amber-400 bg-amber-200 shadow-[0_3px_0_rgba(251,191,36,0.85),0_6px_9px_rgba(180,83,9,0.28)]";
    case "unavailable":
      return "border-gray-950 bg-gradient-to-br from-gray-600 via-gray-900 to-black shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),0_3px_0_rgba(0,0,0,0.9),0_6px_9px_rgba(0,0,0,0.4)]";
    default:
      return "border-slate-400 bg-slate-300 shadow-[0_2px_0_rgba(148,163,184,0.75),0_4px_7px_rgba(51,65,85,0.2)]";
  }
};

const BlockLayoutDetail = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const [formData, setFormData] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isSaving, setIsSaving] = useState(false);
  const [isDetailLoaded, setIsDetailLoaded] = useState(!isEditMode);
  const [reloadDetail, setReloadDetail] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [plot, setPlot] = useState([]);
  const [isLoadingPlot, setIsLoadingPlot] = useState(false);
  const [plotError, setPlotError] = useState("");
  const [reloadPlot, setReloadPlot] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const loadBlockLayout = async () => {
      if (!isEditMode) {
        setFormData(emptyForm);
        setError("");
        setSuccess("");
        setIsLoading(false);
        setIsDetailLoaded(true);
        return;
      }

      setIsLoading(true);
      setIsDetailLoaded(false);
      setError("");

      try {
        const backendStorage = getBackendStorage();
        const response = await axios.get(
          `${backendStorage}/block-layout/${encodeURIComponent(id)}`
        );
        const data = getServiceData(response);

        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Format detail block-layout dari server tidak sesuai.");
        }

        if (isMounted) {
          setFormData({
            warehouse_id: data.warehouse_id == null ? "" : String(data.warehouse_id),
            block_name: data.block_name || "",
            floor: data.floor || "",
            x_sum: data.x_sum == null ? "0" : String(data.x_sum),
            y_sum: data.y_sum == null ? "0" : String(data.y_sum),
          });
          setIsDetailLoaded(true);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(
            getErrorMessage(requestError, "Gagal memuat detail block-layout.")
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadBlockLayout();

    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, reloadDetail]);

  useEffect(() => {
    let isMounted = true;

    const loadPlot = async () => {
      if (!id) {
        setPlot([]);
        setPlotError("");
        setIsLoadingPlot(false);
        return;
      }

      setIsLoadingPlot(true);
      setPlotError("");

      try {
        const backendStorage = getBackendStorage();
        const response = await axios.get(`${backendStorage}/storage/plot`, {
          params: { block_id: id },
        });
        const data = getServiceData(response);

        if (
          !Array.isArray(data) ||
          data.some((row) => !Array.isArray(row))
        ) {
          throw new Error("Format plot block-layout dari server tidak sesuai.");
        }

        if (isMounted) {
          setPlot(data);
        }
      } catch (requestError) {
        if (isMounted) {
          setPlotError(
            getErrorMessage(requestError, "Gagal memuat plot block-layout.")
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingPlot(false);
        }
      }
    };

    loadPlot();

    return () => {
      isMounted = false;
    };
  }, [id, reloadPlot]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      const backendStorage = getBackendStorage();
      const payload = {
        warehouse_id:
          formData.warehouse_id === "" ? null : Number(formData.warehouse_id),
        block_name: formData.block_name.trim(),
        floor: formData.floor.trim() || null,
        x_sum: Number(formData.x_sum),
        y_sum: Number(formData.y_sum),
      };

      if (isEditMode) {
        const response = await axios.put(
          `${backendStorage}/block-layout/${encodeURIComponent(id)}`,
          payload
        );
        getServiceResult(response);
        setSuccess("Block-layout berhasil diperbarui.");
      } else {
        const response = await axios.post(
          `${backendStorage}/block-layout`,
          payload
        );
        const createdBlockLayout = getServiceData(response);
        if (!createdBlockLayout.id) {
          throw new Error("Respons create block-layout tidak berisi ID.");
        }
        navigate(`/Master/BlockLayout/Detail/${createdBlockLayout.id}`, {
          replace: true,
        });
      }
    } catch (requestError) {
      setError(
        getErrorMessage(
          requestError,
          isEditMode
            ? "Gagal memperbarui block-layout."
            : "Gagal menyimpan block-layout."
        )
      );
    } finally {
      setIsSaving(false);
    }
  };

  const plotCells = plot.flatMap((row, yIndex) =>
    row.map((cell, xIndex) => ({
      cell,
      xCoordinate: getPlotCoordinate(cell?.x_row, xIndex + 1),
      yCoordinate: getPlotCoordinate(cell?.y_row, yIndex + 1),
    }))
  );
  const plotRows = plotCells.reduce(
    (maxRows, plotCell) => Math.max(maxRows, plotCell.yCoordinate),
    0
  );
  const plotColumns = plotCells.reduce(
    (maxColumns, plotCell) => Math.max(maxColumns, plotCell.xCoordinate),
    0
  );
  const hasPlotData = plotCells.length > 0 && plotRows > 0 && plotColumns > 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-[100px] flex justify-center px-4">
        <p className="text-gray-600">Memuat detail block-layout...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-[100px] pb-20 px-4 sm:px-6 lg:px-8 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              {isEditMode ? "Edit Block Layout" : "Tambah Block Layout"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/Master/Warehouse")}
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
            {isEditMode && !isDetailLoaded && (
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
        {success && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700"
          >
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
            <div className="border-b border-slate-100 bg-slate-50/50 p-6 sm:p-8">
              <h2 className="mb-6 text-md font-bold uppercase tracking-wider text-[#345D98]">
                Informasi Block Layout
              </h2>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
                  <h3 className="mb-1 text-base font-semibold text-slate-800">
                    Block Plot
                  </h3>
                  <p className="mb-4 text-sm text-slate-500">
                    X: {plotColumns || Number(formData.x_sum) || 0} kolom · Y:{" "}
                    {plotRows || Number(formData.y_sum) || 0} baris
                  </p>
                  {isLoadingPlot && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      Memuat plot...
                    </p>
                  )}
                  {plotError && (
                    <div className="py-6 text-center">
                      <p role="alert" className="text-sm text-red-600">
                        {plotError}
                      </p>
                      <button
                        type="button"
                        onClick={() => setReloadPlot((current) => current + 1)}
                        className="mt-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Coba lagi
                      </button>
                    </div>
                  )}
                  {!isLoadingPlot &&
                    !plotError &&
                    !hasPlotData &&
                    !Number(formData.x_sum) &&
                    !Number(formData.y_sum) && (
                      <p className="py-8 text-center text-sm text-slate-500">
                        {id
                          ? "Dimensi block-layout belum tersedia."
                          : "Simpan block-layout untuk melihat plot."}
                      </p>
                    )}
                  {!isLoadingPlot &&
                    !plotError &&
                    Number(formData.x_sum) > 0 &&
                    Number(formData.y_sum) > 0 &&
                    !hasPlotData && (
                      <p className="py-8 text-center text-sm text-slate-500">
                        Data plot belum tersedia.
                      </p>
                    )}
                  {!isLoadingPlot &&
                    !plotError &&
                    hasPlotData && (
                      <div className="max-h-[24rem] overflow-x-auto overflow-y-auto">
                        <div
                          className="mx-auto grid w-max gap-2"
                          style={{
                            gridTemplateColumns: `repeat(${plotColumns}, 4.5rem)`,
                            gridTemplateRows: `repeat(${plotRows}, 4.5rem)`,
                          }}
                        >
                          {plotCells.map(
                            ({ cell, xCoordinate, yCoordinate }, index) => {
                              const status = normalizePlotStatus(cell);
                              const isUnavailable = status === "unavailable";
                              const storageUid = cell?.uid;
                              const hasStorageUid = storageUid != null && String(storageUid) !== "";
                              const isDisabled = !hasStorageUid || isUnavailable;
                              const label = String(
                                cell?.status_name ?? cell ?? "Unknown"
                              );
                              const plotName = cell?.name || "";
                              const cellTitle = `X: ${xCoordinate}, Y: ${yCoordinate} - ${label}${
                                plotName ? ` - ${plotName}` : ""
                              }`;
                              const tileClass = `absolute left-0 top-0 z-10 flex h-16 w-16 items-center justify-center overflow-hidden rounded-md storage-plot-tile ${getPlotTileClass(
                                status
                              )}`;
                              const plotNameClass =
                                "block max-w-full break-words px-1 text-center text-sm font-bold leading-tight text-white";

                              return (
                                <div
                                  key={`${yCoordinate}-${xCoordinate}-${index}`}
                                  className="relative h-[4.5rem] w-[4.5rem]"
                                  style={{
                                    gridColumnStart: xCoordinate,
                                    gridRowStart: yCoordinate,
                                  }}
                                >
                                  <button
                                    type="button"
                                    disabled={isDisabled}
                                    onClick={() =>
                                      navigate(
                                        `/Master/Storage/Detail/${encodeURIComponent(
                                          String(storageUid)
                                        )}`
                                      )
                                    }
                                    title={cellTitle}
                                    aria-label={cellTitle}
                                    className={`${tileClass} ${
                                      isDisabled
                                        ? "cursor-not-allowed"
                                        : "cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                    }`}
                                  >
                                    <span className={plotNameClass}>
                                      {plotName}
                                    </span>
                                  </button>
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )}
                  <div className="mt-5 flex flex-wrap justify-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded border border-blue-300 bg-blue-200" />
                      <span className="text-sm text-slate-600">Empty</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded border border-green-300 bg-green-200" />
                      <span className="text-sm text-slate-600">Occupied</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded border border-amber-400 bg-amber-200 shadow-[0_2px_0_rgba(251,191,36,0.85),0_4px_7px_rgba(180,83,9,0.2)]" />
                      <span className="text-sm text-slate-600">
                        Maintenance
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded border-2 border-gray-950 bg-gradient-to-br from-gray-600 via-gray-900 to-black shadow-[inset_0_1px_2px_rgba(255,255,255,0.35),0_3px_0_rgba(0,0,0,0.9)]" />
                      <span className="text-sm text-slate-600">
                        Unavailable
                      </span>
                    </div>
                  </div>
                </div>
                <div className="grid min-w-0 grid-cols-1 content-start gap-5 md:grid-cols-2">
                  <div>
                    <label
                      htmlFor="block-layout-warehouse-id"
                      className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                    >
                      ID Warehouse
                    </label>
                    <input
                      id="block-layout-warehouse-id"
                      name="warehouse_id"
                      type="number"
                      min="1"
                      value={formData.warehouse_id}
                      onChange={handleChange}
                      required
                      readOnly={isEditMode}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 read-only:bg-slate-100"
                      placeholder="Masukkan ID warehouse"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="block-layout-name"
                      className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                    >
                      Nama Block
                    </label>
                    <input
                      id="block-layout-name"
                      name="block_name"
                      type="text"
                      value={formData.block_name}
                      onChange={handleChange}
                      required
                      maxLength={32}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      placeholder="Contoh: Blok A"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="block-layout-floor"
                      className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                    >
                      Lantai
                    </label>
                    <input
                      id="block-layout-floor"
                      name="floor"
                      type="text"
                      value={formData.floor}
                      onChange={handleChange}
                      maxLength={32}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                      placeholder="Contoh: Lantai 1"
                    />
                  </div>
                  <div>
                    {/* empty div for column */}
                  </div>
                  <div>
                    <label
                      htmlFor="block-layout-x-sum"
                      className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                    >
                      Jumlah Baris X
                    </label>
                    <input
                      id="block-layout-x-sum"
                      name="x_sum"
                      type="number"
                      min="0"
                      step="1"
                      value={formData.x_sum}
                      onChange={handleChange}
                      required
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="block-layout-y-sum"
                      className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                    >
                      Jumlah Kolom Y
                    </label>
                    <input
                      id="block-layout-y-sum"
                      name="y_sum"
                      type="number"
                      min="0"
                      step="1"
                      value={formData.y_sum}
                      onChange={handleChange}
                      required
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
              </div>
              
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving || (isEditMode && !isDetailLoaded)}
              className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? "Menyimpan..."
                : isEditMode
                  ? "Simpan Perubahan"
                  : "Simpan Block Layout"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlockLayoutDetail;