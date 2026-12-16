import React, { useEffect, useState } from "react";
import { FaCubes, FaWarehouse } from "react-icons/fa";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const getListData = (response) => {
  const result = response.data?.warehouse?.results;

  if (result?.is_success === false) {
    throw new Error(result.message || "Gagal memuat data dari server.");
  }

  if (!Array.isArray(result?.data)) {
    throw new Error("Format data dari server tidak sesuai.");
  }

  return result.data;
};

const getErrorMessage = (error, fallbackMessage) =>
  error?.response?.data?.warehouse?.results?.message ||
  error?.message ||
  fallbackMessage;

const WarehouseList = () => {
  const [warehouses, setWarehouses] = useState([]);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(true);
  const [warehouseError, setWarehouseError] = useState("");
  const [reloadWarehouses, setReloadWarehouses] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [searchKeywords, setSearchKeywords] = useState("");
  const [expandedWarehouseId, setExpandedWarehouseId] = useState(null);
  const [blockLayouts, setBlockLayouts] = useState({});
  const [loadingBlockLayouts, setLoadingBlockLayouts] = useState({});
  const [blockLayoutErrors, setBlockLayoutErrors] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const fetchWarehouses = async () => {
      setIsLoadingWarehouses(true);
      setWarehouseError("");

      try {
        const backendStorage = process.env.REACT_APP_BACKEND_STORAGE;
        if (!backendStorage) {
          throw new Error("REACT_APP_BACKEND_STORAGE belum dikonfigurasi.");
        }

        const requestConfig = searchKeywords
          ? { params: { keywords: searchKeywords } }
          : undefined;
        const response = await axios.get(
          `${backendStorage.replace(/\/+$/, "")}/warehouse`,
          requestConfig
        );
        const warehouseData = getListData(response);

        if (isMounted) {
          setWarehouses(warehouseData);
        }
      } catch (error) {
        if (isMounted) {
          setWarehouseError(
            getErrorMessage(error, "Gagal memuat data warehouse.")
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingWarehouses(false);
        }
      }
    };

    fetchWarehouses();

    return () => {
      isMounted = false;
    };
  }, [reloadWarehouses, searchKeywords]);

  const handleWarehouseSearch = (event) => {
    event.preventDefault();
    setSearchKeywords(searchInput.trim());
    setReloadWarehouses((current) => current + 1);
    setExpandedWarehouseId(null);
  };

  const handleAddWarehouse = () => {
    navigate("/Master/Warehouse/Detail");
  };

  const loadBlockLayouts = async (warehouseId) => {
    setLoadingBlockLayouts((current) => ({ ...current, [warehouseId]: true }));
    setBlockLayoutErrors((current) => ({ ...current, [warehouseId]: "" }));

    try {
      const backendStorage = process.env.REACT_APP_BACKEND_STORAGE;
      if (!backendStorage) {
        throw new Error("wh-storage-service belum dikonfigurasi.");
      }

      const response = await axios.get(
        `${backendStorage.replace(/\/+$/, "")}/block-layout`,
        { params: { warehouse_id: warehouseId } }
      );
      const layoutData = getListData(response);

      setBlockLayouts((current) => ({
        ...current,
        [warehouseId]: layoutData,
      }));
    } catch (error) {
      setBlockLayoutErrors((current) => ({
        ...current,
        [warehouseId]: getErrorMessage(
          error,
          "Gagal memuat data block-layout."
        ),
      }));
    } finally {
      setLoadingBlockLayouts((current) => ({
        ...current,
        [warehouseId]: false,
      }));
    }
  };

  const handleWarehouseToggle = (warehouseId) => {
    const willExpand = expandedWarehouseId !== warehouseId;
    setExpandedWarehouseId(willExpand ? warehouseId : null);

    const hasLoadedLayouts = Object.prototype.hasOwnProperty.call(
      blockLayouts,
      warehouseId
    );
    if (willExpand && !hasLoadedLayouts && !loadingBlockLayouts[warehouseId]) {
      loadBlockLayouts(warehouseId);
    }
  };

  return (
    <div className="min-h-screen pt-[100px] pb-12 px-4 sm:px-8 font-sans text-gray-900">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Warehouse List</h1>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex">
              <FaWarehouse className="text-blue-500 text-3xl shrink-0" />
              <h2 className="ml-2 text-gray-900 font-bold text-xl tracking-tight">
                List Warehouse
              </h2>
            </div>
            
            <button
              type="button"
              onClick={handleAddWarehouse}
              className="rounded-lg bg-[#B8D4FA] px-4 py-2 font-semibold text-blue-900 transition-colors hover:bg-[#A6C8F3]"
            >
              + Tambah Warehouse
            </button>
          </div>

          <div className="px-6 py-5 border-b border-gray-200">
            <form
              onSubmit={handleWarehouseSearch}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari warehouse..."
                aria-label="Cari warehouse"
                className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Cari
              </button>
            </form>
          </div>

          {isLoadingWarehouses ? (
            <div className="flex justify-center items-center py-12">
              <p className="text-gray-500">Memuat data warehouse...</p>
            </div>
          ) : warehouseError ? (
            <div className="flex flex-col items-center gap-3 py-12 px-6">
              <p className="text-red-600 text-center">{warehouseError}</p>
              <button
                type="button"
                onClick={() => setReloadWarehouses((current) => current + 1)}
                className="text-blue-600 font-semibold hover:text-blue-700"
              >
                Coba lagi
              </button>
            </div>
          ) : warehouses.length === 0 ? (
            <div className="flex justify-center items-center py-12">
              <p className="text-gray-500">Belum ada data warehouse.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {warehouses.map((warehouse, index) => {
                const isExpanded = expandedWarehouseId === warehouse.id;

                return (
                  <div key={warehouse.id}>
                    <div className="group flex items-center gap-3 px-6 py-5 hover:bg-[#B8D4FA] transition-colors">
                      <span className="w-8 shrink-0 text-sm font-semibold text-blue-700 group-hover:text-black">
                        {index + 1}.
                      </span>
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => handleWarehouseToggle(warehouse.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="block text-gray-900 font-semibold">
                          {warehouse.name}
                        </span>
                        <span className="block text-sm text-gray-700 mt-1">
                          {warehouse.code}
                          {warehouse.address ? ` · ${warehouse.address}` : ""}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/Master/Warehouse/Detail/${warehouse.id}`)
                        }
                        className="shrink-0 rounded-lg border border-blue-200 bg-[#B8D4FA] px-3 py-2 text-sm font-semibold text-blue-700 transition-colors group-hover:bg-white"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        aria-label={`${
                          isExpanded ? "Tutup" : "Buka"
                        } block-layout ${warehouse.name}`}
                        aria-expanded={isExpanded}
                        aria-controls={`block-layouts-${warehouse.id}`}
                        onClick={() => handleWarehouseToggle(warehouse.id)}
                        className="shrink-0 p-2"
                      >
                        <span
                          aria-hidden="true"
                          className={`block text-blue-600 text-xl transition-transform ${
                            isExpanded ? "rotate-90" : ""
                          }`}
                        >
                          &gt;
                        </span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div
                        id={`block-layouts-${warehouse.id}`}
                        className="bg-[#F5F7FB] px-6 py-5 border-t border-gray-100"
                      >
                        <h3 className="text-sm font-bold text-gray-700 mb-3">
                          Block layout
                        </h3>

                        {loadingBlockLayouts[warehouse.id] ? (
                          <p className="text-sm text-gray-500">
                            Memuat block-layout...
                          </p>
                        ) : blockLayoutErrors[warehouse.id] ? (
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="text-sm text-red-600">
                              {blockLayoutErrors[warehouse.id]}
                            </p>
                            <button
                              type="button"
                              onClick={() => loadBlockLayouts(warehouse.id)}
                              className="text-sm text-blue-600 font-semibold hover:text-blue-700"
                            >
                              Coba lagi
                            </button>
                          </div>
                        ) : blockLayouts[warehouse.id]?.length > 0 ? (
                          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {blockLayouts[warehouse.id].map((layout) => (
                              <button
                                type="button"
                                key={layout.id}
                                onClick={() =>
                                  navigate(
                                    `/Master/BlockLayout/Detail/${encodeURIComponent(
                                      layout.id
                                    )}`
                                  )
                                }
                                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-left transition hover:border-blue-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                              >
                                <div className="flex">
                                  <FaCubes className="text-blue-500 text-xl shrink-0" />
                                  <p className="ml-2 font-semibold text-gray-900">
                                    {layout.block_name}
                                  </p>
                                </div>
                  
                                <p className="text-sm text-gray-500 mt-1">
                                  {layout.floor
                                    ? `Lantai: ${layout.floor}`
                                    : "Lantai tidak ditentukan"}
                                  {layout.x_sum != null &&
                                    layout.y_sum != null &&
                                    ` · Ukuran: ${layout.x_sum} x ${layout.y_sum}`}
                                </p>
                              </button>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-gray-500">
                            Belum ada block-layout untuk warehouse ini.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WarehouseList;
