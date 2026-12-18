import { DropdownSelect, pageSizeOptions } from './DropdownSelect';
import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { CUSTOMERS } from '../data/mockData';
import { PaymentVoucher, SalesOrder, SalesOrderStatus, Shipment } from '../types';
import {
  formatCurrency,
  formatDate,
  getCurrentMonthDateRange,
} from '../utils/format';
import { SalesOrderModal } from './SalesOrderModal';
import { SearchableSelect } from './SearchableSelect';

interface SalesOrderListViewProps {
  orders: SalesOrder[];
  paymentVouchers: PaymentVoucher[];
  shipments: Shipment[];
  onSaveOrder: (order: SalesOrder, isNew: boolean) => void;
}

const ORDER_STATUS_LABEL: Record<
  SalesOrderStatus,
  { text: string; className: string }
> = {
  pending: {
    text: 'Đang xử lý',
    className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
  },
  completed: {
    text: 'Đã thanh toán',
    className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
  },
  cancelled: {
    text: 'Đã hủy',
    className: 'border-[#FECACA] dark:border-[#DC2626]/45 bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5]',
  },
};

function getOrderSummary(order: SalesOrder) {
  const totalAmount = order.items.reduce(
    (s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
  return { totalAmount, totalQty: order.items.reduce((sum, item) => sum + item.quantity, 0) };
}

export const SalesOrderListView: React.FC<SalesOrderListViewProps> = ({
  orders,
  paymentVouchers,
  shipments,
  onSaveOrder,
}) => {
  // Filters
  const [keyword, setKeyword] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [fromDate, setFromDate] = useState(
    () => getCurrentMonthDateRange().fromDate
  );
  const [toDate, setToDate] = useState(() => getCurrentMonthDateRange().toDate);

  const paidByOrderId = useMemo(() => {
    const map: Record<string, number> = {};
    paymentVouchers.forEach((pv) => {
      if (pv.type !== 'payment' || pv.status !== 'done') return;
      pv.allocations?.forEach((al) => {
        if (
          al.refType === 'sales_order' &&
          al.selected &&
          !al.id.startsWith('alloc-round-')
        ) {
          map[al.refId] =
            (map[al.refId] || 0) + (Number(al.allocatedAmount) || 0);
        }
      });
    });
    return map;
  }, [paymentVouchers]);

  const getEffectiveOrderStatus = (
    order: SalesOrder,
    totalAmount: number
  ): SalesOrderStatus => {
    if (order.status === 'cancelled') return 'cancelled';
    const paid = paidByOrderId[order.id] || 0;
    if (totalAmount > 0 && paid >= totalAmount) return 'completed';
    return 'pending';
  };

  // Pagination (default 10)
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'view' | 'edit'>(
    'create'
  );
  const [activeOrder, setActiveOrder] = useState<SalesOrder | null>(null);

  const filteredOrders = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return orders.filter((o) => {
      if (q) {
        const matchCode = o.code.toLowerCase().includes(q);
        const matchCus = o.customerName.toLowerCase().includes(q);
        const matchItem = o.items.some(
          (it) =>
            it.productName.toLowerCase().includes(q) ||
            it.shipmentCode.toLowerCase().includes(q)
        );
        if (!matchCode && !matchCus && !matchItem) return false;
      }
      if (customerFilter && o.customerId !== customerFilter) return false;
      if ((fromDate || toDate) && !o.saleDate) return false;
      if (fromDate && o.saleDate < fromDate) return false;
      if (toDate && o.saleDate > toDate) return false;
      return true;
    });
  }, [orders, keyword, customerFilter, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredOrders.slice(start, start + pageSize);
  }, [filteredOrders, safePage, pageSize]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const openCreateModal = () => {
    setModalMode('create');
    setActiveOrder(null);
    setModalOpen(true);
  };

  const openOrderDetails = (order: SalesOrder) => {
    const effectiveStatus = getEffectiveOrderStatus(
      order,
      getOrderSummary(order).totalAmount
    );
    setModalMode(
      effectiveStatus === 'completed' || effectiveStatus === 'cancelled'
        ? 'view'
        : 'edit'
    );
    setActiveOrder(order);
    setModalOpen(true);
  };

  const handleSave = (orderData: SalesOrder, isNew: boolean) => {
    onSaveOrder(orderData, isNew);
    if (isNew) setCurrentPage(1);
    setModalOpen(false);
  };

  const startIndex =
    filteredOrders.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredOrders.length);

  return (
    <>
      {/* Page Header */}
      <div className="mb-3 shrink-0 sm:mb-4">
        <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Danh sách Phiếu bán hàng
        </h1>
      </div>

      {/* Action Bar */}
      <div className="mb-2.5 flex shrink-0 items-center justify-start rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:mb-3">
        <button
          type="button"
          onClick={openCreateModal}
          className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[linear-gradient(135deg,#357ABC_0%,#1B458E_65%,#1C3D7E_100%)] px-3.5 text-[13px] font-semibold text-white shadow-xs transition-all hover:brightness-110 active:scale-[0.99] sm:px-4"
        >
          <Plus className="h-3.5 w-3.5" />
          Tạo phiếu bán hàng
        </button>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mb-3 shrink-0 rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:mb-4 sm:p-3.5"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full min-w-0 sm:w-auto sm:flex-[1_1_11rem]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Tìm theo tên hoặc mã phiếu..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] pl-8.5 pr-3 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 transition-all focus-within:border-[#2563EB] dark:focus-within:border-[#60A5FA] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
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

          <div className="w-full min-w-0 sm:w-auto sm:flex-[0_1_11rem]">
            <SearchableSelect
              value={customerFilter}
              onChange={(val) => {
                setCustomerFilter(val);
                setCurrentPage(1);
              }}
              options={CUSTOMERS.map((cus) => ({
                value: cus.id,
                label: cus.name,
                subLabel: cus.code,
              }))}
              placeholder="Tất cả khách hàng"
              ariaLabel="Lọc khách hàng"
            />
          </div>
        </div>
      </form>

      {/* Data Table + Mobile Cards + Pagination */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1 md:flex md:flex-col md:overflow-hidden md:rounded-xl md:border md:border-[#E2E8F0] dark:md:border-[#26334D] md:bg-white dark:md:bg-[#131C2E] md:pb-0 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Mobile Card List */}
        <div className="space-y-2.5 md:hidden">
          {paginatedOrders.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 py-12 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              Không tìm thấy phiếu bán hàng nào phù hợp với điều kiện lọc.
            </div>
          ) : (
            paginatedOrders.map((order) => {
              const summary = getOrderSummary(order);
              const effectiveStatus = getEffectiveOrderStatus(
                order,
                summary.totalAmount
              );
              const statusBadge = ORDER_STATUS_LABEL[effectiveStatus];

              return (
                <div
                  key={order.id}
                  onClick={() => openOrderDetails(order)}
                  className="cursor-pointer rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors active:bg-[#F8FAFC] dark:active:bg-[#24324B]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="erp-code text-[13.5px] font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                      {order.code || '—'}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                    >
                      {statusBadge.text}
                    </span>
                  </div>

                  <div className="erp-numeric mt-0.5 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    Ngày bán: {formatDate(order.saleDate) || '—'}
                  </div>
                  <div className="mt-1.5 text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {order.customerName}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-lg border border-[#F1F5F9] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#1B263B] p-2">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Tổng số lượng
                      </div>
                      <div className="erp-numeric text-[12.5px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {summary.totalQty.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        Tổng tiền
                      </div>
                      <div className="erp-numeric text-[12.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatCurrency(summary.totalAmount)}
                      </div>
                    </div>
                  </div>

                  <div
                    className="mt-2.5 flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openOrderDetails(order)}
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#2563EB] dark:hover:text-[#93C5FD]"
                      aria-label={
                        effectiveStatus === 'completed' ||
                        effectiveStatus === 'cancelled'
                          ? 'Xem chi tiết'
                          : 'Chỉnh sửa'
                      }
                    >
                      {effectiveStatus === 'completed' ||
                      effectiveStatus === 'cancelled' ? (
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

        <div className="hidden min-h-0 flex-1 overflow-auto overscroll-contain md:block">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="w-40 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Mã phiếu
                </th>
                <th className="min-w-[220px] border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Khách hàng
                </th>
                <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-right">
                  Tổng số lượng
                </th>
                <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-right">
                  Tổng tiền
                </th>
                <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-center">
                  Trạng thái
                </th>
                <th className="w-24 whitespace-nowrap px-3 py-2.5 text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]"
                  >
                    Không tìm thấy phiếu bán hàng nào phù hợp với điều kiện lọc.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const summary = getOrderSummary(order);
                  const effectiveStatus = getEffectiveOrderStatus(
                    order,
                    summary.totalAmount
                  );
                  const statusBadge = ORDER_STATUS_LABEL[effectiveStatus];

                  return (
                    <tr
                      key={order.id}
                      onClick={() => openOrderDetails(order)}
                      className="group h-[40px] cursor-pointer bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                    >
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5">
                        <span className="erp-code font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                          {order.code || '—'}
                        </span>
                        <div className="erp-numeric mt-0.5 text-[11.5px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                          Ngày bán: {formatDate(order.saleDate) || '—'}
                        </div>
                      </td>
                      <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        <div className="line-clamp-1" title={order.customerName}>
                          {order.customerName}
                        </div>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-right font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        {summary.totalQty.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatCurrency(summary.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          {statusBadge.text}
                        </span>
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-1.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openOrderDetails(order)}
                            className="inline-flex h-7 min-w-7 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-1.5 text-[#64748B] dark:text-[#94A3B8] transition-colors hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#2563EB] dark:hover:text-[#93C5FD]"
                            title={
                              effectiveStatus === 'completed' ||
                              effectiveStatus === 'cancelled'
                                ? 'Xem chi tiết'
                                : 'Chỉnh sửa phiếu bán hàng'
                            }
                          >
                            {effectiveStatus === 'completed' ||
                            effectiveStatus === 'cancelled' ? (
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Pencil className="h-3.5 w-3.5" />
                            )}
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

        {/* Centered Pagination Bar */}
        <div className="mt-2.5 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3 py-2.5 text-[12px] text-[#64748B] dark:text-[#94A3B8] shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:mt-0 md:grid md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center md:rounded-none md:border-0 md:border-t md:bg-[#F8FAFC]/80 dark:md:bg-[#1B263B]/80 md:px-4 md:text-[12.5px] md:shadow-none">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 md:justify-self-start">
            <span>
              Hiển thị{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {startIndex}–{endIndex}
              </strong>{' '}
              /{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {filteredOrders.length}
              </strong>{' '}
              phiếu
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

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`erp-numeric flex h-8 min-w-8 cursor-pointer md:h-7 md:min-w-7 items-center justify-center rounded-md border px-2 text-[12px] font-medium transition-colors ${page === safePage
                    ? 'border-[#357ABC] bg-[#357ABC] text-white shadow-2xs'
                    : 'border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#24324B]'
                  }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-[#334155] dark:text-[#E2E8F0] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
              title="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden justify-self-end text-right text-[12px] text-[#64748B] dark:text-[#94A3B8] md:block">
            Trang{' '}
            <span className="erp-numeric font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              {safePage}
            </span>{' '}
            / <span className="erp-numeric">{totalPages}</span>
          </div>
        </div>
      </div>

      <SalesOrderModal
        isOpen={modalOpen}
        mode={modalMode}
        paymentVouchers={paymentVouchers}
        order={activeOrder}
        shipments={shipments}
        existingCount={orders.length}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </>
  );
};

