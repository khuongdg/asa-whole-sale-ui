import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { CUSTOMERS, SUPPLIERS } from '../data/mockData';

const ALL_PARTNERS = [
  ...CUSTOMERS.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    partnerType: 'customer' as const,
  })),
  ...SUPPLIERS.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    partnerType: 'supplier' as const,
  })),
];
import {
  PaymentAllocationItem,
  PaymentType,
  PaymentVoucher,
  PaymentVoucherStatus,
  SalesOrder,
  Shipment,
} from '../types';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  generatePaymentCode,
  getShipmentSummary,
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
  shipments: Shipment[];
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
    className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
  },
  done: {
    label: 'Done',
    className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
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
  shipments,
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
      const paidByShipmentId: Record<string, number> = {};
      allVouchers
        .filter((v) => v.type === 'expense_payment' && v.id !== voucher?.id)
        .forEach((v) => {
          v.allocations?.forEach((al) => {
            if (
              al.refType === 'shipment' &&
              al.selected &&
              !al.id.startsWith('alloc-round-')
            ) {
              paidByShipmentId[al.refId] =
                (paidByShipmentId[al.refId] || 0) +
                (Number(al.originalAmount || al.allocatedAmount) || 0);
            }
          });
        });

      const unpaidShipments: PaymentAllocationItem[] = shipments
        .filter((s) => s.status === 'active' && s.supplierId === partnerId)
        .map((s) => {
          const total = getShipmentSummary(s).totalPayment;
          const alreadyPaid = paidByShipmentId[s.id] || 0;
          const remaining = Math.max(0, total - alreadyPaid);
          return { shipment: s, remaining };
        })
        .filter((entry) => entry.remaining > 0)
        .map(({ shipment: s, remaining }) => ({
          id: `alloc-shp-${s.id}`,
          refType: 'shipment',
          refId: s.id,
          refCode: s.voucherCode || s.code,
          refDate: s.createdAt,
          originalAmount: remaining,
          allocatedAmount: 0,
          selected: false,
          note: s.supplierName || '',
        }));

      return [...unusedDeposits, ...unpaidShipments];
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
            label: r.refCode || 'Ghi chú',
            date: r.refDate || voucher.createdAt,
            amount: Number(r.allocatedAmount) || 0,
            note: r.note || '',
          }))
        );
      } else {
        setPaymentRounds([
          {
            id: 'alloc-round-1',
            label: '',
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
          label: '',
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
    let depositsOnlyTotal = 0;

    allocations.forEach((al) => {
      if (!al.selected) return;
      if (al.refType === 'sales_order' || al.refType === 'shipment') {
        selectedDocsCount += 1;
        docsSelectedTotal += Number(al.originalAmount || al.allocatedAmount) || 0;
      } else {
        const amt = Math.abs(Number(al.allocatedAmount) || 0);
        depositOffsetTotal += amt;
        if (!al.id.startsWith('alloc-pt-')) {
          depositsOnlyTotal += amt;
        }
      }
    });

    const roundsTotal = paymentRounds.reduce(
      (sum, r) => sum + (Number(r.amount) || 0),
      0
    );

    const totalCovered =
      type === 'payment' || type === 'expense_payment'
        ? depositOffsetTotal + roundsTotal
        : depositOffsetTotal;

    const shortfall =
      type === 'payment' || type === 'expense_payment'
        ? Math.max(0, docsSelectedTotal - totalCovered)
        : 0;

    const excessDeposit =
      type === 'deposit' || selectedDocsCount === 0
        ? 0
        : Math.max(0, totalCovered - docsSelectedTotal);

    const actualCash =
      type === 'deposit'
        ? roundsTotal
        : type === 'payment' || selectedDocsCount > 0
          ? docsSelectedTotal - totalCovered
          : roundsTotal - depositOffsetTotal;

    const creditColTotal =
      roundsTotal +
      (type === 'expense_payment'
        ? depositOffsetTotal - depositsOnlyTotal
        : depositOffsetTotal);

    const payableColTotal =
      docsSelectedTotal + (type === 'expense_payment' ? depositsOnlyTotal : 0);

    return {
      docsSelectedTotal,
      selectedDocsCount,
      depositOffsetTotal,
      roundsTotal,
      creditColTotal,
      payableColTotal,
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
        label: '',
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

  const handleAddRound = () => {
    const nextIdx = paymentRounds.length + 1;
    setPaymentRounds((prev) => [
      ...prev,
      {
        id: `alloc-round-${Date.now()}`,
        label: '',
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

    const matchedPartner = ALL_PARTNERS.find((p) => p.id === customerId);
    const partnerName = matchedPartner?.name ?? 'Khách hàng';
    const resolvedPartnerType = matchedPartner?.partnerType ?? 'customer';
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
          refCode: r.label.trim() || 'Ghi chú',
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
        partnerType: resolvedPartnerType,
        customerId,
        customerName: partnerName,
        createdAt,
        status,
        depositAmount: paymentSummary.roundsTotal,
        depositNote: depositNote.trim(),
        isDepositUsed:
          mode === 'edit' && voucher ? voucher.isDepositUsed : false,
        allocations: roundAllocations,
        totalAmount: paymentSummary.roundsTotal,
      };
      onSave(payload, mode === 'create', 0);
      return;
    }

    if (type === 'expense_payment') {
      const hasRoundAmount = paymentSummary.roundsTotal > 0;
      const selectedRows = allocations.filter((al) => al.selected);
      if (selectedRows.length === 0 && !hasRoundAmount) {
        setErrorMsg(
          'Vui lòng chọn ít nhất 1 phiếu mua hàng / đặt cọc hoặc nhập số tiền chi.'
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
      if (
        paymentSummary.selectedDocsCount === 0 &&
        paymentSummary.depositOffsetTotal > 0 &&
        paymentSummary.roundsTotal !== paymentSummary.depositOffsetTotal
      ) {
        setErrorMsg(
          `Số tiền chi (${formatCurrency(
            paymentSummary.roundsTotal
          )}) phải bằng tổng tiền phiếu đã chọn (${formatCurrency(
            paymentSummary.depositOffsetTotal
          )}).`
        );
        return;
      }

      const roundAllocations: PaymentAllocationItem[] = paymentRounds.map(
        (r, idx) => ({
          id: r.id.startsWith('alloc-round-') ? r.id : `alloc-round-${idx + 1}`,
          refType: 'sales_order',
          refId: 'expense-round',
          refCode: r.label.trim() || 'Ghi chú',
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
        partnerType: resolvedPartnerType,
        customerId,
        customerName: partnerName,
        createdAt,
        status,
        depositAmount: paymentSummary.roundsTotal,
        depositNote: depositNote.trim(),
        allocations: [
          ...allocations.filter((a) => a.selected),
          ...roundAllocations,
        ],
        totalAmount:
          paymentSummary.selectedDocsCount > 0
            ? paymentSummary.docsSelectedTotal
            : paymentSummary.roundsTotal,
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
        refCode: r.label.trim() || 'Ghi chú',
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
      partnerType: resolvedPartnerType,
      customerId,
      customerName: partnerName,
      createdAt,
      status: paymentSummary.selectedDocsCount === 0 ? 'open' : 'done',
      depositNote: depositNote.trim(),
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

    onSave(payload, mode === 'create', paymentSummary.excessDeposit);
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
          className: 'border-[#E2E8F0] dark:border-[#26334D] bg-[#F1F5F9] dark:bg-[#1B263B] text-[#475569] dark:text-[#CBD5E1]',
        }
        : {
          label: 'Chưa sử dụng',
          className: 'border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#1D4ED8] dark:text-[#93C5FD]',
        }
      : isEffectivelyDone
        ? {
          label: 'Đã thanh toán',
          className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
        }
        : {
          label: 'Chờ thanh toán',
          className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
        };
  const isExpense = type === 'expense_payment';
  const isDeposit = type === 'deposit';
  const isExpenseOffsetMismatch =
    type === 'expense_payment' &&
    paymentSummary.selectedDocsCount === 0 &&
    paymentSummary.depositOffsetTotal > 0 &&
    paymentSummary.roundsTotal !== paymentSummary.depositOffsetTotal;

  const isSaveDisabled =
    ((type === 'payment' || type === 'expense_payment') &&
      (paymentSummary.selectedDocsCount > 0
        ? paymentSummary.shortfall > 0
        : (paymentSummary.roundsTotal === 0 &&
            paymentSummary.depositOffsetTotal === 0) ||
          isExpenseOffsetMismatch)) ||
    (type === 'deposit' && paymentSummary.roundsTotal === 0);

  const summaryCards = (
    <>
      <div className="flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide text-[#64748B] dark:text-[#94A3B8] sm:text-[12px]">
          Tổng tiền hàng
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold text-[#0F172A] dark:text-[#F1F5F9] sm:text-[18px]">
          {formatCurrency(paymentSummary.docsSelectedTotal)}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF]/70 dark:bg-[#1E3A8A]/30 px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide text-[#1D4ED8] dark:text-[#93C5FD] sm:text-[12px]">
          Tổng tiền phiếu đã chọn
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold text-[#2563EB] dark:text-[#60A5FA] sm:text-[18px]">
          {formatCurrency(paymentSummary.depositOffsetTotal)}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center rounded-md border border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 px-1 py-0.5 text-[#1D4ED8] dark:text-[#93C5FD] sm:rounded-xl sm:px-4 sm:py-3 sm:shadow-xs">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide sm:text-[12px]">
          Tiền phải thanh toán
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold sm:text-[18px]">
          {formatCurrency(paymentSummary.actualCash)}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-center rounded-md border sm:rounded-xl border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 px-1 py-0.5 sm:shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-medium max-sm:font-semibold max-sm:uppercase max-sm:tracking-wide text-[#92400E] dark:text-[#FCD34D] sm:text-[12px]">
          Tổng tiền
        </div>
        <div className="erp-numeric mt-0.5 break-words text-[13.5px] font-bold text-[#B45309] dark:text-[#FCD34D] sm:text-[18px]">
          {formatCurrency(paymentSummary.roundsTotal)}
        </div>
      </div>
    </>
  );

  const renderRoundName = (round: PaymentRound, index: number) => (
    <input
      type="text"
      aria-label={`Tên đợt thanh toán ${index + 1}`}
      readOnly={isReadOnly}
disabled={isReadOnly}
      value={round.label}
      placeholder="Ghi chú"
      onChange={(event) => updateRoundField(round.id, 'label', event.target.value)}
      className="h-7 w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#3274B8] dark:focus:border-[#60A5FA] focus:outline-none read-only:hover:border-transparent"
    />
  );

  const addRoundButton = !isReadOnly && (
    <button
      type="button"
      onClick={handleAddRound}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 px-3 text-[12.5px] font-semibold text-[#3274B8] dark:text-[#60A5FA] transition-all hover:bg-[#3274B8] hover:text-white"
    >
      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      Thêm dòng
    </button>
  );

  const showAllocationGroups =
    Boolean(customerId && hasLoadedDocs) || allocations.length > 0;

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
    {
      key: isExpense ? 'purchases' : 'sales',
      title: isExpense ? 'Phiếu mua hàng' : 'Phiếu bán hàng',
      rows: allocations.filter((row) => row.refType !== 'deposit'),
      noRows: isExpense
        ? 'Không có phiếu mua hàng cần thanh toán.'
        : 'Không có phiếu bán hàng cần thanh toán.',
    },
  ];

  return (
    <div
      className="fixed inset-x-0 top-0 z-40 flex h-dvh items-center justify-center overscroll-contain bg-[#0F172A]/40 dark:bg-black/65 p-2 backdrop-blur-[2px] transition-opacity sm:p-5"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex h-full max-h-full w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] shadow-2xl sm:h-[92dvh]"
      >
        {/* Modal Header */}
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] sm:text-[16px]">
              {mode === 'create'
                ? voucherTypes.find((tab) => tab.id === type)?.createTitle
                : `Phiếu ${type === 'deposit'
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
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] dark:text-[#94A3B8] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            title="Đóng (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="flex shrink-0 items-center gap-2 border-b border-[#FECACA] dark:border-[#DC2626]/45 bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 px-6 py-2.5 text-[12.5px] font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div
          className="flex min-h-0 flex-1 flex-col bg-white dark:bg-[#131C2E]"
        >
          {/* PHẦN HEADER FORM */}
          <section className="relative z-10 shrink-0 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-3 sm:px-6 sm:py-4">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-12 md:gap-3.5">
              <div className="relative z-10 min-w-0 md:col-span-2">
                <div className="mb-1.5 text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">Loại phiếu</div>
                {isTypeLocked ? (
                  <div className="flex min-h-9 cursor-not-allowed select-none items-center rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-3 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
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
                <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                  Mã phiếu
                </label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={code}
                  placeholder="Tự sinh sau khi tạo"
                  className="erp-code h-9 w-full cursor-not-allowed rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-3 text-[13px] font-medium uppercase text-[#64748B] dark:text-[#94A3B8] shadow-2xs placeholder:font-sans placeholder:normal-case placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:outline-none"
                />
              </div>

              <div className="min-w-0 max-md:col-span-2 md:col-span-4">
                <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                  Khách hàng <span className="text-[#DC2626] dark:text-[#FCA5A5]">*</span>
                </label>
                {isReadOnly ? (
                  <input
                    type="text"
                    readOnly
                    disabled
                    aria-label="Khách hàng"
                    value={voucher?.customerName ?? ''}
                    className="h-9 w-full cursor-not-allowed rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-3 text-[13px] text-[#334155] dark:text-[#E2E8F0]"
                  />
                ) : (
                  <SearchableSelect
                    value={customerId}
                    onChange={handlePartnerChange}
                    options={ALL_PARTNERS.map((partner) => ({
                      value: partner.id,
                      label: `${partner.code} — ${partner.name}`,
                    }))}
                    placeholder="Chọn hoặc tìm khách hàng"
                    ariaLabel="Khách hàng"
                  />
                )}
              </div>

              <div className="max-md:col-span-2 md:col-span-3">
                <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                  Ngày lập
                </label>
                <input
                  type="date"
                  readOnly={isReadOnly}
disabled={isReadOnly}
                  value={createdAt}
                  onChange={(e) => setCreatedAt(e.target.value)}
                  className="erp-numeric h-9 w-full min-w-0 max-w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] shadow-2xs transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A] read-only:text-[#334155] dark:read-only:text-[#CBD5E1]"
                />
              </div>
            </div>
          </section>

          <div ref={formBody} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <section className="flex min-h-0 flex-1 flex-col px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2">
                <h3 className="min-w-0 truncate text-[11.5px] font-bold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9] sm:text-[12px] sm:tracking-wider">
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
                    className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 px-2.5 text-[11.5px] font-semibold text-[#3274B8] dark:text-[#60A5FA] transition-all hover:bg-[#3274B8] hover:text-white disabled:cursor-not-allowed disabled:border-[#E2E8F0] dark:disabled:border-[#26334D] disabled:bg-[#F8FAFC] dark:disabled:bg-[#0F172A] disabled:text-[#94A3B8] dark:disabled:text-[#64748B] sm:px-3 sm:text-[12px]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {hasLoadedDocs ? 'Tải lại danh sách' : 'Lấy danh sách chứng từ'}
                  </button>
                )}
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain md:hidden">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9]">
                      {isExpense
                        ? 'Phiếu chi'
                        : isDeposit
                          ? 'Phiếu đặt cọc'
                          : 'Phiếu thanh toán'}
                    </h4>
                    {paymentSummary.roundsTotal > 0 && (
                      <span className="erp-numeric text-[12px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatCurrency(paymentSummary.roundsTotal)}
                      </span>
                    )}
                  </div>
                  {paymentRounds.map((r, idx) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {renderRoundName(r, idx)}
                          <input
                            type="date"
                            readOnly={isReadOnly}
disabled={isReadOnly}
                            value={r.date}
                            onChange={(e) =>
                              updateRoundField(r.id, 'date', e.target.value)
                            }
                            className="erp-numeric h-7 rounded border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-[12px] text-[#0F172A] dark:text-[#F1F5F9] read-only:border-transparent read-only:bg-transparent"
                          />
                        </div>
                        {!isReadOnly && paymentRounds.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRound(r.id)}
                            className="rounded p-1 text-[#94A3B8] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/50 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                            title="Xóa đợt"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="mt-2">
                        <label className="mb-0.5 block text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                          Số Tiền
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          readOnly={isReadOnly}
disabled={isReadOnly}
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
                          className="erp-numeric h-8 w-full rounded-lg border border-[#CBD5E1] dark:border-[#334466] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none read-only:border-transparent read-only:bg-transparent"
                        />
                      </div>
                    </div>
                  ))}
                  {addRoundButton}
                </div>

              {showAllocationGroups &&
                allocationGroups.map(({ key, title, rows, noRows }) => {
                const isDepositTable = key === 'deposits' || key === 'receipts';
                const showInPayableColumn =
                  !isDepositTable || (key === 'deposits' && isExpense);
                const headingId = `payment-allocation-${key}`;
                const emptyMessage = customerId
                  ? noRows
                  : 'Chọn khách hàng để xem chứng từ.';
                const groupSelectedTotal = rows
                  .filter((al) => al.selected)
                  .reduce(
                    (sum, al) =>
                      sum +
                      (isDepositTable
                        ? Math.abs(Number(al.originalAmount) || 0)
                        : Number(al.originalAmount) || 0),
                    0
                  );

                return (
                  <section key={key} aria-labelledby={headingId} className="md:hidden">
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h4 id={headingId} className="text-[11px] font-semibold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9]">
                          {title}
                        </h4>
                        <span className="whitespace-nowrap rounded-full border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-2.5 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                          {rows.length} phiếu
                        </span>
                      </div>
                      {groupSelectedTotal > 0 && (
                        <span
                          className={`erp-numeric text-[12px] font-bold ${
                            isDepositTable ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-[#0F172A] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {formatCurrency(groupSelectedTotal)}
                        </span>
                      )}
                    </div>

                    {/* Mobile Allocation Card List */}
                    <div className="space-y-2.5 md:hidden">
                      {rows.length === 0 ? (
                        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/50 dark:bg-[#1B263B]/50 px-4 py-2 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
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
                              onClick={(e) => {
                                if (isReadOnly) return;
                                if ((e.target as HTMLElement).closest('input, button, select, textarea, a, label')) return;
                                toggleAllocation(al.id);
                              }}
                              className={`rounded-xl border p-3 transition-colors ${!isReadOnly ? 'cursor-pointer' : ''} ${!al.selected
                                  ? 'border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/60 dark:bg-[#1B263B]/60 opacity-65'
                                  : isDepositTable
                                    ? 'border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF]/45 dark:bg-[#1E3A8A]/25'
                                    : 'border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E]'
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
                                    className={`h-4 w-4 rounded ${isDepositTable
                                        ? 'accent-[#2563EB]'
                                        : 'accent-[#059669]'
                                      }`}
                                  />
                                  <span
                                    className={`erp-code text-[13px] font-semibold ${isDepositTable
                                        ? 'text-[#1C3D7E] dark:text-[#93C5FD]'
                                        : 'text-[#059669] dark:text-[#34D399]'
                                      }`}
                                  >
                                    {al.refCode}
                                  </span>
                                </div>
                                <span className="erp-numeric text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                                  {formatDate(al.refDate)}
                                </span>
                              </div>

                              <div className="mt-2.5 grid grid-cols-2 gap-2">
                                <div>
                                  <div className="text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                    Số Tiền
                                  </div>
                                  <div
                                    className={`erp-numeric mt-1 text-[13px] font-semibold ${!showInPayableColumn
                                        ? 'text-[#2563EB] dark:text-[#60A5FA]'
                                        : 'text-[#94A3B8]'
                                      }`}
                                  >
                                    {!showInPayableColumn
                                      ? formatCurrency(Math.abs(al.originalAmount))
                                      : '-'}
                                  </div>
                                </div>
                                <div>
                                  <div className="mb-0.5 text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                    Số Tiền Thanh Toán
                                  </div>
                                  {!showInPayableColumn ? (
                                    <div className="erp-numeric mt-1 text-[13px] font-medium text-[#94A3B8]">
                                      -
                                    </div>
                                  ) : (
                                    <div className="erp-numeric mt-1 text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                      {formatCurrency(Math.abs(al.originalAmount))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>


                  </section>
                );
              })}
              {showAllocationGroups && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-3 py-2.5 md:hidden">
                  <span className="text-[12px] font-bold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9]">
                    Tổng cộng
                  </span>
                  <div className="flex items-center gap-4 text-right">
                    <div>
                      <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">Số Tiền</div>
                      <div className="erp-numeric text-[13px] font-bold text-[#2563EB] dark:text-[#60A5FA]">
                        {formatCurrency(paymentSummary.creditColTotal)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium text-[#64748B] dark:text-[#94A3B8]">Số Tiền Thanh Toán</div>
                      <div className="erp-numeric text-[13px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatCurrency(paymentSummary.payableColTotal)}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              </div>
              <div className="hidden min-h-0 flex-1 overflow-auto overscroll-contain rounded-xl border border-[#E2E8F0] dark:border-[#26334D] md:block">
                <table aria-label="Chứng từ thanh toán" className="w-full min-w-[720px] border-collapse text-left">
                  <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    <tr>
                      <th scope="col" className="w-12 px-3 py-2.5 text-center">STT</th>
                      <th scope="col" className="w-48 px-3 py-2.5">Mã chứng từ / Đợt</th>
                      <th scope="col" className="w-36 px-3 py-2.5">Ngày</th>
                      <th scope="col" className="w-32 px-3 py-2.5 text-right">Số Tiền</th>
                      <th scope="col" className="w-48 whitespace-nowrap px-3 py-2.5 text-right">Số Tiền Thanh Toán</th>
                      <th scope="col" className="w-16 px-2 py-2.5 text-center">Chọn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
                    <tr className="bg-[#F1F5F9] dark:bg-[#1B263B]">
                      <th colSpan={3} scope="rowgroup" className="px-3 py-2 text-left text-xs text-[#334155] dark:text-[#E2E8F0]">
                        {isExpense
                          ? 'Phiếu chi'
                          : isDeposit
                            ? 'Phiếu đặt cọc'
                            : 'Phiếu thanh toán'}
                      </th>
                      <th className="erp-numeric px-3 py-2 text-right text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {paymentSummary.roundsTotal > 0 ? formatCurrency(paymentSummary.roundsTotal) : ''}
                      </th>
                      <th colSpan={2} />
                    </tr>
                    {paymentRounds.map((r, idx) => (
                      <tr
                        key={r.id}
                        className="bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                      >
                        <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-center text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                          {idx + 1}
                        </td>
                        <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5">
                          {renderRoundName(r, idx)}
                        </td>
                        <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                          <input
                            type="date"
                            readOnly={isReadOnly}
disabled={isReadOnly}
                            value={r.date}
                            onChange={(e) =>
                              updateRoundField(r.id, 'date', e.target.value)
                            }
                            className="erp-numeric h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none read-only:hover:border-transparent"
                          />
                        </td>
                        <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                          <input
                            type="text"
                            inputMode="numeric"
                            readOnly={isReadOnly}
disabled={isReadOnly}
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
                            className="erp-numeric h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-right text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent"
                          />
                        </td>
                        <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 text-right text-[#94A3B8]">
                          -
                        </td>
                        <td className="px-2 py-1.5 text-center text-[#94A3B8]">
                          {!isReadOnly && paymentRounds.length > 1 ? (
                            <button
                              type="button"
                              onClick={() => handleRemoveRound(r.id)}
                              className="mx-auto inline-flex cursor-pointer items-center justify-center rounded p-1 text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/50 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                              title="Xóa dòng"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                    {!isReadOnly && (
                      <tr>
                        <td colSpan={6} className="px-3 py-2">
                          {addRoundButton}
                        </td>
                      </tr>
                    )}
                  </tbody>
                  {showAllocationGroups &&
                allocationGroups.map(({ key, title, rows, noRows }) => {
                    const isDepositTable = key === 'deposits' || key === 'receipts';
                    const showInPayableColumn =
                      !isDepositTable || (key === 'deposits' && isExpense);
                    const emptyMessage = customerId ? noRows : 'Chọn khách hàng để xem chứng từ.';
                    const groupSelectedTotal = rows
                      .filter((al) => al.selected)
                      .reduce(
                        (sum, al) =>
                          sum +
                          (isDepositTable
                            ? Math.abs(Number(al.originalAmount) || 0)
                            : Number(al.originalAmount) || 0),
                        0
                      );
                    return (
                      <tbody key={key} className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
                        <tr className="bg-[#F1F5F9] dark:bg-[#1B263B]">
                          <th colSpan={3} scope="rowgroup" className="px-3 py-2 text-left text-xs text-[#334155] dark:text-[#E2E8F0]">
                            {title} <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">({rows.length})</span>
                          </th>
                          <th className="erp-numeric px-3 py-2 text-right text-xs font-bold text-[#2563EB] dark:text-[#60A5FA]">
                            {!showInPayableColumn && groupSelectedTotal > 0 ? formatCurrency(groupSelectedTotal) : ''}
                          </th>
                          <th className="erp-numeric px-3 py-2 text-right text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {showInPayableColumn && groupSelectedTotal > 0 ? formatCurrency(groupSelectedTotal) : ''}
                          </th>
                          <th />
                        </tr>
                        {rows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="bg-[#F8FAFC]/50 dark:bg-[#1B263B]/50 px-3 py-2 text-center text-[#64748B] dark:text-[#94A3B8]"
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
                                onClick={(e) => {
                                  if (isReadOnly) return;
                                  if ((e.target as HTMLElement).closest('input, button, select, textarea, a, label')) return;
                                  toggleAllocation(al.id);
                                }}
                                className={`transition-colors ${!isReadOnly ? 'cursor-pointer' : ''} ${!al.selected
                                    ? 'bg-[#F8FAFC]/60 dark:bg-[#1B263B]/60 opacity-65'
                                    : isDepositTable
                                      ? 'bg-[#EFF6FF]/45 dark:bg-[#1E3A8A]/25 hover:bg-[#EFF6FF]/75 dark:hover:bg-[#1E3A8A]/40'
                                      : 'bg-white dark:bg-[#131C2E] hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]'
                                  }`}
                              >
                                <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-center text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                                  {idx + 1}
                                </td>
                                <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`erp-code font-semibold ${isDepositTable
                                          ? 'text-[#1C3D7E] dark:text-[#93C5FD]'
                                          : 'text-[#059669] dark:text-[#34D399]'
                                        }`}
                                    >
                                      {al.refCode}
                                    </span>
                                  </div>
                                </td>
                                <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                                  {formatDate(al.refDate)}
                                </td>
                                <td
                                  className={`erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-right font-medium ${!showInPayableColumn
                                      ? 'text-[#2563EB] dark:text-[#60A5FA]'
                                      : 'text-[#94A3B8]'
                                    }`}
                                >
                                  {!showInPayableColumn
                                    ? formatCurrency(Math.abs(al.originalAmount))
                                    : '-'}
                                </td>
                                <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                                  {!showInPayableColumn ? (
                                    <div className="erp-numeric px-2 py-1 text-right text-[13px] font-medium text-[#94A3B8]">
                                      -
                                    </div>
                                  ) : (
                                    <div className="erp-numeric px-2 py-1 text-right text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                      {formatCurrency(Math.abs(al.originalAmount))}
                                    </div>
                                  )}
                                </td>
                                <td className="px-2 py-1.5 text-center">
                                  <input
                                    type="checkbox"
                                    aria-label={`Chọn ${al.refCode}`}
                                    disabled={isReadOnly}
                                    checked={al.selected}
                                    onChange={() => toggleAllocation(al.id)}
                                    className={`h-4 w-4 cursor-pointer rounded border-[#CBD5E1] dark:border-[#334466] disabled:cursor-default ${isDepositTable
                                        ? 'accent-[#2563EB]'
                                        : 'accent-[#059669]'
                                      }`}
                                  />
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    );
                  })}
                  <tfoot className="border-t border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[13px]">
                    <tr>
                      <td colSpan={3} className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 font-bold uppercase tracking-wide text-[#0F172A] dark:text-[#F1F5F9]">
                        Tổng cộng
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right font-bold text-[#2563EB] dark:text-[#60A5FA]">
                        {formatCurrency(paymentSummary.creditColTotal)}
                      </td>
                      <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {formatCurrency(paymentSummary.payableColTotal)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>
        </div>

        {/* FOOTER SUMMARY CARDS & ACTIONS */}
        <div className="flex shrink-0 flex-col gap-2 border-t border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-2.5 sm:gap-2.5 sm:px-6 sm:py-3">
          <div className="grid min-w-0 grid-cols-2 gap-x-1 gap-y-1.5 text-center sm:gap-3 lg:grid-cols-4">
            {summaryCards}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-3">
            {(!isReadOnly || depositNote) && (
              <label className="block min-w-0 flex-1 text-[11.5px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                Ghi chú
                <input
                  type="text"
                  value={depositNote}
                  readOnly={isReadOnly}
                  disabled={isReadOnly}
                  onChange={(e) => setDepositNote(e.target.value)}
                  placeholder={
                    isExpense
                      ? 'Nhập ghi chú phiếu chi'
                      : isDeposit
                        ? 'Nhập ghi chú phiếu đặt cọc'
                        : 'Nhập ghi chú phiếu thanh toán'
                  }
                  className="mt-1 block h-9.5 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3 text-[13px] font-normal text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#3274B8] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#3274B8]/15 read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                />
              </label>
            )}
            <div className="flex shrink-0 items-center justify-end gap-2 sm:ml-auto sm:gap-2.5">
            {isReadOnly ? (
              <button
                type="button"
                onClick={onClose}
                className="h-9.5 w-full cursor-pointer rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-5 text-[13px] font-medium text-[#334155] dark:text-[#E2E8F0] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] sm:w-auto sm:min-w-[110px]"
              >
                Đóng
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9.5 flex-1 cursor-pointer rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 text-[13px] font-medium text-[#334155] dark:text-[#E2E8F0] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B] sm:flex-initial sm:px-5"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSaveDisabled}
                  className="flex h-9.5 flex-[2] cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[144px] sm:flex-initial sm:px-5"
                >
                  <Check className="h-4 w-4" />
                  {(type === 'payment' || type === 'expense_payment') &&
                    paymentSummary.selectedDocsCount > 0
                    ? 'Thanh toán'
                    : mode === 'create'
                      ? 'Lưu phiếu'
                      : 'Cập nhật'}
                </button>
              </>
            )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
