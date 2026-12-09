import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { CUSTOMERS } from '../data/mockData';
import {
  PaymentType,
  PaymentVoucher,
  PaymentVoucherStatus,
  SalesOrder,
} from '../types';
import { formatCurrency, formatDate, formatNumber } from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { PaymentVoucherModal } from './PaymentVoucherModal';
import { SearchableSelect } from './SearchableSelect';

interface PaymentListViewProps {
  vouchers: PaymentVoucher[];
  salesOrders: SalesOrder[];
  onSaveVoucher: (
    voucherData: PaymentVoucher,
    isNew: boolean,
    splitDepositAmount: number
  ) => void;
  onDeleteVoucher: (voucherId: string) => void;
}

const TYPE_BADGE: Record<
  PaymentType,
  { label: string; className: string }
> = {
  payment: {
    label: 'Thanh toán',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
  deposit: {
    label: 'Đặt cọc',
    className: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  },
  expense_payment: {
    label: 'Phiếu chi',
    className: 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]',
  },
};

const STATUS_BADGE: Record<
  PaymentVoucherStatus,
  { label: string; className: string }
> = {
  open: {
    label: 'Đang mở',
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  done: {
    label: 'Hoàn thành',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
};

export const PaymentListView: React.FC<PaymentListViewProps> = ({
  vouchers,
  salesOrders,
  onSaveVoucher,
  onDeleteVoucher,
}) => {
  // Filters
  const [keyword, setKeyword] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | PaymentType>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Pagination (default 10)
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>(
    'create'
  );
  const [activeVoucher, setActiveVoucher] = useState<PaymentVoucher | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<PaymentVoucher | null>(null);
  useBodyScrollLock(Boolean(deleteTarget));

  const depositUsedMap = useMemo(() => {
    const map: Record<string, number> = {};
    vouchers.forEach((pv) => {
      if (pv.type !== 'payment' && pv.type !== 'expense_payment') return;
      pv.allocations?.forEach((al) => {
        if (al.refType === 'deposit' && al.selected) {
          map[al.refId] =
            (map[al.refId] || 0) + Math.abs(Number(al.allocatedAmount) || 0);
        }
      });
    });
    return map;
  }, [vouchers]);

  const getVoucherSubInfo = (
    v: PaymentVoucher
  ): { text: string; className: string } => {
    if (v.type === 'deposit') {
      const total = v.depositAmount ?? v.totalAmount;
      const used = v.isDepositUsed
        ? Math.min(total, depositUsedMap[v.id] || total)
        : depositUsedMap[v.id] || 0;
      const remaining = Math.max(0, total - used);

      if (v.isDepositUsed || remaining === 0) {
        return { text: 'Đã dùng', className: 'text-[#64748B]' };
      }
      if (used > 0) {
        return {
          text: `Đã dùng ${formatNumber(used)} · Còn ${formatCurrency(remaining)}`,
          className: 'text-[#1D4ED8]',
        };
      }
      return { text: 'Chưa sử dụng', className: 'text-[#1D4ED8]' };
    }

    if (v.type === 'expense_payment') {
      const depUsed = (v.allocations || [])
        .filter((al) => al.refType === 'deposit' && al.selected)
        .reduce(
          (sum, al) => sum + Math.abs(Number(al.allocatedAmount) || 0),
          0
        );
      if (depUsed > 0) {
        return {
          text: `Dùng cọc ${formatNumber(depUsed)}`,
          className: 'text-[#C2410C]',
        };
      }
      return { text: 'Chi trực tiếp', className: 'text-[#64748B]' };
    }

    const allAl = v.allocations || [];
    const roundRows = allAl.filter((al) => al.id.startsWith('alloc-round-'));
    const docRows = allAl.filter(
      (al) =>
        al.refType === 'sales_order' &&
        al.selected &&
        !al.id.startsWith('alloc-round-')
    );
    const totalOrig = docRows.reduce(
      (sum, al) => sum + (Number(al.originalAmount) || 0),
      0
    );

    let totalPaid = 0;
    if (roundRows.length > 0) {
      const roundsSum = roundRows.reduce(
        (sum, al) => sum + (Number(al.allocatedAmount) || 0),
        0
      );
      const depositSum = allAl
        .filter((al) => al.refType === 'deposit' && al.selected)
        .reduce(
          (sum, al) => sum + Math.abs(Number(al.allocatedAmount) || 0),
          0
        );
      totalPaid = roundsSum + depositSum;
    } else {
      totalPaid = docRows.reduce(
        (sum, al) => sum + (Number(al.allocatedAmount) || 0),
        0
      );
    }

    const unpaid = totalOrig - totalPaid;

    if (unpaid > 0) {
      return {
        text: `Còn thiếu ${formatCurrency(unpaid)}`,
        className: 'text-[#B45309]',
      };
    }
    return { text: 'Đã trả đủ', className: 'text-[#047857]' };
  };

  const filteredVouchers = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return vouchers.filter((v) => {
      if (q) {
        const matchCode = v.code.toLowerCase().includes(q);
        const matchCus = v.customerName.toLowerCase().includes(q);
        if (!matchCode && !matchCus) return false;
      }
      if (customerFilter && v.customerId !== customerFilter) return false;
      if (typeFilter && v.type !== typeFilter) return false;
      if (fromDate && v.createdAt < fromDate) return false;
      if (toDate && v.createdAt > toDate) return false;
      return true;
    });
  }, [vouchers, keyword, customerFilter, typeFilter, fromDate, toDate]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredVouchers.length / pageSize)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedVouchers = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredVouchers.slice(start, start + pageSize);
  }, [filteredVouchers, safePage, pageSize]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const openCreateModal = () => {
    setModalMode('create');
    setActiveVoucher(null);
    setModalOpen(true);
  };

  const openEditModal = (v: PaymentVoucher) => {
    setModalMode('edit');
    setActiveVoucher(v);
    setModalOpen(true);
  };

  const handleSave = (
    voucherData: PaymentVoucher,
    isNew: boolean,
    splitDepositAmount: number
  ) => {
    onSaveVoucher(voucherData, isNew, splitDepositAmount);
    if (isNew) setCurrentPage(1);
    setModalOpen(false);
  };

  const startIndex =
    filteredVouchers.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, filteredVouchers.length);

  return (
    <>
      {/* Page Header */}
      <div className="mb-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A]">
              Quản lý Phiếu Thanh toán / Đặt cọc
            </h1>
          </div>
          <p className="mt-0.5 text-[12.5px] text-[#64748B]">
            Theo dõi thu chi công nợ khách hàng, ghi nhận đặt cọc và tự động đối trừ thanh toán.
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
          <span>Bộ lọc &amp; Tìm kiếm phiếu thanh toán / đặt cọc</span>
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
                placeholder="Mã phiếu hoặc tên đối tác"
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

          <div className="w-full sm:w-32">
            <label className="mb-1 block text-[11.5px] font-medium text-[#475569]">
              Loại phiếu
            </label>
            <div className="relative">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as '' | PaymentType);
                  setCurrentPage(1);
                }}
                aria-label="Lọc loại phiếu"
                className="h-9 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-[13px] text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              >
                <option value="">Tất cả loại</option>
                <option value="payment">Thanh toán</option>
                <option value="deposit">Đặt cọc</option>
                <option value="expense_payment">Phiếu chi</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            </div>
          </div>

          <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
            <button
              type="submit"
              className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] sm:flex-initial"
            >
              <Search className="h-3.5 w-3.5" />
              Tìm kiếm
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[linear-gradient(135deg,#357ABC_0%,#1B458E_65%,#1C3D7E_100%)] px-3 text-[13px] font-semibold text-white shadow-xs transition-all hover:brightness-110 active:scale-[0.99] sm:px-4"
            >
              <Plus className="h-3.5 w-3.5" />
              Tạo phiếu mới
            </button>
          </div>
        </div>
      </form>

      {/* Data Table + Mobile Cards + Pagination */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Mobile Card List */}
        <div className="divide-y divide-[#F1F5F9] md:hidden">
          {paginatedVouchers.length === 0 ? (
            <div className="px-4 py-12 text-center text-[13px] text-[#64748B]">
              Không tìm thấy phiếu thanh toán / đặt cọc nào phù hợp.
            </div>
          ) : (
            paginatedVouchers.map((v) => {
              const typeBadge = TYPE_BADGE[v.type];
              const statusBadge = STATUS_BADGE[v.status];
              const subInfo = getVoucherSubInfo(v);

              return (
                <div
                  key={v.id}
                  onClick={() => openEditModal(v)}
                  className="cursor-pointer bg-white p-3.5 transition-colors active:bg-[#F8FAFC]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`erp-code text-[13.5px] font-semibold ${
                          v.type === 'deposit' || v.type === 'expense_payment'
                            ? 'text-[#1C3D7E]'
                            : 'text-[#059669]'
                        }`}
                      >
                        {v.code}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${typeBadge.className}`}
                      >
                        {typeBadge.label}
                      </span>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                    >
                      {statusBadge.label}
                    </span>
                  </div>

                  <div className="mt-1.5 text-[13px] font-medium text-[#0F172A]">
                    {v.customerName}
                  </div>
                  <div className="mt-2 flex items-center justify-between rounded-lg border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2">
                    <div className="erp-numeric text-[12px] text-[#64748B]">
                      {formatDate(v.createdAt)}
                    </div>
                    <div className="text-right">
                      <div className="erp-numeric text-[13.5px] font-bold text-[#0F172A]">
                        {formatCurrency(v.totalAmount)}
                      </div>
                      <div
                        className={`erp-numeric text-[11px] font-medium ${subInfo.className}`}
                      >
                        {subInfo.text}
                      </div>
                    </div>
                  </div>

                  <div
                    className="mt-2.5 flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openEditModal(v)}
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[12px] font-medium text-[#475569]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(v)}
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-2.5 text-[12px] font-medium text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Mã phiếu
                </th>
                <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-center">
                  Loại phiếu
                </th>
                <th className="min-w-[220px] border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Khách hàng
                </th>
                <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5">
                  Ngày lập
                </th>
                <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-right">
                  Tổng số tiền
                </th>
                <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-2.5 text-center">
                  Trạng thái
                </th>
                <th className="w-28 whitespace-nowrap px-3 py-2.5 text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
              {paginatedVouchers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-14 text-center text-[13px] text-[#64748B]"
                  >
                    Không tìm thấy phiếu thanh toán / đặt cọc nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedVouchers.map((v) => {
                  const typeBadge = TYPE_BADGE[v.type];
                  const statusBadge = STATUS_BADGE[v.status];
                  const subInfo = getVoucherSubInfo(v);

                  return (
                    <tr
                      key={v.id}
                      onClick={() => openEditModal(v)}
                      className="group h-[40px] cursor-pointer bg-white transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`erp-code font-semibold ${
                              v.type === 'deposit' || v.type === 'expense_payment'
                                ? 'text-[#1C3D7E]'
                                : 'text-[#059669]'
                            }`}
                          >
                            {v.code}
                          </span>
                          {v.type === 'deposit' && v.isDepositUsed && (
                            <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                              Đã đối trừ
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-center">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${typeBadge.className}`}
                        >
                          {typeBadge.label}
                        </span>
                      </td>
                      <td className="border-r border-[#F1F5F9] px-3.5 py-1.5 font-medium text-[#0F172A]">
                        <div className="line-clamp-1" title={v.customerName}>
                          {v.customerName}
                        </div>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-[12.5px] text-[#64748B]">
                        {formatDate(v.createdAt)}
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-right">
                        <div className="font-semibold text-[#0F172A]">
                          {formatCurrency(v.totalAmount)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${subInfo.className}`}
                        >
                          {subInfo.text}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3.5 py-1.5 text-center">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusBadge.className}`}
                        >
                          {statusBadge.label}
                        </span>
                      </td>
                      <td
                        className="whitespace-nowrap px-3 py-1.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB]"
                            title="Chỉnh sửa phiếu"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(v)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            title="Xóa phiếu"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
                {filteredVouchers.length}
              </strong>{' '}
              phiếu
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

      <PaymentVoucherModal
        isOpen={modalOpen}
        mode={modalMode}
        voucher={activeVoucher}
        allVouchers={vouchers}
        salesOrders={salesOrders}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-[#0F172A]/40 p-4 backdrop-blur-[2px]"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-[420px] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 className="text-[15px] font-semibold text-[#0F172A]">
                  Xác nhận xóa phiếu
                </h3>
                <p className="mt-1 text-[13px] leading-relaxed text-[#475569]">
                  Bạn có chắc chắn muốn xóa phiếu{' '}
                  <strong className="erp-code text-[#0F172A]">
                    {deleteTarget.code}
                  </strong>{' '}
                  ({deleteTarget.customerName}) không?
                  {deleteTarget.type === 'payment' &&
                    ' Các phiếu đặt cọc đã đối trừ trong phiếu này sẽ được khôi phục lại quỹ cọc.'}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-8.5 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteVoucher(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="h-8.5 cursor-pointer rounded-lg bg-[#DC2626] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#B91C1C]"
              >
                Xóa phiếu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

