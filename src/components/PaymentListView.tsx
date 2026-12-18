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
import { CUSTOMERS, SUPPLIERS } from '../data/mockData';

const PARTNER_FILTER_OPTIONS = [
  ...CUSTOMERS.map((cus) => ({
    value: cus.id,
    label: cus.name,
    subLabel: `KH · ${cus.code}`,
  })),
  ...SUPPLIERS.map((sup) => ({
    value: sup.id,
    label: sup.name,
    subLabel: `NCC · ${sup.code}`,
  })),
];
import {
  PaymentType,
  PaymentVoucher,
  SalesOrder,
  Shipment,
} from '../types';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  getCurrentMonthDateRange,
} from '../utils/format';
import { PaymentVoucherModal } from './PaymentVoucherModal';
import { SearchableSelect } from './SearchableSelect';

interface PaymentListViewProps {
  vouchers: PaymentVoucher[];
  salesOrders: SalesOrder[];
  shipments: Shipment[];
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
    className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
  },
  deposit: {
    label: 'Đặt cọc',
    className: 'border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#1D4ED8] dark:text-[#93C5FD]',
  },
  expense_payment: {
    label: 'Phiếu chi',
    className: 'border-[#FED7AA] dark:border-[#EA580C]/45 bg-[#FFF7ED] dark:bg-[#7C2D12]/40 text-[#C2410C] dark:text-[#FDBA74]',
  },
};

function getVoucherDisplayTotal(v: PaymentVoucher): number {
  if (v.totalAmount > 0) return v.totalAmount;
  if (v.type === 'payment') {
    const paidDocsTotal = (v.allocations || [])
      .filter(
        (al) =>
          (al.refType === 'sales_order' || al.refType === 'shipment') &&
          al.selected &&
          !al.id.startsWith('alloc-round-')
      )
      .reduce(
        (sum, al) =>
          sum + (Number(al.originalAmount || al.allocatedAmount) || 0),
        0
      );
    if (paidDocsTotal > 0) return paidDocsTotal;
  }
  return v.totalAmount;
}

function isVoucherPaidDone(v: PaymentVoucher): boolean {
  if (v.type === 'deposit') return Boolean(v.isDepositUsed);
  if (v.type === 'expense_payment') return v.status === 'done';
  const hasPaidSalesOrder = (v.allocations || []).some(
    (al) =>
      al.refType === 'sales_order' &&
      al.selected &&
      !al.id.startsWith('alloc-round-')
  );
  return v.status === 'done' && (Boolean(v.isDepositUsed) || hasPaidSalesOrder);
}

function getStatusBadge(v: PaymentVoucher): { label: string; className: string } {
  if (v.type === 'deposit') {
    return isVoucherPaidDone(v)
      ? {
        label: 'Đã sử dụng',
        className: 'border-[#E2E8F0] dark:border-[#26334D] bg-[#F1F5F9] dark:bg-[#1B263B] text-[#475569] dark:text-[#CBD5E1]',
      }
      : {
        label: 'Chưa sử dụng',
        className: 'border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#1D4ED8] dark:text-[#93C5FD]',
      };
  }
  return isVoucherPaidDone(v)
    ? {
      label: 'Đã thanh toán',
      className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
    }
    : {
      label: 'Chờ thanh toán',
      className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
    };
}

export const PaymentListView: React.FC<PaymentListViewProps> = ({
  vouchers,
  salesOrders,
  shipments,
  onSaveVoucher,
  onDeleteVoucher,
}) => {
  // Filters
  const [keyword, setKeyword] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'' | PaymentType>('');
  const [fromDate, setFromDate] = useState(
    () => getCurrentMonthDateRange().fromDate
  );
  const [toDate, setToDate] = useState(() => getCurrentMonthDateRange().toDate);

  // Pagination (default 10)
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'view' | 'edit'>(
    'create'
  );
  const [activeVoucher, setActiveVoucher] = useState<PaymentVoucher | null>(
    null
  );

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
        return { text: 'Đã dùng', className: 'text-[#64748B] dark:text-[#94A3B8]' };
      }
      if (used > 0) {
        return {
          text: `Đã dùng ${formatNumber(used)} · Còn ${formatCurrency(remaining)}`,
          className: 'text-[#1D4ED8] dark:text-[#93C5FD]',
        };
      }
      return { text: 'Chưa sử dụng', className: 'text-[#1D4ED8] dark:text-[#93C5FD]' };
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
          className: 'text-[#C2410C] dark:text-[#FDBA74]',
        };
      }
      return { text: 'Chi trực tiếp', className: 'text-[#64748B] dark:text-[#94A3B8]' };
    }

    const allAl = v.allocations || [];
    const roundRows = allAl.filter((al) => al.id.startsWith('alloc-round-'));
    const docRows = allAl.filter(
      (al) =>
        al.refType === 'sales_order' &&
        al.selected &&
        !al.id.startsWith('alloc-round-')
    );
    if (docRows.length === 0) {
      return v.isDepositUsed
        ? { text: 'Đã đối trừ', className: 'text-[#64748B] dark:text-[#94A3B8]' }
        : { text: 'Chưa đối trừ', className: 'text-[#1D4ED8] dark:text-[#93C5FD]' };
    }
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
        className: 'text-[#B45309] dark:text-[#FCD34D]',
      };
    }
    return { text: 'Đã trả đủ', className: 'text-[#047857] dark:text-[#6EE7B7]' };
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

  const isVoucherReadOnly = (v: PaymentVoucher) => isVoucherPaidDone(v);

  const openVoucherDetails = (v: PaymentVoucher) => {
    setModalMode(isVoucherReadOnly(v) ? 'view' : 'edit');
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
      <div className="mb-3 shrink-0 sm:mb-4">
        <h1 className="text-[20px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Quản lý Phiếu Thanh toán / Đặt cọc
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
          Tạo phiếu mới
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
                placeholder="Mã phiếu hoặc tên đối tác"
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
              options={PARTNER_FILTER_OPTIONS}
              placeholder="Tất cả khách hàng"
              ariaLabel="Lọc khách hàng"
            />
          </div>

          <div className="w-full min-w-0 sm:w-40">
            <SearchableSelect
              value={typeFilter}
              onChange={(nextValue) => {
                setTypeFilter(nextValue as '' | PaymentType);
                setCurrentPage(1);
              }}
              options={[
                { value: 'payment', label: 'Thanh toán' },
                { value: 'deposit', label: 'Đặt cọc' },
                { value: 'expense_payment', label: 'Phiếu chi' },
              ]}
              placeholder="Tất cả loại"
              ariaLabel="Lọc loại phiếu"
            />
          </div>
        </div>
      </form>

      {/* Data Table + Mobile Cards + Pagination */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1 md:flex md:flex-col md:overflow-hidden md:rounded-xl md:border md:border-[#E2E8F0] dark:md:border-[#26334D] md:bg-white dark:md:bg-[#131C2E] md:pb-0 md:shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
        {/* Mobile Card List */}
        <div className="space-y-2.5 md:hidden">
          {paginatedVouchers.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 py-12 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              Không tìm thấy phiếu thanh toán / đặt cọc nào phù hợp.
            </div>
          ) : (
            paginatedVouchers.map((v) => {
              const typeBadge = TYPE_BADGE[v.type];
              const statusBadge = getStatusBadge(v);
              const readOnly = isVoucherReadOnly(v);

              return (
                <div
                  key={v.id}
                  onClick={() => openVoucherDetails(v)}
                  className="cursor-pointer rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors active:bg-[#F8FAFC] dark:active:bg-[#24324B]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`erp-code text-[13.5px] font-semibold ${v.type === 'deposit' || v.type === 'expense_payment'
                            ? 'text-[#1C3D7E] dark:text-[#93C5FD]'
                            : 'text-[#059669] dark:text-[#34D399]'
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

                  <div className="erp-numeric mt-0.5 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    Ngày lập: {formatDate(v.createdAt) || '—'}
                  </div>
                  <div className="mt-1.5 text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {v.customerName}
                  </div>
                  <div className="mt-2 flex items-center justify-end rounded-lg border border-[#F1F5F9] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#1B263B] px-3 py-2">
                    <div className="erp-numeric text-right text-[13.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {formatCurrency(getVoucherDisplayTotal(v))}
                    </div>
                  </div>

                  <div
                    className="mt-2.5 flex items-center justify-end gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openVoucherDetails(v)}
                      className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1]"
                    >
                      {readOnly ? (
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
                <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Mã phiếu
                </th>
                <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-center">
                  Loại phiếu
                </th>
                <th className="min-w-[220px] border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5">
                  Khách hàng
                </th>
                <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-right">
                  Tổng số tiền
                </th>
                <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-2.5 text-center">
                  Trạng thái
                </th>
                <th className="w-28 whitespace-nowrap px-3 py-2.5 text-center">
                  Thao tác
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
              {paginatedVouchers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]"
                  >
                    Không tìm thấy phiếu thanh toán / đặt cọc nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedVouchers.map((v) => {
                  const typeBadge = TYPE_BADGE[v.type];
                  const statusBadge = getStatusBadge(v);
                  const readOnly = isVoucherReadOnly(v);

                  return (
                    <tr
                      key={v.id}
                      onClick={() => openVoucherDetails(v)}
                      className="group h-[40px] cursor-pointer bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                    >
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`erp-code font-semibold ${v.type === 'deposit' || v.type === 'expense_payment'
                                ? 'text-[#1C3D7E] dark:text-[#93C5FD]'
                                : 'text-[#059669] dark:text-[#34D399]'
                              }`}
                          >
                            {v.code}
                          </span>
                        </div>
                        <div className="erp-numeric mt-0.5 text-[11.5px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                          Ngày lập: {formatDate(v.createdAt) || '—'}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-center">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${typeBadge.className}`}
                        >
                          {typeBadge.label}
                        </span>
                      </td>
                      <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                        <div className="line-clamp-1" title={v.customerName}>
                          {v.customerName}
                        </div>
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-right">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {formatCurrency(getVoucherDisplayTotal(v))}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3.5 py-1.5 text-center">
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
                            onClick={() => openVoucherDetails(v)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#64748B] dark:text-[#94A3B8] transition-colors hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#2563EB] dark:hover:text-[#93C5FD]"
                            title={readOnly ? 'Xem chi tiết' : 'Chỉnh sửa phiếu'}
                          >
                            {readOnly ? (
                              <Eye className="h-3.5 w-3.5" />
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
                {filteredVouchers.length}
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

      <PaymentVoucherModal
        isOpen={modalOpen}
        mode={modalMode}
        voucher={activeVoucher}
        allVouchers={vouchers}
        salesOrders={salesOrders}
        shipments={shipments}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </>
  );
};

