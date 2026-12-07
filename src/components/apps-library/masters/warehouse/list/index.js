import React from "react";

const WarehouseList = () => (
  <div className="min-h-screen pt-[100px] pb-12 px-4 sm:px-8 font-sans text-gray-900">
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Warehouse</h1>
        <p className="text-gray-600">Kelola dan pantau data warehouse Anda</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="text-gray-900 font-bold text-xl tracking-tight">List Warehouse</h2>
        </div>
        <div className="flex justify-center items-center py-12">
          <p className="text-gray-500">Belum ada data warehouse.</p>
        </div>
      </div>
    </div>
  </div>
);

export default WarehouseList;
