import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Plus,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { CUSTOMERS } from '../data/mockData';
import {
  PaymentAllocationItem,
  PaymentType,
  PaymentVoucher,
  PaymentVoucherStatus,
  SalesOrder,
} from '../types';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  generatePaymentCode,
} from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { SearchableSelect } from './SearchableSelect';

const voucherTypes = [
  { id: 'payment', label: 'Thanh toán', createTitle: 'Lập phiếu thanh toán' },
  { id: 'deposit', label: 'Đặt cọc', createTitle: 'Lập phiếu đặt cọc' },
  { id: 'expense_payment', label: 'Phiếu chi', createTitle: 'Lập phiếu chi' },
] as const satisfies ReadonlyArray<{ id: PaymentType; label: string; createTitle: string }>;

interface PaymentVoucherModalProps {
  isOpen: boolean;
  mode: 'create' | 'view' | 'edit';
  voucher: PaymentVoucher | null;
  allVouchers: PaymentVoucher[];
  salesOrders: SalesOrder[];
  onClose: () => void;
  onSave: (
    voucherData: PaymentVoucher,
    isNew: boolean,
    splitDepositAmount: number
  ) => void;
}

const STATUS_BADGE: Record<
  PaymentVoucherStatus,
  { label: string; className: string }
> = {
  open: {
    label: 'Open',
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  done: {
    label: 'Done',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
};

interface PaymentRound {
  id: string;
  label: string;
  date: string;
  amount: number;
  note: string;
}

const QUICK_DEPOSIT_AMOUNTS = [5000000, 10000000, 20000000, 50000000];

function getSalesOrderTotal(order: SalesOrder): number {
  return order.items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0
  );
}

export const PaymentVoucherModal: React.FC<PaymentVoucherModalProps> = ({
  isOpen,
  mode,
  voucher,
  allVouchers,
  salesOrders,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<PaymentType>('payment');
  const [customerId, setCustomerId] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<PaymentVoucherStatus>('done');

  // Deposit / Expense amount & note
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [depositNote, setDepositNote] = useState('');

  // Payment / Expense allocations & Phiếu thanh toán rounds
  const [allocations, setAllocations] = useState<PaymentAllocationItem[]>([]);
  const [paymentRounds, setPaymentRounds] = useState<PaymentRound[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  const tabId = useId();
  const formBody = useRef<HTMLDivElement>(null);
  const isReadOnly = mode === 'view';
  const isTypeLocked = mode === 'view' || mode === 'edit';
  useBodyScrollLock(isOpen);

  const buildAllocationsForPartner = (
    partnerId: string,
    targetType: PaymentType
  ): PaymentAllocationItem[] => {
    if (!partnerId || targetType === 'deposit') return [];

    // Unused deposit vouchers of this customer (unchecked by default)
    const unusedDeposits: PaymentAllocationItem[] = allVouchers
      .filter(
        (v) =>
          v.type === 'deposit' &&
          v.customerId === partnerId &&
          !v.isDepositUsed
      )
      .map((v) => {
        const amt = v.depositAmount ?? v.totalAmount;
        return {
          id: `alloc-dep-${v.id}`,
          refType: 'deposit',
          refId: v.id,
          refCode: v.code,
          refDate: v.createdAt,
          originalAmount: -amt,
          allocatedAmount: -amt,
          selected: false,
          note: v.depositNote ? `Cọc: ${v.depositNote}` : 'Đối trừ tiền cọc',
        };
      });

    if (targetType === 'expense_payment') {
      return unusedDeposits;
    }

    // Sales orders for customer ('payment')
    const paidByOrderId: Record<string, number> = {};
    allVouchers
      .filter((v) => v.type === 'payment' && v.customerId === partnerId)
      .forEach((v) => {
        v.allocations?.forEach((al) => {
          if (al.refType === 'sales_order' && al.selected) {
            paidByOrderId[al.refId] =
              (paidByOrderId[al.refId] || 0) + al.allocatedAmount;
          }
        });
      });

    const unpaidOrders: PaymentAllocationItem[] = salesOrders
      .filter((o) => o.customerId === partnerId && o.status !== 'cancelled')
      .map((o) => {
        const total = getSalesOrderTotal(o);
        const alreadyPaid = paidByOrderId[o.id] || 0;
        const remaining = Math.max(0, total - alreadyPaid);
        return { order: o, remaining };
      })
      .filter((entry) => entry.remaining > 0)
      .map(({ order, remaining }) => ({
        id: `alloc-so-${order.id}`,
        refType: 'sales_order',
        refId: order.id,
        refCode: order.code,
        refDate: order.saleDate,
        originalAmount: remaining,
        allocatedAmount: 0,
        selected: false,
        note: '',
      }));

    return [...unusedDeposits, ...unpaidOrders];
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    if ((mode === 'edit' || mode === 'view') && voucher) {
      setType(voucher.type);
      setCustomerId(voucher.customerId);
      setCreatedAt(voucher.createdAt);
      setCode(voucher.code);
      setStatus(voucher.status);
      setDepositAmount(voucher.depositAmount ?? voucher.totalAmount ?? 0);
      setDepositNote(voucher.depositNote ?? '');
      const allAl = voucher.allocations
        ? voucher.allocations.map((a) => ({ ...a }))
        : [];
      const roundRows = allAl.filter((a) => a.id.startsWith('alloc-round-'));
      const tableRows = allAl.filter((a) => !a.id.startsWith('alloc-round-'));
      setAllocations(tableRows);
      if (voucher.type === 'payment') {
        if (roundRows.length > 0) {
          setPaymentRounds(
            roundRows.map((r, i) => ({
              id: r.id,
              label: r.refCode || `Đợt ${i + 1}`,
              date: r.refDate || voucher.createdAt,
              amount: Number(r.allocatedAmount) || 0,
              note: r.note || '',
            }))
          );
        } else {
          setPaymentRounds([
            {
              id: 'alloc-round-1',
              label: 'Đợt 1',
              date: voucher.createdAt,
              amount: voucher.totalAmount || 0,
              note: '',
            },
          ]);
        }
      } else {
        setPaymentRounds([]);
      }
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setType('payment');
      setCustomerId('');
      setCreatedAt(today);
      setCode(generatePaymentCode('payment', today, allVouchers.length));
      setStatus('done');
      setDepositAmount(0);
      setDepositNote('');
      setPaymentRounds([
        {
          id: 'alloc-round-1',
          label: 'Đợt 1',
          date: today,
          amount: 0,
          note: '',
        },
      ]);
      setAllocations([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, voucher]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const paymentSummary = useMemo(() => {
    let docsSelectedTotal = 0;
    let selectedDocsCount = 0;
    let depositOffsetTotal = 0;

    allocations.forEach((al) => {
      if (!al.selected) return;
      if (al.refType === 'sales_order' || al.refType === 'shipment') {
        selectedDocsCount += 1;
        docsSelectedTotal += Number(al.allocatedAmount) || 0;
      } else {
        depositOffsetTotal += Math.abs(Number(al.allocatedAmount) || 0);
      }
    });

    if (type === 'expense_payment') {
      docsSelectedTotal = depositAmount;
    }

    const roundsTotal =
      type === 'payment'
        ? paymentRounds.reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
        : 0;

    const totalCovered =
      type === 'payment'
        ? depositOffsetTotal + roundsTotal
        : depositOffsetTotal;

    const shortfall =
      type === 'payment'
        ? Math.max(0, docsSelectedTotal - totalCovered)
        : 0;

    const excessDeposit =
      depositOffsetTotal > docsSelectedTotal
        ? depositOffsetTotal - docsSelectedTotal
        : 0;

    const actualCash =
      type === 'payment'
        ? shortfall
        : Math.max(0, docsSelectedTotal - depositOffsetTotal);

    return {
      docsSelectedTotal,
      selectedDocsCount,
      depositOffsetTotal,
      roundsTotal,
      shortfall,
      excessDeposit,
      actualCash,
    };
  }, [allocations, paymentRounds, type, depositAmount]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: PaymentType) => {
    if (isTypeLocked || nextType === type) return;
    setType(nextType);
    if (formBody.current) formBody.current.scrollTop = 0;
    setCode(generatePaymentCode(nextType, createdAt, allVouchers.length));
    setErrorMsg('');

    const nextPartnerId = customerId;
    setCustomerId(nextPartnerId);
    setDepositAmount(0);
    setDepositNote('');
    setPaymentRounds(
      nextType === 'payment'
        ? [
            {
              id: 'alloc-round-1',
              label: 'Đợt 1',
              date: createdAt || new Date().toISOString().slice(0, 10),
              amount: 0,
              note: '',
            },
          ]
        : []
    );
    setAllocations(buildAllocationsForPartner(nextPartnerId, nextType));
  };

  const handlePartnerChange = (nextPartnerId: string) => {
    setCustomerId(nextPartnerId);
    if (mode === 'create') {
      setAllocations(buildAllocationsForPartner(nextPartnerId, type));
    }
  };

  const handleAutoGenerateCode = () => {
    const prefix =
      type === 'deposit' ? 'DC' : type === 'expense_payment' ? 'PC' : 'TT';
    const datePart = formatDate(
      createdAt || new Date().toISOString().slice(0, 10)
    );
    const rand = String(Math.floor(10 + Math.random() * 89));
    setCode(`${prefix} ${datePart}-${rand}`);
  };

  const toggleAllocation = (id: string) => {
    setAllocations((prev) =>
      prev.map((al) => {
        if (al.id !== id) return al;
        const nextSelected = !al.selected;
        if (al.refType === 'sales_order' || al.refType === 'shipment') {
          return {
            ...al,
            selected: nextSelected,
            allocatedAmount: nextSelected ? al.originalAmount : 0,
          };
        }
        return { ...al, selected: nextSelected };
      })
    );
  };

  const updateAllocationAmount = (id: string, rawDigits: string) => {
    const num = Math.max(0, Number(rawDigits) || 0);
    setAllocations((prev) =>
      prev.map((al) => {
        if (al.id !== id) return al;
        return {
          ...al,
          selected: num > 0 ? true : al.selected,
          allocatedAmount: num,
        };
      })
    );
  };

  const updateAllocationNote = (id: string, note: string) => {
    setAllocations((prev) =>
      prev.map((al) => (al.id === id ? { ...al, note } : al))
    );
  };

  const handleAddRound = () => {
    const nextIdx = paymentRounds.length + 1;
    setPaymentRounds((prev) => [
      ...prev,
      {
        id: `alloc-round-${Date.now()}`,
        label: `Đợt ${nextIdx}`,
        date: createdAt || new Date().toISOString().slice(0, 10),
        amount: 0,
        note: '',
      },
    ]);
  };

  const handleRemoveRound = (id: string) => {
    setPaymentRounds((prev) => prev.filter((r) => r.id !== id));
  };

  const updateRoundField = (
    id: string,
    field: keyof PaymentRound,
    value: string | number
  ) => {
    setPaymentRounds((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;

    if (!customerId) {
      setErrorMsg('Vui lòng chọn Khách hàng.');
      return;
    }
    if (!createdAt) {
      setErrorMsg('Vui lòng chọn Ngày lập phiếu.');
      return;
    }
    if (!code.trim()) {
      setErrorMsg('Vui lòng nhập hoặc tự sinh Mã phiếu.');
      return;
    }

    const matchedCustomer = CUSTOMERS.find((c) => c.id === customerId);
    const partnerName = matchedCustomer?.name ?? 'Khách hàng';

    if (type === 'deposit') {
      if (depositAmount <= 0) {
        setErrorMsg('Vui lòng nhập Số tiền đặt cọc lớn hơn 0.');
        return;
      }

      const payload: PaymentVoucher = {
        id: mode === 'edit' && voucher ? voucher.id : `pv-${Date.now()}`,
        code: code.trim().toUpperCase(),
        type: 'deposit',
        partnerType: 'customer',
        customerId,
        customerName: partnerName,
        createdAt,
        status,
        depositAmount,
        depositNote: depositNote.trim(),
        isDepositUsed:
          mode === 'edit' && voucher ? voucher.isDepositUsed : false,
        totalAmount: depositAmount,
      };
      onSave(payload, mode === 'create', 0);
      return;
    }

    if (type === 'expense_payment') {
      if (depositAmount <= 0) {
        setErrorMsg('Vui lòng nhập Số tiền chi lớn hơn 0.');
        return;
      }

      const payload: PaymentVoucher = {
        id: mode === 'edit' && voucher ? voucher.id : `pv-${Date.now()}`,
        code: code.trim().toUpperCase(),
        type: 'expense_payment',
        partnerType: 'customer',
        customerId,
        customerName: partnerName,
        createdAt,
        status,
        depositAmount,
        depositNote: depositNote.trim(),
        allocations,
        totalAmount: depositAmount,
      };
      onSave(payload, mode === 'create', paymentSummary.excessDeposit);
      return;
    }

    // Payment validation
    const selectedRows = allocations.filter((a) => a.selected);
    const hasRoundAmount = paymentRounds.some((r) => r.amount > 0);
    if (selectedRows.length === 0 && !hasRoundAmount) {
      setErrorMsg(
        'Vui lòng chọn ít nhất 1 phiếu bán hàng / đặt cọc hoặc nhập số tiền thanh toán.'
      );
      return;
    }

    if (paymentSummary.shortfall > 0) {
      setErrorMsg(
        `Không thể lưu phiếu vì còn chênh lệch ${formatCurrency(
          paymentSummary.shortfall
        )} chưa thanh toán đủ.`
      );
      return;
    }

    const roundAllocations: PaymentAllocationItem[] = paymentRounds.map(
      (r, idx) => ({
        id: r.id.startsWith('alloc-round-') ? r.id : `alloc-round-${idx + 1}`,
        refType: 'sales_order',
        refId: 'payment-round',
        refCode: r.label || `Đợt ${idx + 1}`,
        refDate: r.date || createdAt,
        originalAmount: 0,
        allocatedAmount: Number(r.amount) || 0,
        selected: true,
        note: r.note || '',
      })
    );

    const payload: PaymentVoucher = {
      id: mode === 'edit' && voucher ? voucher.id : `pv-${Date.now()}`,
      code: code.trim().toUpperCase(),
      type,
      partnerType: 'customer',
      customerId,
      customerName: partnerName,
      createdAt,
      status,
      allocations: [...allocations, ...roundAllocations],
      totalAmount: paymentSummary.roundsTotal,
    };

    onSave(payload, mode === 'create', paymentSummary.excessDeposit);
  };

  const badge = STATUS_BADGE[status];
  const isExpense = type === 'expense_payment';
  const isSaveDisabled =
    type === 'payment' &&
    (paymentSummary.shortfall > 0 ||
      (paymentSummary.selectedDocsCount === 0 &&
        paymentSummary.depositOffsetTotal === 0 &&
        paymentSummary.roundsTotal === 0));

  const summaryCards = (
    <>
      <div className="flex flex-col justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
        <div className="text-[11px] font-medium text-[#64748B] sm:text-[12px]">
          {isExpense
            ? 'Tổng tiền chi'
            : `Tiền đơn hàng (${paymentSummary.selectedDocsCount})`}
        </div>
        <div className="erp-numeric mt-0.5 text-[14.5px] font-bold text-[#0F172A] sm:text-[18px]">
          {formatCurrency(paymentSummary.docsSelectedTotal)}
        </div>
      </div>

      <div className="flex flex-col justify-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/70 px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
        <div className="text-[11px] font-medium text-[#1D4ED8] sm:text-[12px]">
          Đối trừ cọc
        </div>
        <div className="erp-numeric mt-0.5 text-[14.5px] font-bold text-[#2563EB] sm:text-[18px]">
          {paymentSummary.depositOffsetTotal > 0
            ? `-${formatCurrency(paymentSummary.depositOffsetTotal)}`
            : formatCurrency(0)}
        </div>
      </div>

      <div className="flex flex-col justify-center rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
        <div className="text-[11px] font-medium text-[#92400E] sm:text-[12px]">
          Dư cọc tách DC mới
        </div>
        <div className="erp-numeric mt-0.5 text-[14.5px] font-bold text-[#B45309] sm:text-[18px]">
          {formatCurrency(paymentSummary.excessDeposit)}
        </div>
      </div>

      <div
        className={`flex flex-col justify-center rounded-xl border px-3 py-2 shadow-xs sm:px-4 sm:py-3 ${
          isExpense
            ? 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]'
            : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
        }`}
      >
        <div className="text-[11px] font-medium sm:text-[12px]">
          {isExpense ? 'Thực chi thêm' : 'Thực thu thêm'}
        </div>
        <div className="erp-numeric mt-0.5 text-[14.5px] font-bold sm:text-[18px]">
          {formatCurrency(paymentSummary.actualCash)}
        </div>
      </div>
    </>
  );

  return (
    <div
      className="fixed inset-x-0 top-0 z-40 flex h-dvh items-center justify-center overscroll-contain bg-[#0F172A]/40 p-2 backdrop-blur-[2px] transition-opacity sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex h-full max-h-full w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl sm:h-auto"
      >
        {/* Modal Header */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-[#0F172A] sm:text-[16px]">
              {mode === 'create'
                ? voucherTypes.find((tab) => tab.id === type)?.createTitle
                : `Phiếu ${
                    type === 'deposit'
                      ? 'Đặt cọc'
                      : isExpense
                      ? 'Chi'
                      : 'TT'
                  } · ${voucher?.code}`}
            </h2>
            <span
              className={`hidden shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${badge.className}`}
            >
              {badge.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            title="Đóng (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="flex shrink-0 items-center gap-2 border-b border-[#FECACA] bg-[#FEF2F2] px-6 py-2.5 text-[12.5px] font-medium text-[#B91C1C]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Loại phiếu"
          className="grid shrink-0 grid-cols-3 gap-x-1 border-b border-[#E2E8F0] px-3 sm:flex sm:gap-x-6 sm:px-6"
        >
          {voucherTypes.map(({ id, label }, index) => (
            <button
              key={id}
              id={`${tabId}-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={type === id}
              aria-controls={`${tabId}-panel`}
              tabIndex={type === id ? 0 : -1}
              disabled={isTypeLocked && type !== id}
              onClick={() => handleTypeChange(id)}
              onKeyDown={(event) => {
                if (isTypeLocked) return;
                const tabCount = voucherTypes.length;
                const nextIndex = {
                  ArrowLeft: (index - 1 + tabCount) % tabCount,
                  ArrowRight: (index + 1) % tabCount,
                  Home: 0,
                  End: tabCount - 1,
                }[event.key];
                if (nextIndex === undefined) return;
                event.preventDefault();
                const nextType = voucherTypes[nextIndex].id;
                handleTypeChange(nextType);
                document.getElementById(`${tabId}-tab-${nextType}`)?.focus();
              }}
              className="min-h-11 whitespace-nowrap border-b-2 border-transparent px-1 text-[12.5px] font-semibold text-[#475569] enabled:cursor-pointer enabled:hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] disabled:text-[#94A3B8] aria-selected:border-[#2563EB] aria-selected:text-[#1D4ED8]"
            >
              {label}
            </button>
          ))}
        </div>

        <div
          id={`${tabId}-panel`}
          ref={formBody}
          role="tabpanel"
          aria-labelledby={`${tabId}-tab-${type}`}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-white"
        >
          {/* PHẦN HEADER FORM */}
          <section className="border-b border-[#E2E8F0] bg-[#F8FAFC]/70 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
            <div className="md:col-span-4">
              <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                Khách hàng <span className="text-[#DC2626]">*</span>
              </label>
              {isReadOnly ? (
                <input
                  type="text"
                  readOnly
                  aria-label="Khách hàng"
                  value={voucher?.customerName ?? ''}
                  className="h-9 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] text-[#334155]"
                />
              ) : (
                <SearchableSelect
                  value={customerId}
                  onChange={handlePartnerChange}
                  options={CUSTOMERS.map((customer) => ({
                    value: customer.id,
                    label: `${customer.code} — ${customer.name}`,
                  }))}
                  placeholder="Chọn hoặc tìm khách hàng"
                  ariaLabel="Khách hàng"
                />
              )}
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                Ngày lập
              </label>
              <input
                type="date"
                readOnly={isReadOnly}
                value={createdAt}
                onChange={(e) => setCreatedAt(e.target.value)}
                className="erp-numeric h-9 w-full min-w-0 max-w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#0F172A] shadow-2xs transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] read-only:text-[#334155]"
              />
            </div>

            <div className="md:col-span-4">
              <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                Mã phiếu
              </label>
              <div className="flex rounded-lg shadow-2xs">
                <input
                  type="text"
                  readOnly={isReadOnly}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="VD: TT 07/12/2026-01"
                  className={`erp-code h-9 flex-1 border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium uppercase text-[#0F172A] transition-all focus:z-10 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] read-only:text-[#334155] ${
                    isReadOnly ? 'rounded-lg' : 'rounded-l-lg border-r-0'
                  }`}
                />
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={handleAutoGenerateCode}
                    className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-r-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[12px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                    title="Tự động sinh mã phiếu mới"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-[#2563EB]" />
                    Tự sinh mã
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                Trạng thái
              </label>
              <div className="relative">
                <select
                  disabled={isReadOnly}
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as PaymentVoucherStatus)
                  }
                  className="h-9 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-[13px] font-medium text-[#0F172A] shadow-2xs transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-default disabled:bg-[#F8FAFC] disabled:text-[#334155]"
                >
                  <option value="open">Open</option>
                  <option value="done">Done</option>
                </select>
                {!isReadOnly && (
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                )}
              </div>
            </div>
          </div>
        </section>

          {/* NỘI DUNG ĐỘNG THEO LOẠI PHIẾU */}
          {type === 'deposit' ? (
            <section className="px-4 py-4 sm:px-6 sm:py-6">
              <div className="mx-auto max-w-[680px] space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 p-4 sm:space-y-5 sm:p-6">
                <div>
                  <label className="mb-2 block text-[12.5px] font-semibold uppercase tracking-wider text-[#475569]">
                    Số tiền đặt cọc <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="numeric"
                      readOnly={isReadOnly}
                      value={!isReadOnly && depositAmount === 0 ? '' : formatNumber(depositAmount)}
                      placeholder="0"
                      onChange={(e) =>
                        setDepositAmount(
                          Math.max(
                            0,
                            Number(e.target.value.replace(/\D/g, '')) || 0
                          )
                        )
                      }
                      className="erp-numeric h-12 w-full rounded-xl border border-[#CBD5E1] bg-white pl-4 pr-10 text-right text-[22px] font-bold text-[#2563EB] shadow-2xs transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC]"
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-[#64748B]">
                      ₫
                    </span>
                  </div>

                  {!isReadOnly && (
                    <div className="mt-2.5 hidden flex-wrap items-center gap-2 sm:flex">
                      <span className="text-[11.5px] text-[#64748B]">
                        Cộng nhanh:
                      </span>
                      {QUICK_DEPOSIT_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setDepositAmount((p) => p + amt)}
                          className="erp-numeric cursor-pointer rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[12px] font-medium text-[#1D4ED8] transition-colors hover:bg-[#DBEAFE]"
                        >
                          + {formatNumber(amt)}
                        </button>
                      ))}
                      {depositAmount > 0 && (
                        <button
                          type="button"
                          onClick={() => setDepositAmount(0)}
                          className="cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[12px] text-[#64748B] hover:bg-[#F1F5F9]"
                        >
                          Đặt lại 0
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block text-[12.5px] font-semibold uppercase tracking-wider text-[#475569]">
                    Ghi chú đặt cọc
                  </label>
                  <textarea
                    rows={3}
                    readOnly={isReadOnly}
                    value={depositNote}
                    onChange={(e) => setDepositNote(e.target.value)}
                    placeholder="VD: Chuyển khoản đặt cọc lô hàng tuần 2 tháng 12..."
                    className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC]"
                  />
                </div>
              </div>
            </section>
          ) : isExpense ? (
            <section className="px-4 py-4 sm:px-6 sm:py-5">
              <div className="mx-auto max-w-[760px] space-y-4">
                {/* 1. Phiếu đặt cọc khả dụng của khách hàng */}
                <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/40 p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="whitespace-nowrap text-[11px] font-bold uppercase tracking-wide text-[#1C3D7E] sm:text-[12px] sm:tracking-wider">
                      Phiếu đặt cọc<span className="sr-only sm:not-sr-only"> của khách hàng</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full border border-[#BFDBFE] bg-white px-2 py-0.5 text-[10px] font-medium text-[#1D4ED8] sm:px-2.5 sm:text-[11px]">
                      {allocations.length} phiếu khả dụng
                    </span>
                  </div>

                  {allocations.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-white/80 px-4 py-4 text-center text-[12.5px] text-[#64748B]">
                      {customerId
                        ? 'Khách hàng này hiện chưa có phiếu đặt cọc khả dụng.'
                        : 'Vui lòng chọn khách hàng để hiển thị các phiếu đặt cọc khả dụng.'}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {allocations.map((al) => {
                        const depAmt = Math.abs(Number(al.allocatedAmount) || 0);
                        return (
                          <label
                            key={al.id}
                            className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                              al.selected
                                ? 'border-[#2563EB]/40 bg-white shadow-2xs'
                                : 'border-[#E2E8F0] bg-white/60 opacity-65'
                            } ${isReadOnly ? 'cursor-default' : 'cursor-pointer'}`}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <input
                                type="checkbox"
                                disabled={isReadOnly}
                                checked={al.selected}
                                onChange={() => toggleAllocation(al.id)}
                                className="h-4 w-4 shrink-0 cursor-pointer rounded border-[#CBD5E1] accent-[#2563EB] disabled:cursor-default"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="erp-code text-[13px] font-semibold text-[#1C3D7E]">
                                    {al.refCode}
                                  </span>
                                  <span className="erp-numeric text-[11.5px] text-[#64748B]">
                                    {formatDate(al.refDate)}
                                  </span>
                                </div>
                                <div className="truncate text-[12px] text-[#475569]">
                                  {al.note}
                                </div>
                              </div>
                            </div>
                            <span className="erp-numeric shrink-0 text-[13.5px] font-bold text-[#2563EB]">
                              {formatCurrency(depAmt)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Nhập tiền chi & Ghi chú */}
                <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 p-4 sm:space-y-5 sm:p-5">
                  <div>
                    <label className="mb-2 block text-[12.5px] font-semibold uppercase tracking-wider text-[#475569]">
                      Số tiền chi
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        inputMode="numeric"
                        readOnly={isReadOnly}
                        value={!isReadOnly && depositAmount === 0 ? '' : formatNumber(depositAmount)}
                        placeholder="0"
                        onChange={(e) =>
                          setDepositAmount(
                            Math.max(
                              0,
                              Number(e.target.value.replace(/\D/g, '')) || 0
                            )
                          )
                        }
                        className="erp-numeric h-12 w-full rounded-xl border border-[#CBD5E1] bg-white pl-4 pr-10 text-right text-[22px] font-bold text-[#EA580C] shadow-2xs transition-all focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/15 read-only:bg-[#F8FAFC]"
                      />
                      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-[#64748B]">
                        ₫
                      </span>
                    </div>

                    {!isReadOnly && (
                      <div className="mt-2.5 hidden flex-wrap items-center gap-2 sm:flex">
                        <span className="text-[11.5px] text-[#64748B]">
                          Chọn nhanh:
                        </span>
                        {paymentSummary.depositOffsetTotal > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDepositAmount(paymentSummary.depositOffsetTotal)
                            }
                            className="erp-numeric cursor-pointer rounded-lg border border-[#FED7AA] bg-[#FFF7ED] px-2.5 py-1 text-[12px] font-semibold text-[#C2410C] transition-colors hover:bg-[#FFEDD5]"
                          >
                            = Tổng cọc chọn ({formatNumber(paymentSummary.depositOffsetTotal)})
                          </button>
                        )}
                        {QUICK_DEPOSIT_AMOUNTS.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setDepositAmount((p) => p + amt)}
                            className="erp-numeric cursor-pointer rounded-lg border border-[#FED7AA] bg-[#FFF7ED]/70 px-2.5 py-1 text-[12px] font-medium text-[#C2410C] transition-colors hover:bg-[#FFEDD5]"
                          >
                            + {formatNumber(amt)}
                          </button>
                        ))}
                        {depositAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => setDepositAmount(0)}
                            className="cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 text-[12px] text-[#64748B] hover:bg-[#F1F5F9]"
                          >
                            Đặt lại 0
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-semibold uppercase tracking-wider text-[#475569]">
                      Ghi chú chi
                    </label>
                    <textarea
                      rows={3}
                      readOnly={isReadOnly}
                      value={depositNote}
                      onChange={(e) => setDepositNote(e.target.value)}
                      placeholder="VD: Hoàn trả tiền cọc dư, chi hỗ trợ giao nhận, chi hộ khách hàng..."
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] transition-all focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/15 read-only:bg-[#F8FAFC]"
                    />
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="space-y-4 px-4 py-3.5 sm:px-6 sm:py-4">
              {/* BẢNG 1: PHIẾU THANH TOÁN (NHIỀU ĐỢT) */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                    <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#0F172A] sm:text-[12px] sm:tracking-wider">
                      Phiếu thanh toán
                    </h3>
                    <span className="whitespace-nowrap rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-medium text-[#047857]">
                      {paymentRounds.length} đợt
                    </span>
                  </div>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={handleAddRound}
                      aria-label="Thêm đợt thanh toán"
                      className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-2 text-[12px] font-semibold text-[#047857] transition-colors hover:bg-[#D1FAE5] sm:px-3"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Thêm đợt<span className="hidden sm:inline"> thanh toán</span></span>
                    </button>
                  )}
                </div>

                {/* Mobile Cards for Phiếu thanh toán */}
                <div className="space-y-2 md:hidden">
                  {(() => {
                    let runningSum = paymentSummary.depositOffsetTotal;
                    return paymentRounds.map((r, idx) => {
                      runningSum += Number(r.amount) || 0;
                      const remainingAfter = Math.max(
                        0,
                        paymentSummary.docsSelectedTotal - runningSum
                      );
                      return (
                        <div
                          key={r.id}
                          className="rounded-xl border border-[#E2E8F0] bg-white p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#047857]">
                                {r.label || `Đợt ${idx + 1}`}
                              </span>
                              <input
                                type="date"
                                readOnly={isReadOnly}
                                value={r.date}
                                onChange={(e) =>
                                  updateRoundField(r.id, 'date', e.target.value)
                                }
                                className="erp-numeric h-7 rounded border border-[#E2E8F0] bg-white px-2 text-[12px] text-[#0F172A] read-only:border-transparent read-only:bg-transparent"
                              />
                            </div>
                            {!isReadOnly && paymentRounds.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRound(r.id)}
                                className="rounded p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                                title="Xóa đợt"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-0.5 block text-[10.5px] font-medium text-[#64748B]">
                                Số tiền thanh toán
                              </label>
                              <input
                                type="text"
                                inputMode="numeric"
                                readOnly={isReadOnly}
                                value={!isReadOnly && r.amount === 0 ? '' : formatNumber(r.amount)}
                                placeholder="0"
                                onChange={(e) =>
                                  updateRoundField(
                                    r.id,
                                    'amount',
                                    Math.max(
                                      0,
                                      Number(e.target.value.replace(/\D/g, '')) || 0
                                    )
                                  )
                                }
                                className="erp-numeric h-8 w-full rounded-lg border border-[#CBD5E1] bg-white px-2 text-right text-[13px] font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none read-only:border-transparent read-only:bg-transparent"
                              />
                            </div>
                            <div>
                              <div className="mb-0.5 text-[10.5px] font-medium text-[#64748B]">
                                Chênh lệch
                              </div>
                              <div className="erp-numeric mt-1.5 text-right text-[13px] font-medium text-[#0F172A]">
                                {remainingAfter > 0 ? (
                                  formatNumber(remainingAfter)
                                ) : (
                                  <span className="text-[#94A3B8]">-</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <input
                            type="text"
                            readOnly={isReadOnly}
                            value={r.note}
                            onChange={(e) =>
                              updateRoundField(r.id, 'note', e.target.value)
                            }
                            placeholder={isReadOnly ? '-' : 'Ghi chú đợt...'}
                            className="mt-2 h-7 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC]/60 px-2 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none read-only:border-transparent read-only:bg-transparent"
                          />
                        </div>
                      );
                    });
                  })()}
                </div>

                {/* Desktop Table for Phiếu thanh toán */}
                <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                  <table className="w-full min-w-[900px] border-collapse text-left">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="w-12 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-center">
                          STT
                        </th>
                        <th className="w-40 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                          Đợt thanh toán
                        </th>
                        <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                          Ngày thanh toán
                        </th>
                        <th className="w-48 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                          Số tiền thanh toán
                        </th>
                        <th className="min-w-[200px] whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                          Note
                        </th>
                        <th className="w-44 whitespace-nowrap px-3 py-2.5 text-right">
                          Chênh lệch
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                      {(() => {
                        let runningSum = paymentSummary.depositOffsetTotal;
                        return paymentRounds.map((r, idx) => {
                          runningSum += Number(r.amount) || 0;
                          const remainingAfter = Math.max(
                            0,
                            paymentSummary.docsSelectedTotal - runningSum
                          );
                          return (
                            <tr
                              key={r.id}
                              className="bg-white transition-colors hover:bg-[#F8FAFC]"
                            >
                              <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-center text-[12.5px] text-[#64748B]">
                                {idx + 1}
                              </td>
                              <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                                    {r.label || `Đợt ${idx + 1}`}
                                  </span>
                                  {!isReadOnly && paymentRounds.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveRound(r.id)}
                                      className="rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                                      title="Xóa đợt thanh toán"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] p-1">
                                <input
                                  type="date"
                                  readOnly={isReadOnly}
                                  value={r.date}
                                  onChange={(e) =>
                                    updateRoundField(r.id, 'date', e.target.value)
                                  }
                                  className="erp-numeric h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none read-only:hover:border-transparent"
                                />
                              </td>
                              <td className="border-r border-[#F1F5F9] p-1">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  readOnly={isReadOnly}
                                  value={!isReadOnly && r.amount === 0 ? '' : formatNumber(r.amount)}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateRoundField(
                                      r.id,
                                      'amount',
                                      Math.max(
                                        0,
                                        Number(e.target.value.replace(/\D/g, '')) ||
                                          0
                                      )
                                    )
                                  }
                                  className="erp-numeric h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-right text-[13px] font-semibold text-[#0F172A] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent"
                                />
                              </td>
                              <td className="border-r border-[#F1F5F9] p-1">
                                <input
                                  type="text"
                                  readOnly={isReadOnly}
                                  value={r.note}
                                  onChange={(e) =>
                                    updateRoundField(r.id, 'note', e.target.value)
                                  }
                                  placeholder={
                                    isReadOnly ? '-' : 'Nhập ghi chú đợt...'
                                  }
                                  className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent"
                                />
                              </td>
                              <td className="erp-numeric whitespace-nowrap px-3 py-1.5 text-right text-[13px] font-medium text-[#0F172A]">
                                {remainingAfter > 0 ? (
                                  formatNumber(remainingAfter)
                                ) : (
                                  <span className="text-[#94A3B8]">-</span>
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>

              {[
                {
                  key: 'deposits',
                  title: 'Phiếu đặt cọc',
                  rows: allocations.filter((row) => row.refType === 'deposit'),
                  noRows: 'Không có phiếu đặt cọc khả dụng.',
                },
                {
                  key: 'sales',
                  title: 'Phiếu bán hàng',
                  rows: allocations.filter((row) => row.refType !== 'deposit'),
                  noRows: 'Không có phiếu bán hàng cần thanh toán.',
                },
              ].map(({ key, title, rows, noRows }) => {
                const isDepositTable = key === 'deposits';
                const headingId = `payment-allocation-${key}`;
                const emptyMessage = customerId
                  ? noRows
                  : 'Chọn khách hàng để xem chứng từ.';

                return (
                  <section key={key} aria-labelledby={headingId}>
                    <div className="mb-2.5 flex items-center gap-2">
                      <h3 id={headingId} className="text-[12px] font-bold uppercase tracking-wider text-[#0F172A]">
                        {title}
                      </h3>
                      <span className="whitespace-nowrap rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                        {rows.length} phiếu
                      </span>
                    </div>

                    {/* Mobile Allocation Card List */}
                    <div className="space-y-2.5 md:hidden">
                      {rows.length === 0 ? (
                        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 px-4 py-8 text-center text-[13px] text-[#64748B]">
                          {emptyMessage}
                        </div>
                      ) : (
                        rows.map((al) => {
                          const diff =
                            isDepositTable || al.originalAmount === 0
                              ? 0
                              : al.selected
                              ? al.originalAmount - (Number(al.allocatedAmount) || 0)
                              : 0;

                          return (
                            <div
                              key={al.id}
                              className={`rounded-xl border p-3 transition-colors ${
                                !al.selected
                                  ? 'border-[#E2E8F0] bg-[#F8FAFC]/60 opacity-65'
                                  : isDepositTable
                                  ? 'border-[#BFDBFE] bg-[#EFF6FF]/45'
                                  : 'border-[#E2E8F0] bg-white'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    aria-label={`Chọn ${al.refCode}`}
                                    disabled={isReadOnly}
                                    checked={al.selected}
                                    onChange={() => toggleAllocation(al.id)}
                                    className={`h-4 w-4 rounded ${
                                      isDepositTable
                                        ? 'accent-[#2563EB]'
                                        : 'accent-[#059669]'
                                    }`}
                                  />
                                  <span
                                    className={`erp-code text-[13px] font-semibold ${
                                      isDepositTable
                                        ? 'text-[#1C3D7E]'
                                        : 'text-[#059669]'
                                    }`}
                                  >
                                    {al.refCode}
                                  </span>
                                </div>
                                <span className="erp-numeric text-[11.5px] text-[#64748B]">
                                  {formatDate(al.refDate)}
                                </span>
                              </div>

                              <div className="mt-2.5 grid grid-cols-2 gap-2">
                                <div>
                                  <div className="text-[10.5px] font-medium text-[#64748B]">
                                    Tổng tiền
                                  </div>
                                  <div
                                    className={`erp-numeric mt-1 text-[13px] font-semibold ${
                                      isDepositTable
                                        ? 'text-[#2563EB]'
                                        : 'text-[#0F172A]'
                                    }`}
                                  >
                                    {formatCurrency(al.originalAmount)}
                                  </div>
                                </div>
                                <div>
                                  <label className="mb-0.5 block text-[10.5px] font-medium text-[#64748B]">
                                    {isDepositTable ? 'Tiền cọc đối trừ' : 'Số tiền thanh toán'}
                                  </label>
                                  {isDepositTable ? (
                                    <div className="erp-numeric mt-1 text-[13px] font-bold text-[#2563EB]">
                                      {al.selected
                                        ? formatCurrency(al.allocatedAmount)
                                        : '0 ₫'}
                                    </div>
                                  ) : (
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      readOnly={isReadOnly}
                                      value={!isReadOnly && al.allocatedAmount === 0 ? '' : formatNumber(al.allocatedAmount)}
                                      placeholder="0"
                                      onChange={(e) =>
                                        updateAllocationAmount(
                                          al.id,
                                          e.target.value.replace(/\D/g, '')
                                        )
                                      }
                                      className="erp-numeric h-8 w-full rounded-lg border border-[#CBD5E1] bg-white px-2 text-right text-[13px] font-semibold text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent"
                                    />
                                  )}
                                </div>
                              </div>

                              <div className="mt-2 flex items-center gap-2 border-t border-[#F1F5F9] pt-2">
                                <input
                                  type="text"
                                  readOnly={isReadOnly}
                                  value={al.note}
                                  onChange={(e) =>
                                    updateAllocationNote(al.id, e.target.value)
                                  }
                                  placeholder={isReadOnly ? '-' : 'Ghi chú...'}
                                  className="h-7 flex-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC]/60 px-2 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:bg-white focus:outline-none read-only:border-transparent read-only:bg-transparent"
                                />
                                {diff !== 0 && (
                                  <span className="erp-numeric shrink-0 text-[11.5px] font-medium text-[#B45309]">
                                    Lệch: {formatNumber(diff)}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                      <table aria-labelledby={headingId} className="w-full min-w-[960px] border-collapse text-left">
                        <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                          <tr>
                            <th className="w-12 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-center">
                              STT
                            </th>
                            <th className="w-56 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                              {isDepositTable ? 'Mã phiếu đặt cọc' : 'Mã chứng từ'}
                            </th>
                            <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                              {isDepositTable ? 'Ngày đặt cọc' : 'Ngày bán'}
                            </th>
                            <th className="w-40 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                              {isDepositTable ? 'Tiền đặt cọc' : 'Tổng tiền bán'}
                            </th>
                            <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                              {isDepositTable ? 'Tiền cọc đối trừ' : 'Số tiền thanh toán'}
                            </th>
                            <th className="w-16 whitespace-nowrap border-r border-[#F1F5F9] px-2 py-2.5 text-center">
                              Chọn
                            </th>
                            <th className="min-w-[180px] whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                              Ghi chú
                            </th>
                            {!isDepositTable && (
                              <th className="w-32 whitespace-nowrap px-3 py-2.5 text-center">
                                Chênh lệch
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                          {rows.length === 0 ? (
                            <tr>
                              <td
                                colSpan={isDepositTable ? 7 : 8}
                                className="bg-[#F8FAFC]/50 py-12 text-center text-[#64748B]"
                              >
                                {emptyMessage}
                              </td>
                            </tr>
                          ) : (
                            rows.map((al, idx) => {
                              const diff =
                                isDepositTable || al.originalAmount === 0
                                  ? 0
                                  : al.selected
                                  ? al.originalAmount -
                                    (Number(al.allocatedAmount) || 0)
                                  : 0;

                              return (
                                <tr
                                  key={al.id}
                                  className={`transition-colors ${
                                    !al.selected
                                      ? 'bg-[#F8FAFC]/60 opacity-65'
                                      : isDepositTable
                                      ? 'bg-[#EFF6FF]/45 hover:bg-[#EFF6FF]/75'
                                      : 'bg-white hover:bg-[#F8FAFC]'
                                  }`}
                                >
                                  <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-center text-[12.5px] text-[#64748B]">
                                    {idx + 1}
                                  </td>
                                  <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`erp-code font-semibold ${
                                          isDepositTable
                                            ? 'text-[#1C3D7E]'
                                            : 'text-[#059669]'
                                        }`}
                                      >
                                        {al.refCode}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-[12.5px] text-[#64748B]">
                                    {formatDate(al.refDate)}
                                  </td>
                                  <td
                                    className={`erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-right font-medium ${
                                      isDepositTable
                                        ? 'text-[#2563EB]'
                                        : 'text-[#0F172A]'
                                    }`}
                                  >
                                    {formatCurrency(al.originalAmount)}
                                  </td>
                                  <td className="border-r border-[#F1F5F9] p-1">
                                    {isDepositTable ? (
                                      <div className="erp-numeric px-2 py-1 text-right text-[13px] font-semibold text-[#2563EB]">
                                        {al.selected
                                          ? formatCurrency(al.allocatedAmount)
                                          : '0 ₫'}
                                      </div>
                                    ) : (
                                      <input
                                        type="text"
                                        inputMode="numeric"
                                        readOnly={isReadOnly}
                                        value={!isReadOnly && al.allocatedAmount === 0 ? '' : formatNumber(al.allocatedAmount)}
                                        placeholder="0"
                                        onChange={(e) =>
                                          updateAllocationAmount(
                                            al.id,
                                            e.target.value.replace(/\D/g, '')
                                          )
                                        }
                                        className="erp-numeric h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-right text-[13px] font-semibold text-[#0F172A] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent"
                                      />
                                    )}
                                  </td>
                                  <td className="border-r border-[#F1F5F9] px-2 py-1.5 text-center">
                                    <input
                                      type="checkbox"
                                      aria-label={`Chọn ${al.refCode}`}
                                      disabled={isReadOnly}
                                      checked={al.selected}
                                      onChange={() => toggleAllocation(al.id)}
                                      className={`h-4 w-4 cursor-pointer rounded border-[#CBD5E1] disabled:cursor-default ${
                                        isDepositTable
                                          ? 'accent-[#2563EB]'
                                          : 'accent-[#059669]'
                                      }`}
                                    />
                                  </td>
                                  <td className="border-r border-[#F1F5F9] p-1">
                                    <input
                                      type="text"
                                      readOnly={isReadOnly}
                                      value={al.note}
                                      onChange={(e) =>
                                        updateAllocationNote(al.id, e.target.value)
                                      }
                                      placeholder={
                                        isReadOnly ? '-' : 'Nhập ghi chú...'
                                      }
                                      className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent"
                                    />
                                  </td>
                                  {!isDepositTable && (
                                    <td className="erp-numeric whitespace-nowrap px-3 py-1.5 text-center text-[13px] font-medium text-[#0F172A]">
                                      {diff === 0 ? (
                                        <span className="text-[#94A3B8]">-</span>
                                      ) : (
                                        formatNumber(diff)
                                      )}
                                    </td>
                                  )}
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })}
            </section>
          )}
          {type !== 'deposit' && (
            <div className="grid grid-cols-1 gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-center sm:hidden">
              {summaryCards}
            </div>
          )}
        </div>

        {/* FOOTER SUMMARY CARDS & ACTIONS */}
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:gap-3 sm:px-6 sm:py-4 lg:flex-row lg:items-center">
          {type === 'deposit' ? (
            <div className="flex items-center justify-end gap-2 sm:gap-2.5 lg:ml-auto">
              {isReadOnly ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9.5 w-full cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-5 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] sm:w-auto sm:min-w-[110px]"
                >
                  Đóng
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9.5 flex-1 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] sm:flex-initial sm:px-5"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex h-9.5 flex-[2] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] sm:min-w-[144px] sm:flex-initial sm:px-5"
                  >
                    <Check className="h-4 w-4" />
                    {mode === 'create' ? 'Lưu phiếu' : 'Cập nhật'}
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="hidden min-w-0 flex-1 grid-cols-2 gap-3 sm:grid lg:grid-cols-4">
                {summaryCards}
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-2.5">
                {isReadOnly ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-9.5 w-full cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-5 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] sm:w-auto sm:min-w-[110px]"
                  >
                    Đóng
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onClose}
                      className="h-9.5 flex-1 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] sm:flex-initial sm:px-5"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={isSaveDisabled}
                      className="flex h-9.5 flex-[2] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[144px] sm:flex-initial sm:px-5"
                    >
                      <Check className="h-4 w-4" />
                      {mode === 'create' ? 'Lưu phiếu' : 'Cập nhật'}
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </form>
    </div>
  );
};
