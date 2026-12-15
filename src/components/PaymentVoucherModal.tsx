import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Plus,
  RefreshCw,
  Trash2,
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

const voucherTypeOptions = voucherTypes.map(({ id, label }) => ({ value: id, label }));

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
    splitDepositAmount: number,
    excessAction?: 'split_deposit' | 'refund'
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
  const [hasLoadedDocs, setHasLoadedDocs] = useState(false);
  const [paymentRounds, setPaymentRounds] = useState<PaymentRound[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [excessChoicePayload, setExcessChoicePayload] = useState<{
    payload: PaymentVoucher;
    isNew: boolean;
    excessAmount: number;
  } | null>(null);

  const formBody = useRef<HTMLDivElement>(null);
  const isReadOnly = mode === 'view';
  const isTypeLocked = mode === 'view' || mode === 'edit';
  useBodyScrollLock(isOpen);

  const buildAllocationsForPartner = (
    partnerId: string,
    targetType: PaymentType
  ): PaymentAllocationItem[] => {
    if (!partnerId) return [];

    // Unused deposit vouchers & unallocated prepaid payment vouchers of this customer
    const unusedDeposits: PaymentAllocationItem[] = allVouchers
      .filter((v) => {
        if (v.customerId !== partnerId || v.isDepositUsed) return false;
        if (v.id === voucher?.id) return false;
        if (v.type === 'deposit') return true;
        if (v.type === 'payment' && v.totalAmount > 0) {
          const hasSalesOrder = (v.allocations || []).some(
            (al) =>
              al.refType === 'sales_order' &&
              al.selected &&
              !al.id.startsWith('alloc-round-')
          );
          return !hasSalesOrder;
        }
        return false;
      })
      .map((v) => {
        const amt =
          v.type === 'deposit'
            ? v.depositAmount ?? v.totalAmount
            : v.totalAmount;
        const paymentNote = (v.allocations || [])
          .filter((al) => al.id.startsWith('alloc-round-') && al.note?.trim())
          .map((al) => al.note.trim())
          .join('; ');
        return {
          id:
            v.type === 'payment' ? `alloc-pt-${v.id}` : `alloc-dep-${v.id}`,
          refType: 'deposit',
          refId: v.id,
          refCode: v.code,
          refDate: v.createdAt,
          originalAmount: -amt,
          allocatedAmount: -amt,
          selected: false,
          note:
            v.type === 'payment'
              ? paymentNote
              : v.depositNote?.trim() || '',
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
    setExcessChoicePayload(null);

    if ((mode === 'edit' || mode === 'view') && voucher) {
      setType(voucher.type);
      setCustomerId(voucher.customerId);
      setCreatedAt(voucher.createdAt);
      setCode(voucher.code);
      setStatus(voucher.status);
      setDepositAmount(voucher.depositAmount ?? voucher.totalAmount ?? 0);
      setDepositNote(voucher.depositNote ?? '');
      setHasLoadedDocs(false);
      const allAl = voucher.allocations
        ? voucher.allocations.map((a) => ({ ...a }))
        : [];
      const roundRows = allAl.filter((a) => a.id.startsWith('alloc-round-'));
      const tableRows = allAl
        .filter((a) => !a.id.startsWith('alloc-round-') && a.selected)
        .map((a) =>
          a.refType === 'sales_order' || a.refType === 'shipment'
            ? { ...a, allocatedAmount: a.originalAmount || a.allocatedAmount }
            : a
        );
      setAllocations(tableRows);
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
            amount:
              voucher.type === 'deposit'
                ? voucher.depositAmount ?? voucher.totalAmount ?? 0
                : voucher.totalAmount || 0,
            note: voucher.depositNote || '',
          },
        ]);
      }
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setType('payment');
      setCustomerId('');
      setCreatedAt(today);
      setCode('');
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
      setHasLoadedDocs(false);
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
        docsSelectedTotal += Number(al.originalAmount || al.allocatedAmount) || 0;
      } else {
        depositOffsetTotal += Math.abs(Number(al.allocatedAmount) || 0);
      }
    });

    const roundsTotal = paymentRounds.reduce(
      (sum, r) => sum + (Number(r.amount) || 0),
      0
    );

    const totalCovered =
      type === 'payment'
        ? depositOffsetTotal + roundsTotal
        : depositOffsetTotal;

    const shortfall =
      type === 'payment'
        ? Math.max(0, docsSelectedTotal - totalCovered)
        : 0;

    const excessBase =
      type === 'expense_payment' ? roundsTotal : docsSelectedTotal;

    const excessDeposit =
      type === 'deposit'
        ? 0
        : depositOffsetTotal > excessBase
        ? depositOffsetTotal - excessBase
        : 0;

    const actualCash =
      type === 'deposit'
        ? roundsTotal
        : type === 'payment'
        ? shortfall
        : Math.max(0, roundsTotal - depositOffsetTotal);

    return {
      docsSelectedTotal,
      selectedDocsCount,
      depositOffsetTotal,
      roundsTotal,
      shortfall,
      excessDeposit,
      actualCash,
    };
  }, [allocations, paymentRounds, type]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: PaymentType) => {
    if (isTypeLocked || nextType === type) return;
    setType(nextType);
    if (formBody.current) formBody.current.scrollTop = 0;
    setCode('');
    setErrorMsg('');

    const nextPartnerId = customerId;
    setCustomerId(nextPartnerId);
    setDepositAmount(0);
    setDepositNote('');
    setPaymentRounds([
      {
        id: 'alloc-round-1',
        label: 'Đợt 1',
        date: createdAt || new Date().toISOString().slice(0, 10),
        amount: 0,
        note: '',
      },
    ]);
    setAllocations(
      hasLoadedDocs ? buildAllocationsForPartner(nextPartnerId, nextType) : []
    );
  };

  const handlePartnerChange = (nextPartnerId: string) => {
    setCustomerId(nextPartnerId);
    if (mode === 'create') {
      setAllocations(
        hasLoadedDocs && nextPartnerId
          ? buildAllocationsForPartner(nextPartnerId, type)
          : []
      );
    }
  };

  const handleLoadDocs = () => {
    if (!customerId) {
      setErrorMsg('Vui lòng chọn Khách hàng trước khi lấy danh sách chứng từ.');
      return;
    }
    setErrorMsg('');
    setHasLoadedDocs(true);
    const fresh = buildAllocationsForPartner(customerId, type);
    setAllocations((prev) => {
      const selectedByRef = new Map(
        prev
          .filter((al) => al.selected)
          .map((al) => [`${al.refType}:${al.refId}`, al])
      );
      if (selectedByRef.size === 0) return fresh;
      const merged = fresh.map((item) => {
        const existing = selectedByRef.get(`${item.refType}:${item.refId}`);
        if (existing) {
          selectedByRef.delete(`${item.refType}:${item.refId}`);
          return existing;
        }
        return item;
      });
      return [...Array.from(selectedByRef.values()), ...merged];
    });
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

    const matchedCustomer = CUSTOMERS.find((c) => c.id === customerId);
    const partnerName = matchedCustomer?.name ?? 'Khách hàng';
    const resolvedCode =
      mode === 'edit' && voucher
        ? voucher.code
        : generatePaymentCode(type, createdAt, allVouchers.length);

    if (type === 'deposit') {
      if (paymentSummary.roundsTotal <= 0) {
        setErrorMsg('Vui lòng nhập Số tiền đặt cọc lớn hơn 0.');
        return;
      }

      const roundAllocations: PaymentAllocationItem[] = paymentRounds.map(
        (r, idx) => ({
          id: r.id.startsWith('alloc-round-') ? r.id : `alloc-round-${idx + 1}`,
          refType: 'sales_order',
          refId: 'deposit-round',
          refCode: r.label.trim() || `Đợt ${idx + 1}`,
          refDate: r.date || createdAt,
          originalAmount: 0,
          allocatedAmount: Number(r.amount) || 0,
          selected: true,
          note: r.note || '',
        })
      );

      const payload: PaymentVoucher = {
        id: mode === 'edit' && voucher ? voucher.id : `pv-${Date.now()}`,
        code: resolvedCode,
        type: 'deposit',
        partnerType: 'customer',
        customerId,
        customerName: partnerName,
        createdAt,
        status,
        depositAmount: paymentSummary.roundsTotal,
        depositNote: paymentRounds
          .map((r) => r.note.trim())
          .filter(Boolean)
          .join('; '),
        isDepositUsed:
          mode === 'edit' && voucher ? voucher.isDepositUsed : false,
        allocations: roundAllocations,
        totalAmount: paymentSummary.roundsTotal,
      };
      onSave(payload, mode === 'create', 0);
      return;
    }

    if (type === 'expense_payment') {
      if (paymentSummary.roundsTotal <= 0) {
        setErrorMsg('Vui lòng nhập Số tiền chi lớn hơn 0.');
        return;
      }

      const roundAllocations: PaymentAllocationItem[] = paymentRounds.map(
        (r, idx) => ({
          id: r.id.startsWith('alloc-round-') ? r.id : `alloc-round-${idx + 1}`,
          refType: 'sales_order',
          refId: 'expense-round',
          refCode: r.label.trim() || `Đợt ${idx + 1}`,
          refDate: r.date || createdAt,
          originalAmount: 0,
          allocatedAmount: Number(r.amount) || 0,
          selected: true,
          note: r.note || '',
        })
      );

      const payload: PaymentVoucher = {
        id: mode === 'edit' && voucher ? voucher.id : `pv-${Date.now()}`,
        code: resolvedCode,
        type: 'expense_payment',
        partnerType: 'customer',
        customerId,
        customerName: partnerName,
        createdAt,
        status,
        depositAmount: paymentSummary.roundsTotal,
        depositNote: paymentRounds
          .map((r) => r.note.trim())
          .filter(Boolean)
          .join('; '),
        allocations: [
          ...allocations.filter((a) => a.selected),
          ...roundAllocations,
        ],
        totalAmount: paymentSummary.roundsTotal,
      };
      if (paymentSummary.excessDeposit > 0) {
        setExcessChoicePayload({
          payload,
          isNew: mode === 'create',
          excessAmount: paymentSummary.excessDeposit,
        });
        return;
      }
      onSave(payload, mode === 'create', 0);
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

    if (paymentSummary.selectedDocsCount > 0 && paymentSummary.shortfall > 0) {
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
        refCode: r.label.trim() || `Đợt ${idx + 1}`,
        refDate: r.date || createdAt,
        originalAmount: 0,
        allocatedAmount: Number(r.amount) || 0,
        selected: true,
        note: r.note || '',
      })
    );

    const payload: PaymentVoucher = {
      id: mode === 'edit' && voucher ? voucher.id : `pv-${Date.now()}`,
      code: resolvedCode,
      type,
      partnerType: 'customer',
      customerId,
      customerName: partnerName,
      createdAt,
      status: paymentSummary.selectedDocsCount === 0 ? 'open' : 'done',
      isDepositUsed:
        paymentSummary.selectedDocsCount === 0
          ? mode === 'edit' && voucher
            ? Boolean(voucher.isDepositUsed)
            : false
          : undefined,
      allocations: [...selectedRows, ...roundAllocations],
      totalAmount:
        paymentSummary.selectedDocsCount > 0
          ? paymentSummary.docsSelectedTotal
          : paymentSummary.roundsTotal,
    };

    if (paymentSummary.excessDeposit > 0) {
      setExcessChoicePayload({
        payload,
        isNew: mode === 'create',
        excessAmount: paymentSummary.excessDeposit,
      });
      return;
    }

    onSave(payload, mode === 'create', 0);
  };

  const isEffectivelyDone =
    type === 'deposit'
      ? Boolean(voucher?.isDepositUsed)
      : type === 'expense_payment'
      ? status === 'done'
      : status === 'done' &&
        (Boolean(voucher?.isDepositUsed) || paymentSummary.selectedDocsCount > 0);

  const badge =
    type === 'deposit'
      ? isEffectivelyDone
        ? {
            label: 'Đã sử dụng',
            className: 'border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]',
          }
        : {
            label: 'Chưa sử dụng',
            className: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
          }
      : isEffectivelyDone
      ? {
          label: 'Đã thanh toán',
          className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
        }
      : {
          label: 'Chờ thanh toán',
          className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
        };
  const isExpense = type === 'expense_payment';
  const isDeposit = type === 'deposit';
  const isSaveDisabled =
    (type === 'payment' &&
      (paymentSummary.selectedDocsCount > 0
        ? paymentSummary.shortfall > 0
        : paymentSummary.roundsTotal === 0 &&
          paymentSummary.depositOffsetTotal === 0)) ||
    ((type === 'expense_payment' || type === 'deposit') &&
      paymentSummary.roundsTotal === 0);

  const summaryCards = (
    <>
      <div className="flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl border-[#E2E8F0] bg-white px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide text-[#64748B] sm:text-[12px]">
          Tổng tiền hàng
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold text-[#0F172A] sm:text-[18px]">
          {formatCurrency(paymentSummary.docsSelectedTotal)}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl border-[#BFDBFE] bg-[#EFF6FF]/70 px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide text-[#1D4ED8] sm:text-[12px]">
          Tổng tiền phiếu đã chọn
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold text-[#2563EB] sm:text-[18px]">
          {formatCurrency(paymentSummary.depositOffsetTotal)}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl border-[#FDE68A] bg-[#FFFBEB] px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide text-[#92400E] sm:text-[12px]">
          Tổng tiền
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold text-[#B45309] sm:text-[18px]">
          {formatCurrency(paymentSummary.roundsTotal)}
        </div>
      </div>

      <div
        className={`flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3 ${
          isExpense
            ? 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]'
            : isDeposit
            ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
            : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
        }`}
      >
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide sm:text-[12px]">
          {isExpense
            ? 'Tổng tiền chi'
            : isDeposit
            ? 'Tổng tiền đặt cọc'
            : 'Tổng tiền cần thanh toán'}
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold sm:text-[18px]">
          {formatCurrency(paymentSummary.actualCash)}
        </div>
      </div>
    </>
  );

  const renderRoundName = (round: PaymentRound, index: number) => (
    <input
      type="text"
      aria-label={`Tên đợt thanh toán ${index + 1}`}
      readOnly={isReadOnly}
      value={round.label}
      placeholder={`Đợt ${index + 1}`}
      onChange={(event) => updateRoundField(round.id, 'label', event.target.value)}
      className="h-7 w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 text-[12.5px] text-[#0F172A] hover:border-[#E2E8F0] focus:border-[#3274B8] focus:outline-none read-only:hover:border-transparent"
    />
  );

  const addRoundButton = !isReadOnly && (
    <button
      type="button"
      onClick={handleAddRound}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] px-3 text-[12.5px] font-semibold text-[#3274B8] transition-all hover:bg-[#3274B8] hover:text-white"
    >
      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      Thêm dòng
    </button>
  );

  const allocationGroups = [
    {
      key: 'receipts',
      title: 'Phiếu thanh toán',
      rows: allocations.filter(
        (row) => row.refType === 'deposit' && row.id.startsWith('alloc-pt-')
      ),
      noRows: 'Không có phiếu thanh toán khả dụng.',
    },
    {
      key: 'deposits',
      title: 'Phiếu đặt cọc',
      rows: allocations.filter(
        (row) => row.refType === 'deposit' && !row.id.startsWith('alloc-pt-')
      ),
      noRows: 'Không có phiếu đặt cọc khả dụng.',
    },
    ...(!isExpense
      ? [
          {
            key: 'sales',
            title: 'Phiếu bán hàng',
            rows: allocations.filter((row) => row.refType !== 'deposit'),
            noRows: 'Không có phiếu bán hàng cần thanh toán.',
          },
        ]
      : []),
  ];

  return (
    <div
      className="fixed inset-x-0 top-0 z-40 flex h-dvh items-center justify-center overscroll-contain bg-[#0F172A]/40 p-2 backdrop-blur-[2px] transition-opacity sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex h-full max-h-full w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl sm:h-[92dvh]"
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
            {mode !== 'create' && (
              <span
                className={`hidden shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex ${badge.className}`}
              >
                {badge.label}
              </span>
            )}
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
          className="flex min-h-0 flex-1 flex-col bg-white"
        >
          {/* PHẦN HEADER FORM */}
          <section className="relative z-10 shrink-0 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:px-6 sm:py-4">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-12 md:gap-3.5">
            <div className="relative z-10 min-w-0 md:col-span-2">
              <div className="mb-1.5 text-[12px] font-medium text-[#334155]">Loại phiếu</div>
              {isTypeLocked ? (
                <div className="flex min-h-9 items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px]">
                  {voucherTypeOptions.find((option) => option.value === type)?.label}
                </div>
              ) : (
                <SearchableSelect
                  ariaLabel="Loại phiếu"
                  placeholder="Chọn loại phiếu"
                  searchPlaceholder="Tìm loại phiếu"
                  clearable={false}
                  value={type}
                  options={voucherTypeOptions}
                  onChange={(value) => {
                    const selected = voucherTypes.find((option) => option.id === value);
                    if (selected) handleTypeChange(selected.id);
                  }}
                />
              )}
            </div>
            <div className="min-w-0 md:col-span-3">
              <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                Mã phiếu
              </label>
              <input
                type="text"
                readOnly
                value={code}
                placeholder="Tự sinh sau khi tạo"
                className="erp-code h-9 w-full cursor-default rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] font-medium uppercase text-[#64748B] shadow-2xs placeholder:font-sans placeholder:normal-case placeholder:text-[#94A3B8] focus:outline-none"
              />
            </div>

            <div className="min-w-0 max-md:col-span-2 md:col-span-4">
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

            <div className="max-md:col-span-2 md:col-span-3">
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
          </div>
        </section>

          <div className="grid min-w-0 shrink-0 grid-cols-2 gap-x-1 gap-y-1.5 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-center sm:gap-3 sm:px-6 sm:py-3 lg:grid-cols-4">
            {summaryCards}
          </div>
          <div ref={formBody} className="min-h-0 flex-1 overflow-auto overscroll-contain">
            <section className="space-y-4 px-4 py-3.5 sm:px-6 sm:py-4">
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="min-w-0 truncate text-[11.5px] font-bold uppercase tracking-wide text-[#0F172A] sm:text-[12px] sm:tracking-wider">
                    {isExpense
                      ? 'Chứng từ chi tiền'
                      : isDeposit
                      ? 'Chứng từ đặt cọc'
                      : 'Chứng từ thanh toán'}
                  </h3>
                  {!isReadOnly && (
                    <button
                      type="button"
                      disabled={!customerId}
                      onClick={handleLoadDocs}
                      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] px-2.5 text-[11.5px] font-semibold text-[#3274B8] transition-all hover:bg-[#3274B8] hover:text-white disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8] sm:px-3 sm:text-[12px]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {hasLoadedDocs ? 'Tải lại danh sách' : 'Lấy danh sách chứng từ'}
                    </button>
                  )}
                </div>

                <div className="space-y-2 md:hidden">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#0F172A]">
                    {isExpense
                      ? 'Phiếu chi'
                      : isDeposit
                      ? 'Phiếu đặt cọc'
                      : 'Phiếu thanh toán'}
                  </h4>
                  {paymentRounds.map((r, idx) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-[#E2E8F0] bg-white p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              {renderRoundName(r, idx)}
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
                          <div className="mt-2">
                            <label className="mb-0.5 block text-[10.5px] font-medium text-[#64748B]">
                              Tiền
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
                      ))}
                  {addRoundButton}
                </div>
              </div>

              {allocationGroups.map(({ key, title, rows, noRows }) => {
                const isDepositTable = key === 'deposits' || key === 'receipts';
                const headingId = `payment-allocation-${key}`;
                const emptyMessage = customerId
                  ? noRows
                  : 'Chọn khách hàng để xem chứng từ.';

                return (
                  <section key={key} aria-labelledby={headingId} className="md:hidden">
                    <div className="mb-2.5 flex items-center gap-2">
                      <h4 id={headingId} className="text-[11px] font-semibold uppercase tracking-wide text-[#0F172A]">
                        {title}
                      </h4>
                      <span className="whitespace-nowrap rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                        {rows.length} phiếu
                      </span>
                    </div>

                    {/* Mobile Allocation Card List */}
                    <div className="space-y-2.5 md:hidden">
                      {rows.length === 0 ? (
                        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 px-4 py-2 text-center text-[13px] text-[#64748B]">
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
                                    Tiền
                                  </div>
                                  <div
                                    className={`erp-numeric mt-1 text-[13px] font-semibold ${
                                      isDepositTable
                                        ? 'text-[#2563EB]'
                                        : 'text-[#94A3B8]'
                                    }`}
                                  >
                                    {isDepositTable
                                      ? formatCurrency(Math.abs(al.originalAmount))
                                      : '-'}
                                  </div>
                                </div>
                                <div>
                                  <div className="mb-0.5 text-[10.5px] font-medium text-[#64748B]">
                                    Thanh toán
                                  </div>
                                  {isDepositTable ? (
                                    <div className="erp-numeric mt-1 text-[13px] font-medium text-[#94A3B8]">
                                      -
                                    </div>
                                  ) : (
                                    <div className="erp-numeric mt-1 text-[13px] font-semibold text-[#0F172A]">
                                      {formatCurrency(al.originalAmount)}
                                    </div>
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
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>


                  </section>
                );
              })}
              <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] md:block">
                <table aria-label="Chứng từ thanh toán" className="w-full min-w-[900px] border-collapse text-left">
                  <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th scope="col" className="w-12 px-3 py-2.5 text-center">STT</th>
                      <th scope="col" className="w-48 px-3 py-2.5">Mã chứng từ / Đợt</th>
                      <th scope="col" className="w-36 px-3 py-2.5">Ngày</th>
                      <th scope="col" className="w-32 px-3 py-2.5 text-right">Tiền</th>
                      <th scope="col" className="w-44 px-3 py-2.5 text-right">Thanh toán</th>
                      <th scope="col" className="w-16 px-2 py-2.5 text-center">Chọn</th>
                      <th scope="col" className="min-w-[140px] px-3 py-2.5">Ghi chú</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                    <tr>
                      <th colSpan={7} scope="rowgroup" className="bg-[#F1F5F9] px-3 py-2 text-xs text-[#334155]">
                        {isExpense
                          ? 'Phiếu chi'
                          : isDeposit
                          ? 'Phiếu đặt cọc'
                          : 'Phiếu thanh toán'}
                      </th>
                    </tr>
                    {paymentRounds.map((r, idx) => (
                          <tr
                            key={r.id}
                            className="bg-white transition-colors hover:bg-[#F8FAFC]"
                          >
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-center text-[12.5px] text-[#64748B]">
                              {idx + 1}
                            </td>
                            <td className="whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5">
                              <div className="flex items-center justify-between gap-2">
                                {renderRoundName(r, idx)}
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
                            <td className="border-r border-[#F1F5F9] px-3 text-right text-[#94A3B8]">
                              -
                            </td>
                            <td className="border-r border-[#F1F5F9] text-center text-[#94A3B8]">—</td>
                            <td className="p-1">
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
                          </tr>
                        ))}
                    {!isReadOnly && (
                      <tr>
                        <td colSpan={7} className="px-3 py-2">
                          {addRoundButton}
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {allocationGroups.map(({ key, title, rows, noRows }) => {
                    const isDepositTable = key === 'deposits' || key === 'receipts';
                    const emptyMessage = customerId ? noRows : 'Chọn khách hàng để xem chứng từ.';
                    return (
                      <tbody key={key} className="divide-y divide-[#F1F5F9] text-[13px]">
                        <tr><th colSpan={7} scope="rowgroup" className="bg-[#F1F5F9] px-3 py-2 text-xs text-[#334155]">{title} <span className="font-normal text-[#64748B]">({rows.length})</span></th></tr>
                        {rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="bg-[#F8FAFC]/50 px-3 py-2 text-center text-[#64748B]"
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
                                      : 'text-[#94A3B8]'
                                  }`}
                                >
                                  {isDepositTable
                                    ? formatCurrency(Math.abs(al.originalAmount))
                                    : '-'}
                                </td>
                                <td className="border-r border-[#F1F5F9] p-1">
                                  {isDepositTable ? (
                                    <div className="erp-numeric px-2 py-1 text-right text-[13px] font-medium text-[#94A3B8]">
                                      -
                                    </div>
                                  ) : (
                                    <div className="erp-numeric px-2 py-1 text-right text-[13px] font-semibold text-[#0F172A]">
                                      {formatCurrency(al.originalAmount)}
                                    </div>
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
                                <td className="p-1">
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
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    );
                  })}
                </table>
              </div>
            </section>
          </div>
        </div>

        {/* FOOTER SUMMARY CARDS & ACTIONS */}
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:gap-3 sm:px-6 sm:py-4 lg:flex-row lg:items-center">
            <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-2.5 lg:ml-auto">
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
                    {type === 'payment' && paymentSummary.selectedDocsCount > 0
                      ? 'Thanh toán'
                      : mode === 'create'
                      ? 'Lưu phiếu'
                      : 'Cập nhật'}
                  </button>
                </>
              )}
            </div>
        </div>
      </form>

      {excessChoicePayload && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            e.stopPropagation();
            setExcessChoicePayload(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <h3 className="text-[15px] font-semibold text-[#0F172A]">
                Xử lý tiền đặt cọc còn dư
              </h3>
              <button
                type="button"
                onClick={() => setExcessChoicePayload(null)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 px-5 py-4">
              <p className="text-[13px] leading-relaxed text-[#475569]">
                Tiền đặt cọc / phiếu đã chọn còn dư{' '}
                <span className="erp-numeric font-bold text-[#B45309]">
                  {formatCurrency(excessChoicePayload.excessAmount)}
                </span>
                . Vui lòng chọn hình thức xử lý phần tiền dư này:
              </p>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const pending = excessChoicePayload;
                    setExcessChoicePayload(null);
                    onSave(
                      pending.payload,
                      pending.isNew,
                      pending.excessAmount,
                      'split_deposit'
                    );
                  }}
                  className="flex w-full cursor-pointer flex-col items-start rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 px-4 py-3 text-left transition-colors hover:border-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  <span className="text-[13.5px] font-semibold text-[#1D4ED8]">
                    Tạo phiếu đặt cọc mới
                  </span>
                  <span className="mt-0.5 text-[12px] text-[#475569]">
                    Tách {formatCurrency(excessChoicePayload.excessAmount)} thành
                    phiếu đặt cọc mới (Chưa sử dụng) cho khách hàng.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const pending = excessChoicePayload;
                    setExcessChoicePayload(null);
                    onSave(
                      pending.payload,
                      pending.isNew,
                      pending.excessAmount,
                      'refund'
                    );
                  }}
                  className="flex w-full cursor-pointer flex-col items-start rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/70 px-4 py-3 text-left transition-colors hover:border-[#D97706] hover:bg-[#FFFBEB]"
                >
                  <span className="text-[13.5px] font-semibold text-[#B45309]">
                    Hoàn tiền thừa
                  </span>
                  <span className="mt-0.5 text-[12px] text-[#475569]">
                    Lập phiếu chi hoàn lại{' '}
                    {formatCurrency(excessChoicePayload.excessAmount)} tiền thừa
                    cho khách hàng.
                  </span>
                </button>
              </div>
            </div>

            <div className="flex justify-end border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 py-3">
              <button
                type="button"
                onClick={() => setExcessChoicePayload(null)}
                className="h-9 cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-4 text-[13px] font-medium text-[#334155] hover:bg-[#F1F5F9]"
              >
                Quay lại
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
