import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Plus,
  Receipt,
  Trash2,
  X,
} from 'lucide-react';
import { CUSTOMERS } from '../data/mockData';
import {
  PaymentVoucher,
  SalesOrder,
  SalesOrderItem,
  SalesOrderStatus,
  Shipment,
} from '../types';
import { getProductUnit } from '../utils/productUnits';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  generateSalesOrderCode,
} from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { SearchableSelect } from './SearchableSelect';
import { ShipmentLotPickerModal } from './ShipmentLotPickerModal';

interface SalesOrderModalProps {
  isOpen: boolean;
  mode: 'create' | 'view' | 'edit';
  order: SalesOrder | null;
  paymentVouchers: PaymentVoucher[];
  shipments: Shipment[];
  existingCount: number;
  onClose: () => void;
  onSave: (orderData: SalesOrder, isNew: boolean) => void;
}

const detailTabs = [
  { id: 'items', label: 'Chi tiết hàng hóa' },
  { id: 'payments', label: 'Lịch sử thanh toán' },
] as const;

const ORDER_STATUS_BADGE: Record<
  SalesOrderStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Đang xử lý',
    className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
  },
  completed: {
    label: 'Đã thanh toán',
    className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
  },
  cancelled: {
    label: 'Đã hủy',
    className: 'border-[#FECACA] dark:border-[#DC2626]/45 bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 text-[#B91C1C] dark:text-[#FCA5A5]',
  },
};

export const SalesOrderModal: React.FC<SalesOrderModalProps> = ({
  isOpen,
  mode,
  order,
  paymentVouchers,
  shipments,
  existingCount,
  onClose,
  onSave,
}) => {
  const [customerId, setCustomerId] = useState('');
  const [saleDate, setSaleDate] = useState('');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<SalesOrderStatus>('pending');
  const [items, setItems] = useState<SalesOrderItem[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const tabId = useId();
  const [activeTab, setActiveTab] = useState<(typeof detailTabs)[number]['id']>('items');
  const [isGeneralInfoOpen, setIsGeneralInfoOpen] = useState(true);
  const hasSavedOrder = mode !== 'create' && Boolean(order);

  const paymentHistory = useMemo(() => {
    if (mode === 'create' || !order) return [];
    return paymentVouchers
      .flatMap((voucher) => {
        if (voucher.type !== 'payment') return [];
        const allocations = voucher.allocations?.filter(
          (allocation) =>
            allocation.refType === 'sales_order' &&
            allocation.refId === order.id &&
            allocation.selected &&
            !allocation.id.startsWith('alloc-round-')
        );
        if (!allocations?.length) return [];

        const amount = allocations.reduce((total, allocation) => total + allocation.allocatedAmount, 0);
        return [{ id: voucher.id, code: voucher.code, date: voucher.createdAt, status: voucher.status, amount }];
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [mode, order, paymentVouchers]);

  const paidAmount = paymentHistory.reduce(
    (sum, payment) => sum + (payment.status === 'done' ? payment.amount : 0),
    0
  );

  const isReadOnly = mode === 'view';
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setNote(mode === 'create' ? '' : order?.note ?? '');
    setActiveTab('items');
    if ((mode === 'edit' || mode === 'view') && order) {
      setCustomerId(order.customerId);
      setSaleDate(order.saleDate);
      setCode(order.code);
      setStatus(order.status);
      setItems(order.items.map((it) => ({ ...it })));
      setIsGeneralInfoOpen(false);
    } else {
      setIsGeneralInfoOpen(true);
      setCustomerId(CUSTOMERS[0]?.id ?? '');
      setSaleDate(new Date().toISOString().slice(0, 10));
      setCode('');
      setStatus('pending');
      setItems([]);
    }
  }, [isOpen, mode, order, existingCount]);

  useEffect(() => {
    if (!isOpen || isPickerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPickerOpen, onClose]);

  const totals = useMemo(() => {
    const totalAmount = items.reduce(
      (sum, it) =>
        sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
      0
    );
    return { totalAmount, totalQty: items.reduce((sum, item) => sum + item.quantity, 0) };
  }, [items]);

  if (!isOpen) return null;

  const handleConfirmLots = (selectedItems: SalesOrderItem[]) => {
    setErrorMsg('');
    setItems(selectedItems);
  };

  const updateItemField = (
    id: string,
    field: 'quantity' | 'unitPrice' | 'note',
    rawValue: string
  ) => {
    if (field === 'note') {
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, note: rawValue } : it))
      );
      return;
    }
    const num = Math.max(0, Number(rawValue) || 0);
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: num } : it))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const getShipmentSupplierInfo = (item: SalesOrderItem) => {
    const shipment = shipments.find((entry) => entry.id === item.shipmentId);
    if (shipment) {
      return {
        supplierName: shipment.supplierName || item.supplierLabel,
        shipmentCode: shipment.code || item.shipmentCode,
      };
    }
    const parts = item.supplierLabel.split(' / ');
    return {
      supplierName:
        parts.length > 1 ? parts.slice(1).join(' / ') : item.supplierLabel,
      shipmentCode: item.shipmentCode || (parts.length > 1 ? parts[0] : ''),
    };
  };

  const getRemainingStock = (item: SalesOrderItem) => {
    const lot = shipments.find((shipment) => shipment.id === item.shipmentId)
      ?.items.find((row) => row.id === item.shipmentItemId);
    return lot ? Math.max(0, lot.quantity - lot.wasteQty - lot.soldQty) : null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;

    if (!customerId) {
      setErrorMsg('Vui lòng chọn Khách hàng.');
      return;
    }
    if (items.length === 0) {
      setActiveTab('items');
      setErrorMsg('Vui lòng thêm ít nhất 1 mặt hàng từ chuyến xe.');
      return;
    }

    const incompleteItem = items.find((item) =>
      !Number.isFinite(item.quantity) || item.quantity <= 0 ||
      !Number.isFinite(item.unitPrice) || item.unitPrice <= 0
    );
    if (incompleteItem) {
      setActiveTab('items');
      setErrorMsg(`Vui lòng nhập số lượng và đơn giá lớn hơn 0 cho ${incompleteItem.productName}.`);
      return;
    }

    if (status !== 'cancelled') {
      const exceedsStock = items.find((item) => {
        const sameLot = (other: SalesOrderItem) =>
          other.shipmentId === item.shipmentId && other.shipmentItemId === item.shipmentItemId;
        const requested = items.filter(sameLot).reduce((sum, row) => sum + row.quantity, 0);
        const previous = (order?.items ?? []).filter(sameLot).reduce((sum, row) => sum + row.quantity, 0);
        const remaining = getRemainingStock(item) ?? 0;
        return requested > previous + remaining;
      });
      if (exceedsStock) {
        setActiveTab('items');
        setErrorMsg(`Số lượng mua của ${exceedsStock.productName} vượt SL tồn trên chuyến xe ${exceedsStock.shipmentCode}.`);
        return;
      }
    }

    const customer = CUSTOMERS.find((c) => c.id === customerId);
    const resolvedCode =
      mode === 'edit' && order
        ? order.code
        : generateSalesOrderCode(existingCount);
    const payload: SalesOrder = {
      note: note.trim() || undefined,
      id: mode === 'edit' && order ? order.id : `so-${Date.now()}`,
      code: resolvedCode,
      saleDate,
      customerId,
      customerName: customer?.name ?? 'Khách hàng',
      status: mode === 'create' ? 'pending' : status,
      items,
    };

    onSave(payload, mode === 'create');
  };

  const effectiveStatus: SalesOrderStatus =
    status === 'cancelled'
      ? 'cancelled'
      : paidAmount >= totals.totalAmount && totals.totalAmount > 0
      ? 'completed'
      : 'pending';
  const badge = ORDER_STATUS_BADGE[effectiveStatus];

  const addItemsButton = (
    <button
      type="button"
      onClick={() => setIsPickerOpen(true)}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 px-3 text-[12px] font-semibold text-[#3274B8] dark:text-[#60A5FA] transition-all hover:bg-[#3274B8] hover:text-white sm:px-3.5 sm:text-[12.5px]"
    >
      <Plus className="h-3.5 w-3.5" />
      Thêm từ chuyến xe
    </button>
  );

  const emptyItemsArea = isReadOnly ? (
    <div className="bg-[#F8FAFC]/50 dark:bg-[#1B263B]/50 px-4 py-10 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
      Chưa có hàng hóa xuất bán.
    </div>
  ) : (
    <button
      type="button"
      onClick={() => setIsPickerOpen(true)}
      aria-haspopup="dialog"
      className="flex min-h-32 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334466] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-4 text-[13px] font-semibold text-[#475569] dark:text-[#CBD5E1] transition-colors hover:border-[#3274B8] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#3274B8] dark:hover:text-[#93C5FD] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3274B8] dark:focus-visible:outline-[#60A5FA]"
    >
      <Plus className="size-5" aria-hidden="true" />
      Thêm từ chuyến xe
    </button>
  );

  const summaryCards = (
    <>
    <div className="flex min-w-0 flex-col items-center justify-between rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
      <div className="whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-normal text-[#64748B] dark:text-[#94A3B8] sm:text-[11px] sm:tracking-wider">
        Tổng số lượng
      </div>
      <div className="erp-numeric mt-1 text-[13.5px] font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] sm:text-[17px]">
        {totals.totalQty.toLocaleString('vi-VN', { maximumFractionDigits: 6 })}
      </div>
    </div>

    <div className="flex min-w-0 flex-col items-center justify-between rounded-xl border border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/25 px-2 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
      <div className="whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-normal text-[#1D4ED8] dark:text-[#93C5FD] sm:text-[11px] sm:tracking-wider">
        Tổng tiền
      </div>
      <div className="erp-numeric mt-1 text-[13.5px] font-bold tracking-tight text-[#2563EB] dark:text-[#60A5FA] sm:text-[17px]">
        {formatCurrency(totals.totalAmount)}
      </div>
    </div>

    {hasSavedOrder && (
      <div className="flex min-w-0 flex-col items-center justify-between rounded-xl border border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 px-2 py-2 text-center shadow-xs sm:px-4 sm:py-3">
        <div className="whitespace-nowrap text-[9.5px] font-semibold uppercase tracking-normal text-[#047857] dark:text-[#6EE7B7] sm:text-[11px] sm:tracking-wider">
          Đã thanh toán
        </div>
        <div className="erp-numeric mt-1 text-[13.5px] font-bold tracking-tight text-[#047857] dark:text-[#6EE7B7] sm:text-[17px]">
          {formatCurrency(paidAmount)}
        </div>
      </div>
    )}
    </>
  );

  return (
    <>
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
          <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 py-2 sm:h-14 sm:px-6 sm:py-0">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#2563EB] dark:text-[#60A5FA] ring-1 ring-[#BFDBFE]/60 dark:ring-[#2563EB]/40">
                <Receipt className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <h2 className="truncate text-[14px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] sm:text-[16px]">
                  {mode === 'create'
                    ? 'Tạo phiếu bán hàng mới'
                    : order?.code ? `Phiếu bán · ${order.code}` : 'Phiếu bán'}
                </h2>
                {mode !== 'create' && (
                  <span
                    className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-medium sm:gap-1.5 sm:px-2 sm:text-[11px] ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                )}
              </div>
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
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col bg-white dark:bg-[#131C2E]">
            {/* PHẦN 1: THÔNG TIN CHUNG */}
            <section className="shrink-0 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/70 dark:bg-[#1B263B]/70 px-4 py-2 sm:px-6 sm:py-4">
              <button
                type="button"
                onClick={() => setIsGeneralInfoOpen((prev) => !prev)}
                aria-expanded={isGeneralInfoOpen}
                className="flex w-full items-center justify-between gap-2 text-left md:pointer-events-none"
              >
                <div className="min-w-0 flex-1">
                  <h3 className="text-[12.5px] font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F1F5F9]">
                    Thông tin chung
                  </h3>
                  {!isGeneralInfoOpen && (
                    <p className="mt-0.5 truncate text-[12px] font-medium text-[#475569] dark:text-[#CBD5E1] md:hidden">
                      {[
                        CUSTOMERS.find((c) => c.id === customerId)?.name || 'Chưa chọn KH',
                        saleDate ? formatDate(saleDate) : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] md:hidden">
                  {isGeneralInfoOpen ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </span>
              </button>

              <div
                className={`mt-2 grid-cols-1 gap-2 md:mt-3 md:grid md:grid-cols-12 md:gap-3.5 ${
                  isGeneralInfoOpen ? 'grid' : 'hidden'
                }`}
              >
                <div className="md:col-span-3">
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

                <div className="md:col-span-6">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Khách hàng <span className="text-[#DC2626] dark:text-[#FCA5A5]">*</span>
                  </label>
                  <SearchableSelect
                    value={customerId}
                    ariaLabel="Khách hàng"
                    placeholder="Chọn khách hàng"
                    options={CUSTOMERS.map(({ id, code: cCode, name }) => ({
                      value: id,
                      label: `${cCode} — ${name}`,
                      subLabel: name,
                    }))}
                    onChange={(nextValue) => setCustomerId(nextValue)}
                    disabled={isReadOnly}
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Ngày bán
                  </label>
                  <input
                    type="date"
                    readOnly={isReadOnly}
disabled={isReadOnly}
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
                    className="erp-numeric h-9 w-full min-w-0 max-w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] shadow-2xs transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A] read-only:text-[#334155] dark:read-only:text-[#CBD5E1]"
                  />
                </div>
              </div>
            </section>

            <div className={`grid shrink-0 gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-2 sm:px-6 sm:py-3 ${hasSavedOrder ? 'grid-cols-3' : 'grid-cols-2'}`}>
              {summaryCards}
            </div>

            {hasSavedOrder ? (
              <div role="tablist" aria-label="Chi tiết phiếu bán hàng" className="flex shrink-0 flex-wrap gap-x-4 border-b border-[#E2E8F0] dark:border-[#26334D] px-4 sm:gap-x-6 sm:px-6">
                {detailTabs.map(({ id, label }, index) => (
                  <button
                    key={id}
                    id={`${tabId}-tab-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === id}
                    aria-controls={`${tabId}-panel-${id}`}
                    tabIndex={activeTab === id ? 0 : -1}
                    onClick={() => setActiveTab(id)}
                    onKeyDown={(event) => {
                      const nextIndex = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 }[event.key];
                      if (nextIndex === undefined) return;
                      event.preventDefault();
                      const nextTab = detailTabs[nextIndex].id;
                      setActiveTab(nextTab);
                      document.getElementById(`${tabId}-tab-${nextTab}`)?.focus();
                    }}
                    className="min-h-11 cursor-pointer border-b-2 border-transparent px-1 text-left text-[12.5px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#60A5FA] aria-selected:border-[#2563EB] dark:aria-selected:border-[#60A5FA] aria-selected:text-[#1D4ED8] dark:aria-selected:text-[#93C5FD]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex shrink-0 items-center gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] px-4 py-2 sm:px-6">
                <h3 className="text-[12px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">Chi tiết hàng hóa</h3>
                <span className="rounded-full bg-[#F1F5F9] dark:bg-[#1B263B] px-2 py-0.5 text-[11px] text-[#475569] dark:text-[#CBD5E1]">{items.length} dòng</span>
              </div>
            )}

            <section
              id={`${tabId}-panel-items`}
              role={hasSavedOrder ? 'tabpanel' : undefined}
              aria-labelledby={hasSavedOrder ? `${tabId}-tab-items` : undefined}
              hidden={hasSavedOrder && activeTab !== 'items'}
              tabIndex={hasSavedOrder ? 0 : undefined}
              onInvalid={() => setActiveTab('items')}
              className="min-h-0 flex-1 flex-col px-4 py-3.5 sm:px-6 sm:py-4 [&:not([hidden])]:flex"
            >
              {/* Mobile Card List */}
              <div className="min-h-0 space-y-2.5 overflow-y-auto overscroll-contain md:hidden">
                {items.length === 0 ? (
                  emptyItemsArea
                ) : (
                  items.map((item, idx) => {
                    const remainingStock = getRemainingStock(item);
                    const lineAmount =
                      (Number(item.quantity) || 0) *
                      (Number(item.unitPrice) || 0);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="erp-numeric text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                #{idx + 1}
                              </span>
                              <span className="erp-code text-[12px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                                {item.productCode}
                              </span>
                            </div>
                            <div className="mt-1 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-2 py-1 text-[11.5px]">
                              <div className="font-medium text-[#334155] dark:text-[#E2E8F0]">
                                {getShipmentSupplierInfo(item).supplierName}
                              </div>
                              {getShipmentSupplierInfo(item).shipmentCode && (
                                <div className="erp-code text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                  {getShipmentSupplierInfo(item).shipmentCode}
                                </div>
                              )}
                            </div>
                            <div className="mt-1 text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {item.productName}
                            </div>
                            <div className="erp-numeric mt-1 text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                              SL tồn: {remainingStock === null ? '—' : `${formatNumber(remainingStock)} ${getProductUnit(item.productId)}`}
                            </div>
                          </div>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/50 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                              title="Xóa dòng hàng hóa"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                              Số lượng ({getProductUnit(item.productId)})
                            </label>
                            <input
                              type="number"
                              step="any"
                              min={0}
                              readOnly={isReadOnly}
disabled={isReadOnly}
                              value={!isReadOnly && item.quantity === 0 ? '' : item.quantity}
                              placeholder="0"
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'quantity',
                                  e.target.value
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                              Đơn giá
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              readOnly={isReadOnly}
disabled={isReadOnly}
                              value={!isReadOnly && item.unitPrice === 0 ? '' : formatNumber(item.unitPrice)}
                              placeholder="0"
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'unitPrice',
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                            />
                          </div>
                        </div>

                        <div className="mt-2 flex items-center justify-between rounded-lg bg-[#F8FAFC] dark:bg-[#1B263B] px-2.5 py-1.5 text-[12px]">
                          <span className="text-[#64748B] dark:text-[#94A3B8]">Thành tiền</span>
                          <span className="erp-numeric font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {formatCurrency(lineAmount)}
                          </span>
                        </div>
                        <input
                          type="text"
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          value={item.note ?? ''}
                          onChange={(e) =>
                            updateItemField(item.id, 'note', e.target.value)
                          }
                          placeholder={isReadOnly ? '-' : 'Ghi chú...'}
                          className="mt-2 h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/60 dark:bg-[#1B263B]/60 px-2.5 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                        />
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Table */}
              <div className="hidden min-h-0 overflow-auto overscroll-contain rounded-xl border border-[#E2E8F0] dark:border-[#26334D] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                <table className="w-full min-w-[960px] border-collapse text-left">
                  <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    <tr>
                      <th className="w-12 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-center">
                        STT
                      </th>
                      <th className="w-52 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Tên hàng
                      </th>
                      <th className="w-20 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-center">
                        Đơn vị
                      </th>
                      <th className="min-w-[240px] whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Chủ hàng / Chuyến xe
                      </th>
                      <th className="w-20 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        SL tồn
                      </th>
                      <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Số lượng
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Đơn giá
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Thành tiền
                      </th>
                      <th className="min-w-[140px] whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Ghi chú
                      </th>
                      {!isReadOnly && (
                        <th className="w-12 whitespace-nowrap px-2 py-2.5 text-center">
                          Xóa
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
                    {items.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isReadOnly ? 9 : 10}
                          className="p-0"
                        >
                          {emptyItemsArea}
                        </td>
                      </tr>
                    ) : (
                      items.map((item, idx) => {
                        const remainingStock = getRemainingStock(item);
                        const lineAmount =
                          (Number(item.quantity) || 0) *
                          (Number(item.unitPrice) || 0);
                        return (
                          <tr
                            key={item.id}
                            className="bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                          >
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-center text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                              {idx + 1}
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5">
                              <div className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                                {item.productName}
                              </div>
                              <div className="erp-code mt-0.5 text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                {item.productCode}
                              </div>
                            </td>
                            <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-center text-[#475569] dark:text-[#CBD5E1]">
                              {getProductUnit(item.productId)}
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5">
                              <div className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                                {getShipmentSupplierInfo(item).supplierName}
                              </div>
                              {getShipmentSupplierInfo(item).shipmentCode && (
                                <div className="erp-code mt-0.5 text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                  {getShipmentSupplierInfo(item).shipmentCode}
                                </div>
                              )}
                            </td>
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-right text-[#475569] dark:text-[#CBD5E1]">
                              {remainingStock === null ? '—' : formatNumber(remainingStock)}
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="number"
                                step="any"
                                min={0}
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                value={!isReadOnly && item.quantity === 0 ? '' : item.quantity}
                                placeholder="0"
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'quantity',
                                    e.target.value
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                value={!isReadOnly && item.unitPrice === 0 ? '' : formatNumber(item.unitPrice)}
                                placeholder="0"
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'unitPrice',
                                    e.target.value.replace(/\D/g, '')
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {formatCurrency(lineAmount)}
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                                value={item.note ?? ''}
                                onChange={(e) =>
                                  updateItemField(item.id, 'note', e.target.value)
                                }
                                placeholder={isReadOnly ? '-' : 'Nhập ghi chú...'}
                                className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            {!isReadOnly && (
                              <td className="px-2 py-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.id)}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/50 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                                  title="Xóa dòng hàng hóa"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              {!isReadOnly && items.length > 0 && (
                <div className="mt-auto flex shrink-0 justify-end pt-3">
                  {addItemsButton}
                </div>
              )}
            </section>

            {hasSavedOrder && (
              <section
                id={`${tabId}-panel-payments`}
                role="tabpanel"
                aria-labelledby={`${tabId}-tab-payments`}
                hidden={activeTab !== 'payments'}
                tabIndex={0}
                className="min-h-0 flex-1 flex-col px-4 py-3.5 sm:px-6 sm:py-4 [&:not([hidden])]:flex"
              >
                {paymentHistory.length === 0 ? (
                  <div className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-5 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                    Chưa có phiếu thanh toán liên quan.
                  </div>
                ) : (
                  <div className="min-h-0 overflow-auto overscroll-contain rounded-xl border border-[#E2E8F0] dark:border-[#26334D]">
                    <table aria-label="Lịch sử thanh toán" className="w-full min-w-[430px] text-left text-[13px]">
                      <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                        <tr>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5">Mã phiếu thanh toán</th>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5">Ngày lập</th>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-center">Trạng thái</th>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right">Tiền phân bổ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D]">
                        {paymentHistory.map((payment) => (
                          <tr key={payment.id}>
                            <td className="erp-code whitespace-nowrap px-3 py-2 font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">{payment.code}</td>
                            <td className="erp-numeric whitespace-nowrap px-3 py-2 text-[#64748B] dark:text-[#94A3B8]">{formatDate(payment.date)}</td>
                            <td className="whitespace-nowrap px-3 py-2 text-center">
                              <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${payment.status === 'done' ? ORDER_STATUS_BADGE.completed.className : ORDER_STATUS_BADGE.pending.className}`}>
                                {payment.status === 'done' ? 'Hoàn thành' : 'Đang mở'}
                              </span>
                            </td>
                            <td className="erp-numeric whitespace-nowrap px-3 py-2 text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{formatCurrency(payment.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Footer Summary Cards & Actions */}
          <div className="flex shrink-0 flex-col gap-2 border-t border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-2.5 sm:flex-row sm:items-end sm:gap-3 sm:px-6 sm:py-3">
            {(!isReadOnly || note) && (
              <label className="block min-w-0 flex-1 text-[11.5px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                Ghi chú
                <input
                  type="text"
                  value={note}
                  readOnly={isReadOnly}
                  disabled={isReadOnly}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Nhập ghi chú phiếu bán hàng"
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
                    className="h-9.5 flex-[2] cursor-pointer rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] sm:min-w-[164px] sm:flex-initial sm:px-5"
                  >
                    {mode === 'create' ? 'Lưu phiếu bán hàng' : 'Cập nhật'}
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>

      <ShipmentLotPickerModal
        isOpen={isPickerOpen}
        shipments={shipments}
        existingItemsInOrder={items}
        savedItemsInOrder={order?.status !== 'cancelled' ? order?.items : undefined}
        onClose={() => setIsPickerOpen(false)}
        onConfirm={handleConfirmLots}
      />
    </>
  );
};

