import React, { useEffect, useState } from "react";
import {
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaClock,
  FaFileAlt,
  FaTimesCircle,
} from "react-icons/fa";
import axios from "axios";
import "./storage.css";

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

const ClaimList = () => {
    const [summary] = useState({
        total: 0,
        accepted: 0,
        pending: 0,
        returnedOrRejected: 0,
    });
    const [warehouses, setWarehouses] = useState([]);
    const [selectedWarehouseId, setSelectedWarehouseId] = useState("");
    const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(true);
    const [warehouseError, setWarehouseError] = useState("");
    const [blockLayouts, setBlockLayouts] = useState([]);
    const [selectedBlockLayoutIndex, setSelectedBlockLayoutIndex] = useState(0);
    const [isLoadingBlockLayouts, setIsLoadingBlockLayouts] = useState(false);
    const [blockLayoutError, setBlockLayoutError] = useState("");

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

                const response = await axios.get(
                    `${backendStorage.replace(/\/+$/, "")}/warehouse/`
                );
                const warehouseData = getListData(response);

                if (isMounted) {
                    setWarehouses(warehouseData);
                    setSelectedWarehouseId((current) =>
                        current || (warehouseData[0] ? String(warehouseData[0].id) : "")
                    );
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
    }, []);

    useEffect(() => {
        let isMounted = true;

        const fetchBlockLayouts = async () => {
            setBlockLayouts([]);
            setSelectedBlockLayoutIndex(0);
            setBlockLayoutError("");

            if (!selectedWarehouseId) {
                setIsLoadingBlockLayouts(false);
                return;
            }

            setIsLoadingBlockLayouts(true);

            try {
                const backendStorage = process.env.REACT_APP_BACKEND_STORAGE;
                if (!backendStorage) {
                    throw new Error("REACT_APP_BACKEND_STORAGE belum dikonfigurasi.");
                }

                const response = await axios.get(
                    `${backendStorage.replace(/\/+$/, "")}/block-layout/`,
                    { params: { warehouse_id: selectedWarehouseId } }
                );
                const layoutData = getListData(response);

                if (isMounted) {
                    setBlockLayouts(layoutData);
                }
            } catch (error) {
                if (isMounted) {
                    setBlockLayoutError(
                        getErrorMessage(error, "Gagal memuat data block-layout.")
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoadingBlockLayouts(false);
                }
            }
        };

        fetchBlockLayouts();

        return () => {
            isMounted = false;
        };
    }, [selectedWarehouseId]);

    const selectedBlockLayout = blockLayouts[selectedBlockLayoutIndex];
    const plotColumns = Number(selectedBlockLayout?.x_sum);
    const plotRows = Number(selectedBlockLayout?.y_sum);
    const hasPlotDimensions =
        Number.isInteger(plotColumns) &&
        plotColumns > 0 &&
        Number.isInteger(plotRows) &&
        plotRows > 0;

    return (
    <div className="min-h-screen pt-[100px] pb-12 px-4 sm:px-8 font-sans text-gray-900">
        <div className="max-w-7xl mx-auto">
        <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Warehouse Management</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500 mb-1">Total Klaim</p>
                    <p className="text-2xl font-bold text-gray-900">{summary.total}</p>
                </div>
                <div className="bg-blue-100 rounded-full p-3">
                    <FaFileAlt className="text-blue-600" size={20} />
                </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500 mb-1">Klaim Diterima</p>
                    <p className="text-2xl font-bold text-emerald-600">{summary.accepted}</p>
                </div>
                <div className="bg-emerald-100 rounded-full p-3">
                    <FaCheckCircle className="text-emerald-600" size={20} />
                </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500 mb-1">Menunggu Proses</p>
                    <p className="text-2xl font-bold text-amber-600">{summary.pending}</p>
                </div>
                <div className="bg-amber-100 rounded-full p-3">
                    <FaClock className="text-amber-600" size={20} />
                </div>
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-gray-500 mb-1">Ditolak/Dikembalikan</p>
                    <p className="text-2xl font-bold text-red-600">{summary.returnedOrRejected}</p>
                </div>
                <div className="bg-red-100 rounded-full p-3">
                    <FaTimesCircle className="text-red-600" size={20} />
                </div>
                </div>
            </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
            <label
                htmlFor="storage-warehouse"
                className="block text-sm font-medium text-gray-700 mb-2"
            >
                Pilih Warehouse
            </label>
            <select
                id="storage-warehouse"
                value={selectedWarehouseId}
                onChange={(event) => setSelectedWarehouseId(event.target.value)}
                disabled={isLoadingWarehouses || warehouses.length === 0}
                className="w-full sm:max-w-md rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 disabled:bg-gray-100"
            >
                <option value="">
                    {isLoadingWarehouses ? "Memuat warehouse..." : "Pilih warehouse"}
                </option>
                {warehouses.map((warehouse) => (
                    <option key={warehouse.id} value={String(warehouse.id)}>
                        {warehouse.name}
                    </option>
                ))}
            </select>
            {warehouseError && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                    {warehouseError}
                </p>
            )}
        </div>

        {/* ini untuk Plot, bentuknya kotak2  */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-12">
            <div className="flex flex-col gap-4 mb-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">
                        Storage Plot Layout
                    </h2>
                    {selectedBlockLayout && (
                        <p className="mt-1 text-sm text-gray-500">
                            {selectedBlockLayout.block_name}
                            {selectedBlockLayout.floor
                                ? ` - ${selectedBlockLayout.floor}`
                                : ""}
                            {hasPlotDimensions
                                ? ` (${plotRows} Rows × ${plotColumns} Columns)`
                                : ""}
                        </p>
                    )}
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <button
                        type="button"
                        aria-label="Block-layout sebelumnya"
                        onClick={() =>
                            setSelectedBlockLayoutIndex((current) => current - 1)
                        }
                        disabled={isLoadingBlockLayouts || selectedBlockLayoutIndex <= 0}
                        className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <FaChevronLeft />
                    </button>
                    <span className="min-w-[5rem] text-center text-sm text-gray-500">
                        {blockLayouts.length
                            ? `${selectedBlockLayoutIndex + 1} / ${blockLayouts.length}`
                            : "0 / 0"}
                    </span>
                    <button
                        type="button"
                        aria-label="Block-layout berikutnya"
                        onClick={() =>
                            setSelectedBlockLayoutIndex((current) => current + 1)
                        }
                        disabled={
                            isLoadingBlockLayouts ||
                            selectedBlockLayoutIndex >= blockLayouts.length - 1
                        }
                        className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <FaChevronRight />
                    </button>
                </div>
            </div>

            {isLoadingBlockLayouts && (
                <p className="py-8 text-center text-sm text-gray-500">
                    Memuat block-layout...
                </p>
            )}
            {blockLayoutError && (
                <p role="alert" className="py-8 text-center text-sm text-red-600">
                    {blockLayoutError}
                </p>
            )}
            {!isLoadingBlockLayouts && !blockLayoutError && !selectedWarehouseId && (
                <p className="py-8 text-center text-sm text-gray-500">
                    Pilih warehouse untuk melihat block-layout.
                </p>
            )}
            {!isLoadingBlockLayouts &&
                !blockLayoutError &&
                selectedWarehouseId &&
                blockLayouts.length === 0 && (
                    <p className="py-8 text-center text-sm text-gray-500">
                        Belum ada block-layout untuk warehouse ini.
                    </p>
                )}
            {!isLoadingBlockLayouts &&
                !blockLayoutError &&
                selectedBlockLayout &&
                !hasPlotDimensions && (
                    <p className="py-8 text-center text-sm text-gray-500">
                        Dimensi block-layout belum tersedia.
                    </p>
                )}

            {/* GRID */}
            {!isLoadingBlockLayouts &&
                !blockLayoutError &&
                selectedBlockLayout &&
                hasPlotDimensions && (
            <div className="overflow-x-auto">
                <div
                className="grid w-max gap-2  mx-auto"
                style={{
                    gridTemplateColumns: `repeat(${plotColumns}, 4.5rem)`,
                }}
                >

                {Array.from({ length: plotRows }, (_, rowIndex) =>
                    Array.from({ length: plotColumns }, (_, colIndex) => (
                    <div
                        key={`${rowIndex}-${colIndex}`}
                        className="relative h-[4.5rem] w-[4.5rem]"
                    >
                        <div
                            title={`X: ${colIndex + 1}, Y: ${rowIndex + 1}`}
                            className={`
                            absolute left-0 top-0 z-10 h-16 w-16 rounded-md
                            storage-plot-tile storage-plot-tile--empty
                            `}
                        />
                    </div>
                    ))
                )}

                </div>
            </div>
            )}

            <div className="flex flex-wrap gap-6 mt-6 justify-center">

                <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded bg-blue-200 border border-blue-300" />
                <span className="text-sm text-gray-600">Empty</span>
                </div>

                <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded bg-green-200 border border-green-300" />
                <span className="text-sm text-gray-600">Occupied</span>
                </div>

                <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded bg-gray-300 border border-gray-300" />
                <span className="text-sm text-gray-600">Road</span>
                </div>

            </div>
        </div>

        <div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-gray-500 mb-1">List Transaksi</p>
                        <p className="text-2xl font-bold text-emerald-600">{summary.accepted}</p>
                    </div>
                    <div className="bg-emerald-100 rounded-full p-3">
                        <FaCheckCircle className="text-emerald-600" size={20} />
                    </div>
                </div>
            </div>
        </div>
        </div>
    </div>
  );
};

export default ClaimList;
