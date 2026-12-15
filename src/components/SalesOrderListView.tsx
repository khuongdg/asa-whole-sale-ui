import { DropdownSelect, pageSizeOptions } from './DropdownSelect';
import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { CUSTOMERS } from '../data/mockData';
import { PaymentVoucher, SalesOrder, SalesOrderStatus, Shipment } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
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
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  completed: {
    text: 'Đã thanh toán',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
  cancelled: {
    text: 'Đã hủy',
    className: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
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
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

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
      <div className="mb-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">
              Danh sách Phiếu bán hàng
            </h1>
          </div>
          <p className="mt-0.5 text-[12.5px] text-[#64748B]">
            Quản lý xuất bán hàng hóa theo chuyến xe, theo dõi doanh thu và trạng thái hoàn tất.
          </p>
        </div>

      </div>

      {/* Filter Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mb-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
          <Filter className="h-3.5 w-3.5 text-[#94A3B8]" />
          <span>Bộ lọc &amp; Tìm kiếm phiếu bán hàng</span>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div className="w-full min-w-0 sm:w-auto sm:flex-[1_1_11rem]">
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
                placeholder="Tìm theo tên hoặc mã phiếu..."
                className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-white pl-8.5 pr-3 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-[11.5px] font-medium text-[#475569]">
              Khoảng thời gian
            </label>
            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 transition-all focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/15">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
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

          <div className="w-full min-w-0 sm:w-auto sm:flex-[0_1_11rem]">
            <label className="mb-1 block text-[11.5px] font-medium text-[#475569]">
              Khách hàng
            </label>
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

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[linear-gradient(135deg,#357ABC_0%,#1B458E_65%,#1C3D7E_100%)] px-3 text-[13px] font-semibold text-white shadow-xs transition-all hover:brightness-110 active:scale-[0.99] sm:px-4"
            >
              <Plus className="h-3.5 w-3.5" />
              Tạo phiếu bán hàng
            </button>
          </div>
        </div>
      </form>

      {/* Data Table + Mobile Cards + Pagination */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Mobile Card List */}
        <div className="divide-y divide-[#F1F5F9] md:hidden">
          {paginatedOrders.length === 0 ? (
            <div className="px-4 py-12 text-center text-[13px] text-[#64748B]">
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
                  className="cursor-pointer bg-white p-3.5 transition-colors active:bg-[#F8FAFC]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="erp-code text-[13.5px] font-semibold text-[#1C3D7E]">
                      {order.code || '—'}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                    >
                      {statusBadge.text}
                    </span>
                  </div>

                  <div className="erp-numeric mt-0.5 text-[12px] text-[#64748B]">
                    Ngày bán: {formatDate(order.saleDate) || '—'}
                  </div>
                  <div className="mt-1.5 text-[13px] font-medium text-[#0F172A]">
                    {order.customerName}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] p-2">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Tổng số lượng
                      </div>
                      <div className="erp-numeric text-[12.5px] font-medium text-[#0F172A]">
                        {summary.totalQty.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                        Tổng tiền
                      </div>
                      <div className="erp-numeric text-[12.5px] font-bold text-[#0F172A]">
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
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[12px] font-medium text-[#475569] hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
                        <>
                          <Pencil className="h-3.5 w-3.5" /> Sửa
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="w-40 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Mã phiếu
                </th>
                <th className="min-w-[220px] border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Khách hàng
                </th>
                <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-right">
                  Tổng số lượng
                </th>
                <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-right">
                  Tổng tiền
                </th>
                <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-center">
                  Trạng thái
                </th>
                <th className="w-24 whitespace-nowrap px-3 py-2.5 text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-[13px] text-[#64748B]"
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
                      className="group h-[40px] cursor-pointer bg-white transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5">
                        <span className="erp-code font-semibold text-[#1C3D7E]">
                          {order.code || '—'}
                        </span>
                        <div className="erp-numeric mt-0.5 text-[11.5px] font-normal text-[#64748B]">
                          Ngày bán: {formatDate(order.saleDate) || '—'}
                        </div>
                      </td>
                      <td className="border-r border-[#F1F5F9] px-3.5 py-1.5 font-medium text-[#0F172A]">
                        <div className="line-clamp-1" title={order.customerName}>
                          {order.customerName}
                        </div>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-right font-medium text-[#0F172A]">
                        {summary.totalQty.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-right font-semibold text-[#0F172A]">
                        {formatCurrency(summary.totalAmount)}
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-center">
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
                            className="inline-flex h-7 min-w-7 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-1.5 text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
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
        <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC]/80 px-3 py-2.5 text-[12px] md:px-4 md:text-[12.5px] text-[#64748B] md:grid md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2 md:justify-self-start">
            <span>
              Hiển thị{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A]">
                {startIndex}–{endIndex}
              </strong>{' '}
              /{' '}
              <strong className="erp-numeric font-semibold text-[#0F172A]">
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
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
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
                    : 'border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F1F5F9]'
                  }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 md:h-7 md:w-7"
              title="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="hidden justify-self-end text-right text-[12px] text-[#64748B] md:block">
            Trang{' '}
            <span className="erp-numeric font-medium text-[#0F172A]">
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

