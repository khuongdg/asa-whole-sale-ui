import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Plus,
  Receipt,
  Trash2,
  Wand2,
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
import { getFormattedUnitTotals, getProductUnit } from '../utils/productUnits';
import { UnitTotals } from './UnitTotals';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  generateSalesOrderCode,
} from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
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
    label: 'Chờ xác nhận',
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  },
  completed: {
    label: 'Hoàn thành',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
  cancelled: {
    label: 'Đã hủy',
    className: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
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
  const [status, setStatus] = useState<SalesOrderStatus>('pending');
  const [items, setItems] = useState<SalesOrderItem[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const tabId = useId();
  const [activeTab, setActiveTab] = useState<(typeof detailTabs)[number]['id']>('items');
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
    setActiveTab('items');
    if ((mode === 'edit' || mode === 'view') && order) {
      setCustomerId(order.customerId);
      setSaleDate(order.saleDate);
      setCode(order.code);
      setStatus(order.status);
      setItems(order.items.map((it) => ({ ...it })));
    } else {
      setCustomerId(CUSTOMERS[0]?.id ?? '');
      setSaleDate(new Date().toISOString().slice(0, 10));
      setCode(generateSalesOrderCode(existingCount));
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
    return { totalAmount };
  }, [items]);

  if (!isOpen) return null;

  const handleAutoGenerateCode = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = String(now.getFullYear());
    const rand = String(Math.floor(10 + Math.random() * 89));
    setCode(`BH ${dd}${mm}${yyyy}K${rand}`);
  };

  const handleConfirmLots = (selectedItems: SalesOrderItem[]) => {
    setErrorMsg('');
    setItems(selectedItems);
  };

  const updateItemField = (
    id: string,
    field: 'quantity' | 'unitPrice',
    rawValue: string
  ) => {
    const num = Math.max(0, Number(rawValue) || 0);
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, [field]: num } : it))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const getShipmentSupplierLabel = (item: SalesOrderItem) => {
    const shipment = shipments.find((entry) => entry.id === item.shipmentId);
    if (!shipment?.supplierName) return item.supplierLabel;
    return [shipment.code, shipment.supplierName].filter(Boolean).join(' / ');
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
    const payload: SalesOrder = {
      id: mode === 'edit' && order ? order.id : `so-${Date.now()}`,
      code: mode === 'edit' && order ? order.code : code.trim().toUpperCase(),
      saleDate,
      customerId,
      customerName: customer?.name ?? 'Khách hàng',
      status,
      items,
    };

    onSave(payload, mode === 'create');
  };

  const badge = ORDER_STATUS_BADGE[status];

  const summaryCards = (
    <>
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] sm:text-[11px]">
        Tổng SL xuất
      </div>
      <div className="erp-numeric mt-0.5 text-[14.5px] font-bold text-[#0F172A] sm:text-[16px]">
        <UnitTotals values={getFormattedUnitTotals(items, (item) => item.quantity)} />
      </div>
    </div>

    <div className="flex flex-col items-center justify-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 px-3 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8] sm:text-[11px]">
        Tổng tiền bán
      </div>
      <div className="erp-numeric mt-0.5 text-[14.5px] font-bold tracking-tight text-[#2563EB] sm:text-[17px]">
        {formatCurrency(totals.totalAmount)}
      </div>
    </div>

    {hasSavedOrder && (
      <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-1.5 py-2 text-center shadow-xs sm:px-4 sm:py-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#047857] sm:text-[11px]">
          Đã thanh toán
        </div>
        <div className="erp-numeric mt-0.5 text-[13px] font-bold tracking-tight text-[#047857] sm:text-[17px]">
          {formatCurrency(paidAmount)}
        </div>
      </div>
    )}
    </>
  );

  return (
    <>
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
          <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2 sm:h-14 sm:px-6 sm:py-0">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] ring-1 ring-[#BFDBFE]/60">
                <Receipt className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <h2 className="truncate text-[14px] font-semibold tracking-tight text-[#0F172A] sm:text-[16px]">
                  {mode === 'create'
                    ? 'Tạo phiếu bán hàng mới'
                    : order?.code ? `Phiếu bán · ${order.code}` : 'Phiếu bán'}
                </h2>
                <span
                  className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[10px] font-medium sm:gap-1.5 sm:px-2 sm:text-[11px] ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>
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
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-white">
            {/* PHẦN 1: THÔNG TIN CHUNG */}
            <section className="border-b border-[#E2E8F0] bg-[#F8FAFC]/70 px-4 py-3.5 sm:px-6 sm:py-4">
              <h3 className="mb-3 text-[12.5px] font-bold uppercase tracking-wider text-[#0F172A]">
                Thông tin chung
              </h3>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
                <div className="md:col-span-4">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                    Khách hàng <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <select
                      disabled={isReadOnly}
                      value={customerId}
                      onChange={(e) => setCustomerId(e.target.value)}
                      className="h-9 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-[13px] text-[#0F172A] shadow-2xs transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-default disabled:bg-[#F8FAFC] disabled:text-[#334155]"
                    >
                      <option value="">-- Chọn khách hàng --</option>
                      {CUSTOMERS.map((cus) => (
                        <option key={cus.id} value={cus.id}>
                          {cus.code} — {cus.name}
                        </option>
                      ))}
                    </select>
                    {!isReadOnly && (
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    )}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                    Ngày bán
                  </label>
                  <input
                    type="date"
                    readOnly={isReadOnly}
                    value={saleDate}
                    onChange={(e) => setSaleDate(e.target.value)}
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
                      readOnly={mode !== 'create'}
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="VD: BH 09082026TC"
                      className={`erp-code h-9 flex-1 border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium uppercase text-[#0F172A] transition-all focus:z-10 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] read-only:text-[#334155] ${
                        mode !== 'create' ? 'rounded-lg' : 'rounded-l-lg border-r-0'
                      }`}
                    />
                    {mode === 'create' && (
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
                        setStatus(e.target.value as SalesOrderStatus)
                      }
                      className="h-9 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-[13px] font-medium text-[#0F172A] shadow-2xs transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-default disabled:bg-[#F8FAFC] disabled:text-[#334155]"
                    >
                      <option value="pending">Chờ xác nhận</option>
                      <option value="completed">Hoàn thành</option>
                      <option value="cancelled">Đã hủy</option>
                    </select>
                    {!isReadOnly && (
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    )}
                  </div>
                </div>
              </div>
            </section>

            {hasSavedOrder && (
              <div role="tablist" aria-label="Chi tiết phiếu bán hàng" className="flex flex-wrap gap-x-4 border-b border-[#E2E8F0] px-4 sm:gap-x-6 sm:px-6">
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
                    className="min-h-11 cursor-pointer border-b-2 border-transparent px-1 text-left text-[12.5px] font-semibold text-[#475569] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] aria-selected:border-[#2563EB] aria-selected:text-[#1D4ED8]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <section
              id={`${tabId}-panel-items`}
              role={hasSavedOrder ? 'tabpanel' : undefined}
              aria-labelledby={hasSavedOrder ? `${tabId}-tab-items` : undefined}
              hidden={hasSavedOrder && activeTab !== 'items'}
              tabIndex={hasSavedOrder ? 0 : undefined}
              onInvalid={() => setActiveTab('items')}
              className="px-4 py-3.5 sm:px-6 sm:py-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!hasSavedOrder && (
                    <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#0F172A] sm:text-[12.5px]">
                      Chi tiết hàng hóa xuất bán
                    </h3>
                  )}
                  <span className="whitespace-nowrap rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                    {items.length} dòng
                  </span>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen(true)}
                    className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-[12px] font-semibold text-[#1D4ED8] transition-all hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white sm:px-3.5 sm:text-[12.5px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm từ chuyến xe
                  </button>
                )}
              </div>

              {/* Mobile Card List */}
              <div className="space-y-2.5 md:hidden">
                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/50 px-4 py-8 text-center text-[13px] text-[#64748B]">
                    Chưa có hàng hóa xuất bán.{' '}
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => setIsPickerOpen(true)}
                        className="cursor-pointer font-semibold text-[#2563EB] underline-offset-2 hover:underline"
                      >
                        + Thêm từ chuyến xe
                      </button>
                    )}
                  </div>
                ) : (
                  items.map((item, idx) => {
                    const remainingStock = getRemainingStock(item);
                    const lineAmount =
                      (Number(item.quantity) || 0) *
                      (Number(item.unitPrice) || 0);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="erp-numeric text-[11.5px] font-medium text-[#64748B]">
                                #{idx + 1}
                              </span>
                              <span className="erp-code text-[12px] font-semibold text-[#2563EB]">
                                {item.productCode}
                              </span>
                              <span className="min-w-0 wrap-anywhere rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-medium text-[#334155]">
                                {getShipmentSupplierLabel(item)}
                              </span>
                            </div>
                            <div className="mt-1 text-[13px] font-semibold text-[#0F172A]">
                              {item.productName}
                            </div>
                            <div className="erp-numeric mt-1 text-[11.5px] text-[#64748B]">
                              SL tồn: {remainingStock === null ? '—' : `${formatNumber(remainingStock)} ${getProductUnit(item.productId)}`}
                            </div>
                          </div>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                              title="Xóa dòng hàng hóa"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B]">
                              Số lượng ({getProductUnit(item.productId)})
                            </label>
                            <input
                              type="number"
                              step="any"
                              min={0}
                              readOnly={isReadOnly}
                              value={!isReadOnly && item.quantity === 0 ? '' : item.quantity}
                              placeholder="0"
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'quantity',
                                  e.target.value
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] font-medium text-[#0F172A] read-only:bg-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B]">
                              Đơn giá (₫)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              readOnly={isReadOnly}
                              value={!isReadOnly && item.unitPrice === 0 ? '' : formatNumber(item.unitPrice)}
                              placeholder="0"
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'unitPrice',
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] read-only:bg-[#F8FAFC]"
                            />
                          </div>
                        </div>

                        <div className="mt-2 flex items-center justify-between rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-[12px]">
                          <span className="text-[#64748B]">Thành tiền</span>
                          <span className="erp-numeric font-bold text-[#0F172A]">
                            {formatCurrency(lineAmount)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                <table className="w-full min-w-[960px] border-collapse text-left">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="w-12 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-center">
                        STT
                      </th>
                      <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                        Mã hàng
                      </th>
                      <th className="w-44 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                        Tên hàng
                      </th>
                      <th className="whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                        Chuyến xe / Chủ hàng
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        SL tồn
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Số lượng
                      </th>
                      <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Đơn giá (₫)
                      </th>
                      <th className="w-40 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Thành tiền (₫)
                      </th>
                      {!isReadOnly && (
                        <th className="w-12 whitespace-nowrap px-2 py-2.5 text-center">
                          Xóa
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                    {items.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isReadOnly ? 8 : 9}
                          className="bg-[#F8FAFC]/50 py-12 text-center text-[#64748B]"
                        >
                          Chưa có hàng hóa xuất bán.{' '}
                          {!isReadOnly && (
                            <>
                              Bấm{' '}
                              <button
                                type="button"
                                onClick={() => setIsPickerOpen(true)}
                                className="cursor-pointer font-semibold text-[#2563EB] underline-offset-2 hover:underline"
                              >
                                + Thêm hàng hóa từ chuyến xe
                              </button>{' '}
                              để chọn lô hàng tồn.
                            </>
                          )}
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
                            className="bg-white transition-colors hover:bg-[#F8FAFC]"
                          >
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-center text-[12.5px] text-[#64748B]">
                              {idx + 1}
                            </td>
                            <td className="erp-code whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-[12px] font-medium text-[#475569]">
                              {item.productCode} <span className="text-[#64748B]">· {getProductUnit(item.productId)}</span>
                            </td>
                            <td className="border-r border-[#F1F5F9] px-3 py-1.5 font-medium text-[#0F172A]">
                              {item.productName}
                            </td>
                            <td className="border-r border-[#F1F5F9] px-3 py-1.5">
                              <span className="inline-block whitespace-nowrap rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[12px] font-medium text-[#334155]">
                                {getShipmentSupplierLabel(item)}
                              </span>
                            </td>
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-right text-[#475569]">
                              {remainingStock === null ? '—' : formatNumber(remainingStock)}
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="number"
                                step="any"
                                min={0}
                                readOnly={isReadOnly}
                                value={!isReadOnly && item.quantity === 0 ? '' : item.quantity}
                                placeholder="0"
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'quantity',
                                    e.target.value
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] font-medium text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                readOnly={isReadOnly}
                                value={!isReadOnly && item.unitPrice === 0 ? '' : formatNumber(item.unitPrice)}
                                placeholder="0"
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'unitPrice',
                                    e.target.value.replace(/\D/g, '')
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-right font-semibold text-[#0F172A]">
                              {formatCurrency(lineAmount)}
                            </td>
                            {!isReadOnly && (
                              <td className="px-2 py-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.id)}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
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
                  {items.length > 0 && (
                    <tfoot>
                      <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                        <td
                          colSpan={5}
                          className="border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[11.5px] font-bold uppercase tracking-wider text-[#475569]"
                        >
                          TỔNG CỘNG
                        </td>
                        <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[13.5px] font-bold text-[#0F172A]">
                          <UnitTotals values={getFormattedUnitTotals(items, (item) => item.quantity)} />
                        </td>
                        <td className="border-r border-[#F1F5F9]" />
                        <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[14px] font-bold text-[#0F172A]">
                          {formatCurrency(totals.totalAmount)}
                        </td>
                        {!isReadOnly && <td />}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </section>

            {hasSavedOrder && (
              <section
                id={`${tabId}-panel-payments`}
                role="tabpanel"
                aria-labelledby={`${tabId}-tab-payments`}
                hidden={activeTab !== 'payments'}
                tabIndex={0}
                className="px-4 py-3.5 sm:px-6 sm:py-4"
              >
                {paymentHistory.length === 0 ? (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-5 text-center text-[13px] text-[#64748B]">
                    Chưa có phiếu thanh toán liên quan.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                    <table aria-label="Lịch sử thanh toán" className="w-full min-w-[430px] text-left text-[13px]">
                      <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5">Mã phiếu thanh toán</th>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5">Ngày lập</th>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-center">Trạng thái</th>
                          <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right">Tiền phân bổ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {paymentHistory.map((payment) => (
                          <tr key={payment.id}>
                            <td className="erp-code whitespace-nowrap px-3 py-2 font-semibold text-[#1C3D7E]">{payment.code}</td>
                            <td className="erp-numeric whitespace-nowrap px-3 py-2 text-[#64748B]">{formatDate(payment.date)}</td>
                            <td className="whitespace-nowrap px-3 py-2 text-center">
                              <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${payment.status === 'done' ? ORDER_STATUS_BADGE.completed.className : ORDER_STATUS_BADGE.pending.className}`}>
                                {payment.status === 'done' ? 'Hoàn thành' : 'Đang mở'}
                              </span>
                            </td>
                            <td className="erp-numeric whitespace-nowrap px-3 py-2 text-right font-semibold text-[#0F172A]">{formatCurrency(payment.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
            <div className="grid grid-cols-1 gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:hidden">
              {summaryCards}
            </div>
          </div>

          {/* Footer Summary Cards & Actions */}
          <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:gap-3 sm:px-6 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className={`hidden flex-1 sm:grid gap-2 sm:gap-3 ${hasSavedOrder ? 'grid-cols-3 lg:max-w-[800px]' : 'grid-cols-2 lg:max-w-[560px]'}`}>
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
        onClose={() => setIsPickerOpen(false)}
        onConfirm={handleConfirmLots}
      />
    </>
  );
};

