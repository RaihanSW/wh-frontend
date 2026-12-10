import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

const createEmptyBlockLayout = (key) => ({
  key,
  block_name: "",
  floor: "",
  x_sum: "0",
  y_sum: "0",
  saved: false,
});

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

const getServiceList = (response) => {
  const data = getServiceData(response);
  if (!Array.isArray(data)) {
    throw new Error("Format daftar block-layout dari server tidak sesuai.");
  }
  return data;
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

const WarehouseDetail = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const nextBlockLayoutKey = useRef(1);

  const [warehouseForm, setWarehouseForm] = useState({
    name: "",
    code: "",
    address: "",
    ttl_area: "",
  });
  const [blockLayoutForms, setBlockLayoutForms] = useState([
    createEmptyBlockLayout(0),
  ]);
  const [existingBlockLayouts, setExistingBlockLayouts] = useState([]);
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isEditDataLoaded, setIsEditDataLoaded] = useState(!isEditMode);
  const [reloadDetail, setReloadDetail] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadWarehouse = async () => {
      if (!isEditMode) {
        setWarehouseForm({ name: "", code: "", address: "", ttl_area: "" });
        setBlockLayoutForms([createEmptyBlockLayout(0)]);
        setExistingBlockLayouts([]);
        nextBlockLayoutKey.current = 1;
        setError("");
        setSuccess("");
        setIsLoading(false);
        setIsEditDataLoaded(true);
        return;
      }

      setIsLoading(true);
      setIsEditDataLoaded(false);
      setError("");

      try {
        const backendStorage = getBackendStorage();
        const [warehouseResponse, blockLayoutResponse] = await Promise.all([
          axios.get(`${backendStorage}/warehouse/${encodeURIComponent(id)}`),
          axios.get(`${backendStorage}/block-layout`, {
            params: { warehouse_id: id },
          }),
        ]);
        const warehouseData = getServiceData(warehouseResponse);
        const blockLayoutData = getServiceList(blockLayoutResponse);

        if (isMounted) {
          setWarehouseForm({
            name: warehouseData.name || "",
            code: warehouseData.code || "",
            address: warehouseData.address || "",
            ttl_area:
              warehouseData.ttl_area == null
                ? ""
                : String(warehouseData.ttl_area),
          });
          setExistingBlockLayouts(blockLayoutData);
          setBlockLayoutForms([]);
          nextBlockLayoutKey.current = 0;
          setIsEditDataLoaded(true);
        }
      } catch (requestError) {
        if (isMounted) {
          setError(
            getErrorMessage(requestError, "Gagal memuat detail warehouse.")
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadWarehouse();

    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, reloadDetail]);

  const handleWarehouseChange = (event) => {
    const { name, value } = event.target;
    setWarehouseForm((current) => ({ ...current, [name]: value }));
  };

  const handleBlockLayoutChange = (key, event) => {
    const { name, value } = event.target;
    setBlockLayoutForms((current) =>
      current.map((layout) =>
        layout.key === key ? { ...layout, [name]: value } : layout
      )
    );
  };

  const handleAddBlockLayout = () => {
    const key = nextBlockLayoutKey.current;
    nextBlockLayoutKey.current += 1;
    setBlockLayoutForms((current) => [
      ...current,
      createEmptyBlockLayout(key),
    ]);
  };

  const handleRemoveBlockLayout = (key) => {
    setBlockLayoutForms((current) =>
      current.filter((layout) => layout.key !== key)
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);
    let warehouseUpdated = false;

    try {
      const backendStorage = getBackendStorage();
      const warehousePayload = {
        name: warehouseForm.name.trim(),
        code: warehouseForm.code.trim(),
        address: warehouseForm.address.trim() || null,
        ttl_area:
          warehouseForm.ttl_area === "" ? null : Number(warehouseForm.ttl_area),
      };

      if (isEditMode) {
        const response = await axios.put(
          `${backendStorage}/warehouse/${encodeURIComponent(id)}`,
          warehousePayload
        );
        getServiceResult(response);
        warehouseUpdated = true;

        for (const layout of blockLayoutForms) {
          if (layout.saved) {
            continue;
          }

          const layoutResponse = await axios.post(
            `${backendStorage}/block-layout`,
            {
              warehouse_id: Number(id),
              block_name: layout.block_name.trim(),
              floor: layout.floor.trim() || null,
              x_sum: 0,
              y_sum: 0,
            }
          );
          getServiceData(layoutResponse);
          setBlockLayoutForms((current) =>
            current.map((currentLayout) =>
              currentLayout.key === layout.key
                ? { ...currentLayout, saved: true }
                : currentLayout
            )
          );
        }

        setSuccess(
          blockLayoutForms.length > 0
            ? "Warehouse dan block-layout baru berhasil disimpan."
            : "Warehouse berhasil diperbarui."
        );
        return;
      }

      const response = await axios.post(
        `${backendStorage}/warehouse`,
        {
          ...warehousePayload,
          block_layouts: blockLayoutForms.map((layout) => ({
            block_name: layout.block_name.trim(),
            floor: layout.floor.trim() || null,
            x_sum: 0,
            y_sum: 0,
          })),
        }
      );
      const createdWarehouse = getServiceData(response);
      if (!createdWarehouse.id) {
        throw new Error("Respons create warehouse tidak berisi ID.");
      }

      navigate(`/Master/Warehouse/Detail/${createdWarehouse.id}`, {
        replace: true,
      });
    } catch (requestError) {
      const message = getErrorMessage(
        requestError,
        "Gagal menyimpan data warehouse."
      );
      setError(
        isEditMode && warehouseUpdated
          ? `Warehouse berhasil diperbarui, tetapi sebagian block-layout baru gagal disimpan. ${message}`
          : message
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-[100px] flex justify-center px-4">
        <p className="text-gray-600">Memuat detail warehouse...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-[100px] pb-20 px-4 sm:px-6 lg:px-8 font-sans text-slate-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {isEditMode ? "Edit Warehouse" : "Tambah Warehouse"}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isEditMode
                ? "Perbarui informasi warehouse. Block-layout ditampilkan sebagai daftar."
                : "Lengkapi informasi warehouse dan block-layout."}
            </p>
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
            {isEditMode && !isEditDataLoaded && (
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
              <h2 className="mb-6 text-sm font-semibold uppercase tracking-wider text-slate-800">
                Informasi Warehouse
              </h2>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="warehouse-name"
                    className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                  >
                    Nama Warehouse
                  </label>
                  <input
                    id="warehouse-name"
                    name="name"
                    type="text"
                    value={warehouseForm.name}
                    onChange={handleWarehouseChange}
                    required
                    maxLength={64}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Masukkan nama warehouse"
                  />
                </div>
                <div>
                  <label
                    htmlFor="warehouse-code"
                    className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                  >
                    Kode Warehouse
                  </label>
                  <input
                    id="warehouse-code"
                    name="code"
                    type="text"
                    value={warehouseForm.code}
                    onChange={handleWarehouseChange}
                    required
                    maxLength={32}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Masukkan kode warehouse"
                  />
                </div>
                <div>
                  <label
                    htmlFor="warehouse-address"
                    className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                  >
                    Alamat
                  </label>
                  <textarea
                    id="warehouse-address"
                    name="address"
                    value={warehouseForm.address}
                    onChange={handleWarehouseChange}
                    rows={3}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Masukkan alamat warehouse"
                  />
                </div>
                <div>
                  <label
                    htmlFor="warehouse-area"
                    className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                  >
                    Total Area
                  </label>
                  <input
                    id="warehouse-area"
                    name="ttl_area"
                    type="number"
                    min="0"
                    step="1"
                    value={warehouseForm.ttl_area}
                    onChange={handleWarehouseChange}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                    placeholder="Masukkan total area"
                  />
                </div>
              </div>
            </div>
          </section>

          {isEditMode && (
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
              <div className="border-b border-slate-100 bg-slate-50/50 p-6 sm:p-8">
                <h2 className="mb-5 text-sm font-semibold uppercase tracking-wider text-slate-800">
                  Block-layout
                </h2>
                {existingBlockLayouts.length > 0 ? (
                  <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {existingBlockLayouts.map((layout) => (
                      <li
                        key={layout.id}
                        className="rounded-lg border border-slate-200 bg-white p-4"
                      >
                        <p className="font-semibold text-slate-800">
                          {layout.block_name}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {layout.floor
                            ? `Lantai: ${layout.floor}`
                            : "Lantai tidak ditentukan"}
                          {layout.x_sum != null &&
                            layout.y_sum != null &&
                            ` · Ukuran: ${layout.x_sum} x ${layout.y_sum}`}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-slate-500">
                    Belum ada block-layout untuk warehouse ini.
                  </p>
                )}
              </div>
            </section>
          )}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
              <div className="border-b border-slate-100 bg-slate-50/50 p-6 sm:p-8">
                <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-800">
                    {isEditMode ? "Tambah Block-layout" : "Block-layout Baru"}
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddBlockLayout}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
                  >
                    <Plus size={16} />
                    Tambah Block-layout
                  </button>
                </div>

                <div className="space-y-4">
                  {blockLayoutForms.map((layout, index) => (
                    <div
                      key={layout.key}
                      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
                    >
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold text-slate-700">
                          Block-layout {index + 1}
                        </h3>
                        {layout.saved ? (
                          <span className="text-xs font-medium text-green-700">
                            Tersimpan
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleRemoveBlockLayout(layout.key)}
                            aria-label={`Hapus block-layout ${index + 1}`}
                            className="rounded-md p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label
                            htmlFor={`block-name-${layout.key}`}
                            className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                          >
                            Nama Block
                          </label>
                          <input
                            id={`block-name-${layout.key}`}
                            name="block_name"
                            type="text"
                            value={layout.block_name}
                            onChange={(event) =>
                              handleBlockLayoutChange(layout.key, event)
                            }
                            required
                            disabled={layout.saved}
                            maxLength={32}
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
                            placeholder="Contoh: Blok A"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`block-floor-${layout.key}`}
                            className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                          >
                            Lantai
                          </label>
                          <input
                            id={`block-floor-${layout.key}`}
                            name="floor"
                            type="text"
                            value={layout.floor}
                            onChange={(event) =>
                              handleBlockLayoutChange(layout.key, event)
                            }
                            disabled={layout.saved}
                            maxLength={32}
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
                            placeholder="Contoh: Lantai 1"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`block-x-sum-${layout.key}`}
                            className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                          >
                            Jumlah Baris X
                          </label>
                          <input
                            id={`block-x-sum-${layout.key}`}
                            name="x_sum"
                            type="number"
                            min="0"
                            step="1"
                            value={layout.x_sum}
                            disabled
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`block-y-sum-${layout.key}`}
                            className="mb-1.5 block text-xs font-semibold uppercase text-slate-600"
                          >
                            Jumlah Kolom Y
                          </label>
                          <input
                            id={`block-y-sum-${layout.key}`}
                            name="y_sum"
                            type="number"
                            min="0"
                            step="1"
                            value={layout.y_sum}
                            disabled
                            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate("/Master/Warehouse")}
              className="rounded-md border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving || (isEditMode && !isEditDataLoaded)}
              className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving
                ? "Menyimpan..."
                : isEditMode
                  ? "Simpan Perubahan"
                  : "Simpan Warehouse"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WarehouseDetail;
