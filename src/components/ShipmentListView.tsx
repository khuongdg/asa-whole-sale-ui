import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Eye, Filter, Pencil, Plus, Search, X } from 'lucide-react';
import { SUPPLIERS } from '../data/mockData';
import type { Shipment, ShipmentStatus } from '../types';
import { formatCurrency, formatDate, formatNumber, getShipmentSummary } from '../utils/format';
import { SearchableSelect } from './SearchableSelect';
import { ShipmentDrawer } from './ShipmentDrawer';

const STATUS_LABEL: Record<
  ShipmentStatus,
  { text: string; className: string }
> = {
  active: {
    text: 'Hoạt động',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
  inactive: {
    text: 'Không hoạt động',
    className: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
  },
};

interface ShipmentListViewProps {
  isActive: boolean;
  shipments: Shipment[];
  onSaveShipment: (shipment: Shipment, isNew: boolean) => boolean;
}

export function ShipmentListView({ isActive, shipments, onSaveShipment }: ShipmentListViewProps) {
  // Filter states
  const [keyword, setKeyword] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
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
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">
          Danh sách chuyến xe
        </h1>
        <p className="mt-0.5 text-[12.5px] text-[#64748B]">
          Theo dõi nhập hàng, đối soát số lượng bán – rác hủy và chi phí thanh toán nhà cung cấp.
        </p>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mb-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
          <Filter className="h-3.5 w-3.5 text-[#94A3B8]" />
          <span>Bộ lọc &amp; Tìm kiếm chuyến xe</span>
        </div>
        <div className="flex flex-wrap items-end gap-2.5">
          <div className="min-w-[240px] flex-1">
            <label className="mb-1 block text-[11.5px] font-medium text-[#475569]">
              Từ khóa tìm kiếm
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo tên, mã số hoặc biển số xe..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white pl-8.5 pr-3 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-[11.5px] font-medium text-[#475569]">
              Khoảng thời gian
            </label>
            <div className="flex h-9 w-full items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 transition-all focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Từ ngày"
                className="erp-numeric h-7 min-w-0 flex-1 bg-transparent text-[12.5px] text-[#0F172A] focus:outline-none sm:w-[118px] sm:flex-initial"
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
                className="erp-numeric h-7 min-w-0 flex-1 bg-transparent text-[12.5px] text-[#0F172A] focus:outline-none sm:w-[118px] sm:flex-initial"
              />
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setCurrentPage(1);
                  }}
                  className="ml-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#475569]"
                  title="Xóa khoảng ngày"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className="w-full sm:w-56">
            <label className="mb-1 block text-[11.5px] font-medium text-[#475569]">
              Nhà cung cấp
            </label>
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

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <button
              type="submit"
              className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] sm:flex-initial"
            >
              <Search className="h-3.5 w-3.5" />
              Tìm kiếm
            </button>

            <button
              type="button"
              onClick={openCreateDrawer}
              className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[linear-gradient(135deg,#357ABC_0%,#1B458E_65%,#1C3D7E_100%)] px-3 text-[13px] font-semibold text-white shadow-xs transition-all hover:brightness-110 active:scale-[0.99] sm:px-4"
            >
              <Plus className="h-3.5 w-3.5" />
              Tạo chuyến xe
            </button>
          </div>
        </div>
      </form>

      {/* High-Density Data Table + Mobile Cards + Pagination */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Mobile Card List */}
        <div className="divide-y divide-[#F1F5F9] md:hidden">
          {paginatedShipments.length === 0 ? (
            <div className="px-4 py-12 text-center text-[13px] text-[#64748B]">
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
                  className="cursor-pointer bg-white p-3.5 transition-colors active:bg-[#F8FAFC]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="erp-code whitespace-nowrap text-[13px] font-semibold text-[#1C3D7E]">
                        {shipment.code || '—'}
                      </span>
                      <span className="erp-code whitespace-nowrap rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-medium text-[#0F172A]">
                        {shipment.licensePlate || '—'}
                      </span>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                    >
                      {statusBadge.text}
                    </span>
                  </div>

                  <div className="mt-1.5 text-[13px] font-medium text-[#0F172A]">
                    {shipment.supplierName}
                  </div>
                  <div className="erp-numeric mt-0.5 text-[12px] text-[#64748B]">
                    Ngày nhập: {formatDate(shipment.createdAt)}
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] p-2">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Rác hủy
                      </div>
                      <div className="erp-numeric text-[12.5px] font-medium text-[#0F172A]">
                        {formatNumber(summary.totalWaste)} kg
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Tổng KL
                      </div>
                      <div className="erp-numeric text-[12.5px] font-medium text-[#0F172A]">
                        {formatNumber(summary.totalWeight)} kg
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Tổng tiền
                      </div>
                      <div className="erp-numeric text-[12.5px] font-bold text-[#0F172A]">
                        {formatCurrency(summary.totalPayment)}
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
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[12px] font-medium text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                      aria-label={shipment.status === 'inactive' ? 'Xem chi tiết' : 'Chỉnh sửa'}
                    >
                      {shipment.status === 'inactive' ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : (
                        <><Pencil className="h-3.5 w-3.5" /> Sửa</>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[1060px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Mã chuyến xe
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Biển số xe
                </th>
                <th className="min-w-[210px] border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Nhà cung cấp
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Ngày nhập
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-center">
                  Trạng thái
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-right">
                  Rác hủy
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-right">
                  Tổng khối lượng
                </th>
                <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-right">
                  Tổng tiền
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
              {paginatedShipments.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-14 text-center text-[13px] text-[#64748B]"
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
                      className="group h-[40px] cursor-pointer bg-white transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="erp-code font-semibold text-[#1C3D7E]">
                            {shipment.code || '—'}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5">
                        <span className="erp-code inline-block rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[12px] font-medium text-[#0F172A]">
                          {shipment.licensePlate || '—'}
                        </span>
                      </td>
                      <td className="border-r border-[#F1F5F9] px-3.5 py-1.5 font-medium text-[#0F172A]">
                        <div className="line-clamp-1" title={shipment.supplierName}>
                          {shipment.supplierName}
                        </div>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-[12.5px] text-[#64748B]">
                        {formatDate(shipment.createdAt)}
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          {statusBadge.text}
                        </span>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-right font-medium text-[#0F172A]">
                        {formatNumber(summary.totalWaste)}{' '}
                        <span className="text-[11.5px] font-normal text-[#94A3B8]">
                          kg
                        </span>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-right font-medium text-[#0F172A]">
                        {formatNumber(summary.totalWeight)}{' '}
                        <span className="text-[11.5px] font-normal text-[#94A3B8]">
                          kg
                        </span>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-right font-semibold text-[#0F172A]">
                        {formatCurrency(summary.totalPayment)}
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-1.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openShipmentDetails(shipment)}
                            className="inline-flex h-7 min-w-7 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-1.5 text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
        <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC]/80 px-3 py-2.5 text-[12px] md:px-4 md:text-[12.5px] text-[#64748B] md:grid md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 md:justify-self-start">
            <span>
              Hiển thị{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A]">
                {startIndex}–{endIndex}
              </strong>{' '}
              /{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A]">
                {filteredShipments.length}
              </strong>{' '}
              chuyến xe
            </span>
            <div className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap md:flex">
              <span>Số dòng:</span>
              <div className="relative">
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Số dòng mỗi trang"
                  className="erp-numeric h-7 appearance-none rounded-md border border-[#E2E8F0] bg-white pl-2.5 pr-7 text-[12px] text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              </div>
            </div>
          </div>

          <div className="flex max-w-[55%] shrink-0 flex-wrap items-center justify-end gap-1 md:max-w-full">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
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
                      : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F1F5F9]'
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
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
              title="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden text-right text-[12px] text-[#64748B] md:block justify-self-end">
            Trang{' '}
            <span className="erp-numeric font-medium text-[#0F172A]">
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
        onClose={() => setDrawerOpen(false)}
        onSave={handleSaveShipment}
      />
    </>
  );
}
