import { DropdownSelect, pageSizeOptions } from './DropdownSelect';
import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, X } from 'lucide-react';
import { SUPPLIERS } from '../data/mockData';
import type { Shipment, ShipmentStatus, WasteEntryMode } from '../types';
import {
  formatNumber,
  formatDate,
  getCurrentMonthDateRange,
  getShipmentSummary,
} from '../utils/format';
import { SearchableSelect } from './SearchableSelect';
import { ShipmentDrawer } from './ShipmentDrawer';

const STATUS_LABEL: Record<
  ShipmentStatus,
  { text: string; className: string }
> = {
  active: {
    text: 'Đang xử lý',
    className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
  },
  inactive: {
    text: 'Hoàn thành',
    className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
  },
};

interface ShipmentListViewProps {
  isActive: boolean;
  wasteEntryMode: WasteEntryMode;
  shipments: Shipment[];
  onSaveShipment: (shipment: Shipment, isNew: boolean) => boolean;
}

export function ShipmentListView({ isActive, shipments, onSaveShipment, wasteEntryMode }: ShipmentListViewProps) {
  // Filter states
  const [keyword, setKeyword] = useState('');
  const [fromDate, setFromDate] = useState(
    () => getCurrentMonthDateRange().fromDate
  );
  const [toDate, setToDate] = useState(() => getCurrentMonthDateRange().toDate);
  const [supplierFilter, setSupplierFilter] = useState('');

  // Pagination states
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Drawer states
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view' | 'edit'>(
    'create'
  );
  const [activeShipment, setActiveShipment] = useState<Shipment | null>(null);

  // Real-time filtered shipments
  const filteredShipments = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return shipments.filter((s) => {
      if (q) {
        const matchCode = s.code.toLowerCase().includes(q);
        const matchPlate = s.licensePlate.toLowerCase().includes(q);
        const matchSupplier = s.supplierName.toLowerCase().includes(q);
        const matchItem = s.items.some(
          (it) =>
            it.name.toLowerCase().includes(q) ||
            it.code.toLowerCase().includes(q)
        );
        if (!matchCode && !matchPlate && !matchSupplier && !matchItem) {
          return false;
        }
      }
      if ((fromDate || toDate) && !s.createdAt) return false;
      if (fromDate && s.createdAt < fromDate) return false;
      if (toDate && s.createdAt > toDate) return false;
      if (supplierFilter && s.supplierId !== supplierFilter) return false;
      return true;
    });
  }, [shipments, keyword, fromDate, toDate, supplierFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredShipments.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedShipments = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredShipments.slice(start, start + pageSize);
  }, [filteredShipments, safePage, pageSize]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setActiveShipment(null);
    setDrawerOpen(true);
  };

  const openShipmentDetails = (shipment: Shipment) => {
    setDrawerMode(shipment.status === 'inactive' ? 'view' : 'edit');
    setActiveShipment(shipment);
    setDrawerOpen(true);
  };

  const handleSaveShipment = (shipment: Shipment, isNew: boolean) => {
    if (!onSaveShipment(shipment, isNew)) return;
    if (isNew) setCurrentPage(1);
    setDrawerOpen(false);
  };

  const startIndex =
    filteredShipments.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredShipments.length);

  if (!isActive) return null;

  return (
    <>
      {/* Page Header */}
      <div className="mb-3 shrink-0 sm:mb-4">
        <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Danh sách chuyến xe
        </h1>
      </div>

      {/* Action Bar */}
      <div className="mb-2.5 flex shrink-0 items-center justify-start rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:mb-3">
        <button
          type="button"
          onClick={openCreateDrawer}
          className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[linear-gradient(135deg,#357ABC_0%,#1B458E_65%,#1C3D7E_100%)] px-3.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:brightness-110 active:scale-[0.99] sm:px-4"
        >
          <Plus className="h-3.5 w-3.5" />
          Tạo chuyến xe
        </button>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mb-3 shrink-0 rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:mb-4 sm:p-3.5"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="min-w-[240px] flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                aria-label="Từ khóa tìm kiếm"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo tên, mã số hoặc biển số xe..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] pl-8.5 pr-3 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <div className="flex h-9 w-full items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 transition-all focus-within:border-[#2563EB] dark:focus-within:border-[#60A5FA] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Từ ngày"
                className="erp-numeric h-7 min-w-0 flex-1 bg-transparent text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none sm:w-[118px] sm:flex-initial"
              />
              <span className="text-[#94A3B8]">–</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Đến ngày"
                className="erp-numeric h-7 min-w-0 flex-1 bg-transparent text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none sm:w-[118px] sm:flex-initial"
              />
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setCurrentPage(1);
                  }}
                  className="ml-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] hover:text-[#475569] dark:hover:text-[#E2E8F0]"
                  title="Xóa khoảng ngày"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="w-full sm:w-56">
            <SearchableSelect
              value={supplierFilter}
              onChange={(val) => {
                setSupplierFilter(val);
                setCurrentPage(1);
              }}
              options={SUPPLIERS.map((sup) => ({
                value: sup.id,
                label: sup.name,
                subLabel: sup.code,
              }))}
              placeholder="Tất cả nhà cung cấp"
              ariaLabel="Lọc nhà cung cấp"
            />
          </div>
        </div>
      </form>

      {/* High-Density Data Table + Mobile Cards + Pagination */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1 md:flex md:flex-col md:overflow-hidden md:rounded-xl md:border md:border-[#E2E8F0] dark:md:border-[#26334D] md:bg-white dark:md:bg-[#131C2E] md:pb-0 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Mobile Card List */}
        <div className="space-y-2.5 md:hidden">
          {paginatedShipments.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 py-12 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              Không tìm thấy chuyến xe nào phù hợp với điều kiện lọc.
            </div>
          ) : (
            paginatedShipments.map((shipment) => {
              const summary = getShipmentSummary(shipment);
              const statusBadge = STATUS_LABEL[shipment.status];

              return (
                <div
                  key={shipment.id}
                  onClick={() => openShipmentDetails(shipment)}
                  className="cursor-pointer rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors active:bg-[#F8FAFC] dark:active:bg-[#24324B]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="erp-code whitespace-nowrap text-[13px] font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                        {shipment.code || '—'}
                      </span>
                      <span className="erp-code whitespace-nowrap rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-1.5 py-0.5 text-[11px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {shipment.licensePlate || '—'}
                      </span>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                    >
                      {statusBadge.text}
                    </span>
                  </div>

                  <div className="erp-numeric mt-0.5 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    Ngày nhập: {formatDate(shipment.createdAt) || '—'}
                  </div>
                  <div className="mt-1.5 text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {shipment.supplierName}
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border border-[#F1F5F9] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#1B263B] p-2">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Rác hủy
                      </div>
                      <div className="erp-numeric whitespace-nowrap text-[12.5px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {summary.totalWaste.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Tổng SL
                      </div>
                      <div className="erp-numeric whitespace-nowrap text-[12.5px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {summary.totalWeight.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Tổng tiền
                      </div>
                      <div className="erp-numeric text-[12.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatNumber(summary.totalPayment)}
                      </div>
                    </div>
                  </div>

                  <div
                    className="mt-2.5 flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openShipmentDetails(shipment)}
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#2563EB] dark:hover:text-[#93C5FD]"
                      aria-label={shipment.status === 'inactive' ? 'Xem chi tiết' : 'Chỉnh sửa'}
                    >
                      {shipment.status === 'inactive' ? (
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden min-h-0 flex-1 overflow-auto overscroll-contain md:block">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Mã chuyến xe
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Biển số xe
                </th>
                <th className="min-w-[210px] border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Nhà cung cấp
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-center">
                  Trạng thái
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-right">
                  Rác hủy
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-right">
                  Tổng số lượng
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-right">
                  Tổng tiền
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
              {paginatedShipments.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-14 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]"
                  >
                    Không tìm thấy chuyến xe nào phù hợp với điều kiện lọc.
                  </td>
                </tr>
              ) : (
                paginatedShipments.map((shipment) => {
                  const summary = getShipmentSummary(shipment);
                  const statusBadge = STATUS_LABEL[shipment.status];

                  return (
                    <tr
                      key={shipment.id}
                      onClick={() => openShipmentDetails(shipment)}
                      className="group h-[40px] cursor-pointer bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                    >
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="erp-code font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                            {shipment.code || '—'}
                          </span>
                        </div>
                        <div className="erp-numeric mt-0.5 text-[11.5px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                          Ngày nhập: {formatDate(shipment.createdAt) || '—'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5">
                        <span className="erp-code inline-block rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-2 py-0.5 text-[12px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {shipment.licensePlate || '—'}
                        </span>
                      </td>
                      <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        <div className="line-clamp-1" title={shipment.supplierName}>
                          {shipment.supplierName}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          {statusBadge.text}
                        </span>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-right font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {summary.totalWaste.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-right font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {summary.totalWeight.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatNumber(summary.totalPayment)}
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-1.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openShipmentDetails(shipment)}
                            className="inline-flex h-7 min-w-7 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-1.5 text-[#64748B] dark:text-[#94A3B8] transition-colors hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#2563EB] dark:hover:text-[#93C5FD]"
                            title={shipment.status === 'inactive' ? 'Xem chi tiết' : 'Chỉnh sửa chuyến xe'}
                          >
                            {shipment.status === 'inactive' ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <Pencil className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="mt-2.5 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3 py-2.5 text-[12px] text-[#64748B] dark:text-[#94A3B8] shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:mt-0 md:grid md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center md:rounded-none md:border-0 md:border-t md:bg-[#F8FAFC]/80 dark:md:bg-[#1B263B]/80 md:px-4 md:text-[12.5px] md:shadow-none">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 md:justify-self-start">
            <span>
              Hiển thị{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {startIndex}–{endIndex}
              </strong>{' '}
              /{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {filteredShipments.length}
              </strong>{' '}
              chuyến xe
            </span>
            <div className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap md:flex">
              <span>Số dòng:</span>
              <DropdownSelect
                value={String(pageSize)}
                ariaLabel="Số dòng mỗi trang"
                options={pageSizeOptions}
                onChange={(nextValue) => {
                    setPageSize(Number(nextValue));
                    setCurrentPage(1);
                  }}
                compact
              />
            </div>
          </div>

          <div className="flex max-w-[55%] shrink-0 flex-wrap items-center justify-end gap-1 md:max-w-full">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-[#334155] dark:text-[#E2E8F0] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
              title="Trang trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`erp-numeric flex h-8 min-w-8 cursor-pointer md:h-7 md:min-w-7 items-center justify-center rounded-md border px-2 text-[12px] font-medium transition-colors ${
                    page === safePage
                      ? 'border-[#357ABC] bg-[#357ABC] text-white shadow-2xs'
                      : 'border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#24324B]'
                  }`}
                >
                  {page}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-[#334155] dark:text-[#E2E8F0] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
              title="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden text-right text-[12px] text-[#64748B] dark:text-[#94A3B8] md:block justify-self-end">
            Trang{' '}
            <span className="erp-numeric font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              {safePage}
            </span>{' '}
            / <span className="erp-numeric">{totalPages}</span>
          </div>
        </div>
      </div>
      {/* Large Centered Modal for Create / View / Edit */}
      <ShipmentDrawer
        isOpen={drawerOpen}
        mode={drawerMode}
        shipment={activeShipment}
        existingCount={shipments.length}
        wasteEntryMode={wasteEntryMode}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveShipment}
      />
    </>
  );
}
