import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  PRODUCT_CATALOG,
  SUPPLIERS,
} from '../data/mockData';
import {
  Shipment,
  ShipmentExpense,
  ShipmentItem,
  ShipmentStatus,
} from '../types';
import { getProductUnit } from '../utils/productUnits';
import {
  calcShipmentTotals,
  formatDate,
  formatNumber,
  generateShipmentCode,
} from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import type { WasteEntryMode } from '../types';
import { CatalogPickerModal } from './CatalogPickerModal';
import { ExpensePickerModal } from './ExpensePickerModal';
import { SearchableSelect } from './SearchableSelect';

const goodsCatalog = PRODUCT_CATALOG.filter((product) => !product.isWaste);
const legacyWasteProduct = PRODUCT_CATALOG.find((product) => product.id === 'waste-other');

interface ShipmentDrawerProps {
  isOpen: boolean;
  mode: 'create' | 'view' | 'edit';
  shipment: Shipment | null;
  existingCount: number;
  wasteEntryMode: WasteEntryMode;
  onClose: () => void;
  onSave: (shipmentData: Shipment, isNew: boolean) => void;
}

const STATUS_BADGE: Record<
  ShipmentStatus,
  { label: string; className: string }
> = {
  active: {
    label: 'Đang xử lý',
    className: 'border-[#FDE68A] dark:border-[#D97706]/45 bg-[#FFFBEB] dark:bg-[#78350F]/40 text-[#B45309] dark:text-[#FCD34D]',
  },
  inactive: {
    label: 'Hoàn thành',
    className: 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]',
  },
};

const shipmentTabs = [
  { id: 'items', label: 'Danh sách hàng hóa' },
  { id: 'expenses', label: 'Chi phí chuyến xe' },
] as const;

export const ShipmentDrawer: React.FC<ShipmentDrawerProps> = ({
  isOpen,
  mode,
  shipment,
  existingCount,
  wasteEntryMode,
  onClose,
  onSave,
}) => {
  const [supplierId, setSupplierId] = useState('');
  const [voucherCode, setVoucherCode] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [code, setCode] = useState('');
  const [note, setNote] = useState('');
  const [receivedDate, setReceivedDate] = useState('');
  const [status, setStatus] = useState<ShipmentStatus>('active');
  const [items, setItems] = useState<ShipmentItem[]>([]);
  const [expenses, setExpenses] = useState<ShipmentExpense[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isExpensePickerOpen, setIsExpensePickerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<(typeof shipmentTabs)[number]['id']>('items');
  const [isGeneralInfoOpen, setIsGeneralInfoOpen] = useState(true);
  const tabId = useId();

  const isReadOnly = mode === 'view';
  const usesTotalWaste = mode === 'create'
    ? wasteEntryMode === 'total'
    : shipment?.wasteEntryMode === 'total' || shipment?.totalWasteQty !== undefined;
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setNote(mode === 'create' ? '' : shipment?.note ?? '');
    setActiveTab('items');
    if ((mode === 'edit' || mode === 'view') && shipment) {
      setSupplierId(shipment.supplierId);
      setVoucherCode(shipment.voucherCode ?? shipment.code);
      setLicensePlate(shipment.licensePlate);
      setCode(shipment.code);
      setReceivedDate(shipment.createdAt);
      const loadedItems = shipment.items.map((it) => ({
        ...it,
        userCode: it.userCode || it.code,
      }));
      if (shipment.totalWasteQty && legacyWasteProduct) {
        const { id, code, name } = legacyWasteProduct;
        loadedItems.push({
          id: `${shipment.id}-legacy-waste`,
          productId: id,
          code,
          name,
          userCode: '',
          quantity: shipment.totalWasteQty,
          importPrice: 0,
          soldQty: 0,
          wasteQty: 0,
          isWaste: true,
        });
      }
      setItems(loadedItems);
      setExpenses(shipment.expenses.map((ex) => ({ ...ex })));
      setStatus(shipment.status);
      setIsGeneralInfoOpen(false);
    } else {
      setStatus('active');
      setIsGeneralInfoOpen(true);
      setSupplierId(SUPPLIERS[0]?.id ?? '');
      setVoucherCode('');
      setLicensePlate('');
      setCode('');
      const now = new Date();
      const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
      setReceivedDate(localDate.toISOString().slice(0, 10));
      setItems([]);
      setExpenses([
        {
          id: `exp-${Date.now()}`,
          name: 'Chi phí bốc xếp tại kho',
          quantity: 0,
          unitPrice: 0,
        },
      ]);
    }
  }, [isOpen, mode, shipment, existingCount]);

  useEffect(() => {
    if (!isOpen || isCatalogOpen || isExpensePickerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCatalogOpen, isExpensePickerOpen, onClose]);

  const totals = useMemo(
    () => calcShipmentTotals(items, expenses),
    [items, expenses]
  );

  if (!isOpen) return null;

  const handleAddCatalogItems = (newItems: ShipmentItem[]) => {
    setItems((prev) => {
      const merged = [...prev];
      newItems.forEach((incoming) => {
        const existingIdx = merged.findIndex(
          (m) => m.productId === incoming.productId
        );
        if (existingIdx >= 0) {
          merged[existingIdx] = {
            ...merged[existingIdx],
            quantity: merged[existingIdx].quantity + incoming.quantity,
            importPrice: incoming.importPrice,
            wasteQty: merged[existingIdx].wasteQty + incoming.wasteQty,
          };
        } else {
          merged.push(incoming);
        }
      });
      return merged;
    });
  };

  const updateItemField = (
    id: string,
    field: 'userCode' | 'quantity' | 'importPrice' | 'wasteQty' | 'note',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'userCode') {
          return { ...item, userCode: value.toUpperCase() };
        }
        if (field === 'note') {
          return { ...item, note: value };
        }
        return { ...item, [field]: Math.max(0, Number(value) || 0) };
      })
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddPickedExpenses = (newExpenses: ShipmentExpense[]) => {
    setExpenses((prev) => {
      const cleaned = prev.filter(
        (ex) => ex.name.trim() !== '' || ex.unitPrice > 0
      );
      return [...cleaned, ...newExpenses];
    });
  };

  const updateExpenseField = (
    id: string,
    field: 'name' | 'quantity' | 'unitPrice' | 'note',
    value: string
  ) => {
    setExpenses((prev) =>
      prev.map((exp) => {
        if (exp.id !== id) return exp;
        if (field === 'name' || field === 'note') return { ...exp, [field]: value };
        return { ...exp, [field]: Math.max(0, Number(value) || 0) };
      })
    );
  };

  const removeExpenseRow = (id: string) => {
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    colKey: string,
    rowIndex: number
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const nextInput = document.querySelector<HTMLInputElement>(
        `input[data-grid-col="${colKey}"][data-grid-row="${rowIndex + 1}"]`
      );
      if (nextInput) {
        nextInput.focus();
        nextInput.select();
      }
    }
  };

  const submitShipment = (nextStatus: ShipmentStatus) => {
    if (!supplierId) {
      setErrorMsg('Vui lòng chọn Nhà cung cấp.');
      return;
    }
    if (!items.some((item) => !item.isWaste)) {
      setActiveTab('items');
      setErrorMsg('Vui lòng thêm ít nhất 1 mặt hàng vào chuyến xe.');
      return;
    }

    const supplier = SUPPLIERS.find((s) => s.id === supplierId);

    const generatedVoucherCode =
      mode === 'create'
        ? generateShipmentCode(existingCount).replace(/^CX-/, 'PX-')
        : voucherCode || shipment?.voucherCode || shipment?.code || '';

    const payload: Shipment = {
      id: mode === 'edit' && shipment ? shipment.id : `shp-${Date.now()}`,
      voucherCode: generatedVoucherCode,
      code: code.trim().toUpperCase() || generatedVoucherCode,
      licensePlate: licensePlate.trim().toUpperCase(),
      supplierId,
      supplierName: supplier?.name ?? 'Nhà cung cấp',
      createdAt: receivedDate,
      status: nextStatus,
      items,
      note: note.trim() || undefined,
      wasteEntryMode: usesTotalWaste ? 'total' : 'per-item',
      expenses: expenses.filter(
        (ex) => ex.name.trim() !== '' || ex.unitPrice > 0
      ),
    };

    onSave(payload, mode === 'create');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitShipment(status);
  };

  const badge = STATUS_BADGE[status];

  const addGoodsButton = (
    <button
      type="button"
      onClick={() => setIsCatalogOpen(true)}
      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 px-3 text-[12.5px] font-semibold text-[#3274B8] dark:text-[#60A5FA] transition-all hover:bg-[#3274B8] hover:text-white"
    >
      <Plus className="h-3.5 w-3.5" />
      Thêm hàng hóa
    </button>
  );

  const addExpenseButton = (
    <button
      type="button"
      onClick={() => setIsExpensePickerOpen(true)}
      className="inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 px-3 text-[12px] font-medium text-[#3274B8] dark:text-[#60A5FA] shadow-2xs transition-colors hover:bg-[#3274B8] hover:text-white"
    >
      <Plus className="h-3.5 w-3.5" />
      Thêm chi phí
    </button>
  );

  const renderEmptyArea = (message: string, label: string, onClick: () => void) =>
    isReadOnly ? (
      <div className="bg-[#F8FAFC]/50 dark:bg-[#1B263B]/50 px-4 py-10 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
        {message}
      </div>
    ) : (
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-32 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#334466] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-4 text-[13px] font-semibold text-[#475569] dark:text-[#CBD5E1] transition-colors hover:border-[#3274B8] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45 hover:text-[#3274B8] dark:hover:text-[#93C5FD] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#3274B8] dark:focus-visible:outline-[#60A5FA]"
      >
        <Plus className="size-5" aria-hidden="true" />
        {label}
      </button>
    );

  const emptyGoodsArea = renderEmptyArea(
    'Chưa có hàng hóa nào.',
    'Thêm hàng hóa',
    () => setIsCatalogOpen(true)
  );
  const emptyExpensesArea = renderEmptyArea(
    'Chưa có chi phí phát sinh.',
    'Thêm chi phí',
    () => setIsExpensePickerOpen(true)
  );

  const summaryCards = [
    { label: 'Tổng hàng', value: totals.totalWeight.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) },
    { label: 'Tiền hàng', value: formatNumber(totals.grossGoodsAmount) },
    { label: 'Tổng rác', value: totals.totalWaste.toLocaleString('vi-VN', { maximumFractionDigits: 6 }) },
    { label: 'Tiền rác', value: formatNumber(totals.wasteAmount) },
    { label: 'Chi phí chuyến', value: formatNumber(totals.totalExpenses) },
    { label: 'Tổng tiền', value: formatNumber(totals.totalPayment), highlighted: true },
  ];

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
          {/* Fixed Drawer Header */}
          <div className="shrink-0 border-b border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 py-3 sm:flex sm:h-14 sm:items-center sm:px-6 sm:py-0">
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#2563EB] dark:text-[#60A5FA] ring-1 ring-[#BFDBFE]/60 dark:ring-[#2563EB]/40">
                  <Truck className="h-4 w-4" />
                </div>
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <h2 className="truncate text-[14px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] sm:text-[16px]">
                    {mode === 'create'
                      ? 'Tạo chuyến xe mới'
                      : `Chi tiết · ${shipment?.code}`}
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
          </div>

          {/* Validation Error Banner */}
          {errorMsg && (
            <div className="flex shrink-0 items-center gap-2 border-b border-[#FECACA] dark:border-[#DC2626]/45 bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 px-6 py-2.5 text-[12.5px] font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col bg-white dark:bg-[#131C2E]">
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
                        SUPPLIERS.find((s) => s.id === supplierId)?.name || 'Chưa chọn NCC',
                        receivedDate ? formatDate(receivedDate) : '',
                        licensePlate || code || '',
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
                className={`mt-2 grid-cols-2 gap-x-3.5 gap-y-2 md:mt-3 md:grid md:gap-3.5 ${
                  mode === 'create'
                    ? 'md:grid-cols-12'
                    : 'md:grid-cols-[minmax(0,1.4fr)_minmax(0,2.6fr)_minmax(0,1.5fr)_minmax(0,1.5fr)_minmax(0,1.3fr)_auto]'
                } ${isGeneralInfoOpen ? 'grid' : 'hidden'}`}
              >
                <div className={`col-span-2 min-w-0 ${mode === 'create' ? 'md:col-span-2' : 'md:col-span-1'}`}>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Mã phiếu
                  </label>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={voucherCode}
                    placeholder="Tự sinh sau khi tạo"
                    className="erp-code h-9 w-full cursor-not-allowed rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-3 text-[13px] font-medium uppercase text-[#64748B] dark:text-[#94A3B8] shadow-2xs placeholder:font-sans placeholder:normal-case placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:outline-none"
                  />
                </div>

                <div className={`col-span-2 min-w-0 ${mode === 'create' ? 'md:col-span-4' : 'md:col-span-1'}`}>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Nhà cung cấp <span className="text-[#DC2626] dark:text-[#FCA5A5]">*</span>
                  </label>
                  <SearchableSelect
                    value={supplierId}
                    ariaLabel="Nhà cung cấp"
                    placeholder="Chọn nhà cung cấp"
                    options={SUPPLIERS.map(({ id, code, name }) => ({
                      value: id,
                      label: `${code} — ${name}`,
                      subLabel: name,
                    }))}
                    onChange={(nextValue) => setSupplierId(nextValue)}
                    disabled={isReadOnly}
                  />
                </div>

                <div className={`min-w-0 ${mode === 'create' ? 'md:col-span-2' : 'md:col-span-1'}`}>
                  <label className="block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Ngày nhập
                    <input
                      type="date"
                      readOnly={isReadOnly}
disabled={isReadOnly}
                      value={receivedDate}
                      onChange={(event) => setReceivedDate(event.target.value)}
                      className="erp-numeric mt-1.5 block h-9 w-full min-w-0 max-w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] shadow-2xs focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                    />
                  </label>
                </div>

                <div className={`min-w-0 ${mode === 'create' ? 'md:col-span-2' : 'md:col-span-1'}`}>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Mã chuyến xe
                  </label>
                  <input
                    type="text"
                    readOnly={isReadOnly}
disabled={isReadOnly}
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="VD: CX-261207-001"
                    className="erp-code h-9 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3 text-[13px] font-medium uppercase text-[#0F172A] dark:text-[#F1F5F9] shadow-2xs placeholder:font-sans placeholder:normal-case placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A] read-only:text-[#334155] dark:read-only:text-[#CBD5E1] read-only:focus:ring-0"
                  />
                </div>

                <div className={`min-w-0 ${mode === 'create' ? 'col-span-2 md:col-span-2' : 'md:col-span-1'}`}>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                    Biển số xe
                  </label>
                  <input
                    type="text"
                    readOnly={isReadOnly}
disabled={isReadOnly}
                    value={licensePlate}
                    onChange={(e) =>
                      setLicensePlate(e.target.value.toUpperCase())
                    }
                    placeholder="VD: 29C-542.19"
                    className="erp-code h-9 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3 text-[13px] font-medium uppercase text-[#0F172A] dark:text-[#F1F5F9] shadow-2xs placeholder:font-sans placeholder:normal-case placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A] read-only:text-[#334155] dark:read-only:text-[#CBD5E1] read-only:focus:ring-0"
                  />
                </div>

                {mode !== 'create' && (
                  <div className="min-w-0 md:col-span-1">
                    <span className="mb-1.5 block text-[12px] font-medium text-[#334155] dark:text-[#E2E8F0]">
                      Xác nhận chuyến xe
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={status === 'inactive'}
                      disabled={isReadOnly}
                      onClick={() =>
                        setStatus((prev) =>
                          prev === 'inactive' ? 'active' : 'inactive'
                        )
                      }
                      className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed ${
                        status === 'inactive'
                          ? 'border-[#A7F3D0] dark:border-[#059669]/45 bg-[#ECFDF5] dark:bg-[#064E3B]/40 text-[#047857] dark:text-[#6EE7B7]'
                          : 'border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]'
                      }`}
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          status === 'inactive' ? 'bg-[#059669]' : 'bg-[#CBD5E1] dark:bg-[#334466]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white dark:bg-[#131C2E] shadow-xs transition-transform ${
                            status === 'inactive'
                              ? 'translate-x-4.5'
                              : 'translate-x-1'
                          }`}
                        />
                      </span>
                      <span className="whitespace-nowrap">
                        Hoàn thành
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </section>

            <div className="grid shrink-0 grid-cols-3 gap-x-1 gap-y-1.5 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-2 md:grid-cols-6 md:gap-2 md:px-6 md:py-3">
              {summaryCards.map(({ label, value, highlighted }) => (
                <div
                  key={label}
                  className={`min-w-0 rounded-md px-1 py-0.5 text-center md:rounded-xl md:border md:px-3 md:py-2 md:shadow-xs ${highlighted ? 'border-[#BFDBFE] dark:border-[#2563EB]/45 bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#1D4ED8] dark:text-[#93C5FD]' : 'border-[#E2E8F0] dark:border-[#26334D] text-[#0F172A] dark:text-[#F1F5F9] md:bg-white dark:md:bg-[#131C2E]'}`}
                >
                  <div className={`text-[10px] font-semibold uppercase tracking-wide sm:text-[11px] ${highlighted ? 'text-[#1D4ED8] dark:text-[#93C5FD]' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                    {label}
                  </div>
                  <div className="erp-numeric mt-0.5 text-[13.5px] font-bold sm:text-[16px]">{value}</div>
                </div>
              ))}
            </div>

            <div
              role="tablist"
              aria-label="Chi tiết chuyến xe"
              className="flex shrink-0 flex-wrap gap-x-4 border-b border-[#E2E8F0] dark:border-[#26334D] px-4 sm:gap-x-6 sm:px-6"
            >
              {shipmentTabs.map(({ id, label }, index) => (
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
                    const nextIndex = {
                      ArrowLeft: 1 - index,
                      ArrowRight: 1 - index,
                      Home: 0,
                      End: 1,
                    }[event.key];
                    if (nextIndex === undefined) return;
                    event.preventDefault();
                    const nextTab = shipmentTabs[nextIndex].id;
                    setActiveTab(nextTab);
                    document.getElementById(`${tabId}-tab-${nextTab}`)?.focus();
                  }}
                  className="min-h-11 cursor-pointer border-b-2 border-transparent px-1 text-left text-[12.5px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#1D4ED8] dark:hover:text-[#93C5FD] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] dark:focus-visible:outline-[#60A5FA] aria-selected:border-[#2563EB] dark:aria-selected:border-[#60A5FA] aria-selected:text-[#1D4ED8] dark:aria-selected:text-[#93C5FD]"
                >
                  {label}
                  {id === 'items' && (
                    <span className="ml-1.5 inline-block rounded-full bg-[#F1F5F9] dark:bg-[#1B263B] px-2 py-0.5 text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                      {items.length} dòng
                    </span>
                  )}
                </button>
              ))}
            </div>

            <section
              id={`${tabId}-panel-items`}
              role="tabpanel"
              aria-labelledby={`${tabId}-tab-items`}
              hidden={activeTab !== 'items'}
              onInvalid={() => setActiveTab('items')}
              tabIndex={0}
              className="min-h-0 flex-1 flex-col px-4 py-3.5 sm:px-6 sm:py-4 [&:not([hidden])]:flex"
            >
              {/* Mobile Goods Card List */}
              <div className="min-h-0 space-y-2.5 overflow-y-auto overscroll-contain md:hidden">
                {items.length === 0 ? (
                  emptyGoodsArea
                ) : (
                  items.map((item) => {
                    const lineAmount =
                      (Number(item.quantity) || 0) *
                      (Number(item.importPrice) || 0);

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {item.name}
                            </div>
                            <span className="erp-code text-[11.5px] font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                              {item.code} · {getProductUnit(item.productId)}
                            </span>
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
                              Mã user nhập
                            </label>
                            <input
                              type="text"
                              readOnly={isReadOnly}
disabled={isReadOnly}
                              value={item.userCode}
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'userCode',
                                  e.target.value
                                )
                              }
                              placeholder={isReadOnly ? '-' : 'Mã nội bộ...'}
                              className="erp-code h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-[12px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                              Số lượng ({getProductUnit(item.productId)})
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="any"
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
                              Giá nhập
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              readOnly={isReadOnly}
disabled={isReadOnly}
                              value={!isReadOnly && item.importPrice === 0 ? '' : formatNumber(item.importPrice)}
                              placeholder="0"
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'importPrice',
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                            />
                          </div>
                          {!usesTotalWaste && (
                            <div>
                              <label className="mb-0.5 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                SL rác hủy
                              </label>
                              <input
                                type="number"
                                min={0}
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                value={!isReadOnly && item.wasteQty === 0 ? '' : item.wasteQty}
                                placeholder="0"
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'wasteQty',
                                    e.target.value
                                  )
                                }
                                className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                              />
                            </div>
                          )}
                        </div>

                        <div className="mt-2">
                          <label className="mb-0.5 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                            Ghi chú
                          </label>
                          <input
                            type="text"
                            readOnly={isReadOnly}
disabled={isReadOnly}
                            value={item.note ?? ''}
                            onChange={(e) =>
                              updateItemField(item.id, 'note', e.target.value)
                            }
                            placeholder={isReadOnly ? '-' : 'Nhập ghi chú...'}
                            className="h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-[12px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                          />
                        </div>

                        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#F8FAFC] dark:bg-[#1B263B] px-2.5 py-1.5 text-[12px]">
                          <span className="text-[#64748B] dark:text-[#94A3B8]">Thành tiền</span>
                          <span className="erp-numeric font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {formatNumber(lineAmount)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Goods Table */}
              <div className="hidden min-h-0 overflow-auto overscroll-contain rounded-xl border border-[#E2E8F0] dark:border-[#26334D] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                <table className="w-full min-w-[1060px] border-collapse text-left">
                  <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    <tr>
                      <th className="min-w-[200px] whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Tên hàng
                      </th>
                      <th className="w-20 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-center">
                        Đơn vị
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Mã user nhập
                      </th>
                      <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Số lượng
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Giá nhập
                      </th>
                      <th className="min-w-[160px] whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Ghi chú
                      </th>
                      {!usesTotalWaste && (
                        <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                          SL rác hủy
                        </th>
                      )}
                      <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Thành tiền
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
                          colSpan={(isReadOnly ? 8 : 9) - Number(usesTotalWaste)}
                          className="p-0"
                        >
                          {emptyGoodsArea}
                        </td>
                      </tr>
                    ) : (
                      items.map((item, idx) => {
                        const lineAmount =
                          (Number(item.quantity) || 0) *
                          (Number(item.importPrice) || 0);

                        return (
                          <tr
                            key={item.id}
                            className="bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                          >
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5">
                              <div className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                                {item.name}
                              </div>
                              <div className="erp-code mt-0.5 text-[11.5px] font-medium text-[#1C3D7E] dark:text-[#93C5FD]">
                                {item.code}
                              </div>
                            </td>
                            <td className="whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-center text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                              {getProductUnit(item.productId)}
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                data-grid-col="userCode"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'userCode', idx)
                                }
                                value={item.userCode}
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'userCode',
                                    e.target.value
                                  )
                                }
                                placeholder={isReadOnly ? '-' : 'Mã nội bộ...'}
                                className="erp-code h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-[12px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:font-sans placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                data-grid-col="quantity"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'quantity', idx)
                                }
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
                                data-grid-col="importPrice"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'importPrice', idx)
                                }
                                value={!isReadOnly && item.importPrice === 0 ? '' : formatNumber(item.importPrice)}
                                placeholder="0"
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'importPrice',
                                    e.target.value.replace(/\D/g, '')
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                data-grid-col="note"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'note', idx)
                                }
                                value={item.note ?? ''}
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'note',
                                    e.target.value
                                  )
                                }
                                placeholder={isReadOnly ? '-' : 'Ghi chú...'}
                                className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            {!usesTotalWaste && (
                              <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                                <input
                                  type="number"
                                  min={0}
                                  readOnly={isReadOnly}
disabled={isReadOnly}
                                  data-grid-col="wasteQty"
                                  data-grid-row={idx}
                                  onKeyDown={(e) =>
                                    handleCellKeyDown(e, 'wasteQty', idx)
                                  }
                                  value={!isReadOnly && item.wasteQty === 0 ? '' : item.wasteQty}
                                  placeholder="0"
                                  onChange={(e) =>
                                    updateItemField(
                                      item.id,
                                      'wasteQty',
                                      e.target.value
                                    )
                                  }
                                  className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                                />
                              </td>
                            )}
                            <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {formatNumber(lineAmount)}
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
                  {addGoodsButton}
                </div>
              )}
            </section>

            <section
              id={`${tabId}-panel-expenses`}
              role="tabpanel"
              aria-labelledby={`${tabId}-tab-expenses`}
              hidden={activeTab !== 'expenses'}
              onInvalid={() => setActiveTab('expenses')}
              tabIndex={0}
              className="min-h-0 flex-1 flex-col px-4 py-3.5 sm:px-6 sm:py-4 [&:not([hidden])]:flex"
            >
              {/* Mobile Expense Card List */}
              <div className="min-h-0 space-y-2.5 overflow-y-auto overscroll-contain md:hidden">
                {expenses.length === 0 ? (
                  emptyExpensesArea
                ) : (
                  expenses.map((exp) => {
                    const lineTotal =
                      (Number(exp.quantity) || 0) *
                      (Number(exp.unitPrice) || 0);
                    return (
                      <div
                        key={exp.id}
                        className="rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            readOnly={isReadOnly}
disabled={isReadOnly}
                            value={exp.name}
                            onChange={(e) =>
                              updateExpenseField(exp.id, 'name', e.target.value)
                            }
                            placeholder="Nhập tên chi phí..."
                            className="h-8 flex-1 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2.5 text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                          />
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => removeExpenseRow(exp.id)}
                              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/50 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                              title="Xóa chi phí"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-3 items-end gap-2">
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                              Số lượng
                            </label>
                            <input
                              type="number"
                              min={0}
                              readOnly={isReadOnly}
disabled={isReadOnly}
                              value={!isReadOnly && exp.quantity === 0 ? '' : exp.quantity}
                              placeholder="0"
                              onChange={(e) =>
                                updateExpenseField(
                                  exp.id,
                                  'quantity',
                                  e.target.value
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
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
                              value={!isReadOnly && exp.unitPrice === 0 ? '' : formatNumber(exp.unitPrice)}
                              placeholder="0"
                              onChange={(e) =>
                                updateExpenseField(
                                  exp.id,
                                  'unitPrice',
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                            />
                          </div>
                          <div className="pb-1 text-right">
                            <div className="text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                              Thành tiền
                            </div>
                            <div className="erp-numeric text-[13px] font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                              {formatNumber(lineTotal)}
                            </div>
                          </div>
                        </div>
                        <input
                          type="text"
                          readOnly={isReadOnly}
                          disabled={isReadOnly}
                          value={exp.note ?? ''}
                          onChange={(e) =>
                            updateExpenseField(exp.id, 'note', e.target.value)
                          }
                          placeholder={isReadOnly ? '-' : 'Ghi chú...'}
                          className="mt-2 h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/60 dark:bg-[#1B263B]/60 px-2.5 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none read-only:bg-[#F8FAFC] dark:read-only:bg-[#0F172A]"
                        />
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Expense Table */}
              <div className="hidden min-h-0 overflow-auto overscroll-contain rounded-xl border border-[#E2E8F0] dark:border-[#26334D] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                    <tr>
                      <th className="border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Tên chi phí
                      </th>
                      <th className="w-36 border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Số lượng
                      </th>
                      <th className="w-40 border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Đơn giá
                      </th>
                      <th className="w-44 border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5 text-right">
                        Thành tiền
                      </th>
                      <th className="min-w-[160px] border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-2.5">
                        Ghi chú
                      </th>
                      {!isReadOnly && (
                        <th className="w-11 px-2 py-2.5 text-center">Xóa</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
                    {expenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isReadOnly ? 5 : 6}
                          className="p-0"
                        >
                          {emptyExpensesArea}
                        </td>
                      </tr>
                    ) : (
                      expenses.map((exp) => {
                        const lineTotal =
                          (Number(exp.quantity) || 0) *
                          (Number(exp.unitPrice) || 0);
                        return (
                          <tr
                            key={exp.id}
                            className="bg-white dark:bg-[#131C2E] transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]"
                          >
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                value={exp.name}
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'name',
                                    e.target.value
                                  )
                                }
                                placeholder="Nhập tên chi phí..."
                                className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="number"
                                min={0}
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                value={!isReadOnly && exp.quantity === 0 ? '' : exp.quantity}
                                placeholder="0"
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'quantity',
                                    e.target.value
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                readOnly={isReadOnly}
disabled={isReadOnly}
                                value={!isReadOnly && exp.unitPrice === 0 ? '' : formatNumber(exp.unitPrice)}
                                placeholder="0"
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'unitPrice',
                                    e.target.value.replace(/\D/g, '')
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="erp-numeric border-r border-[#F1F5F9] dark:border-[#1E293B] px-3 py-1.5 text-right font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                              {formatNumber(lineTotal)}
                            </td>
                            <td className="border-r border-[#F1F5F9] dark:border-[#1E293B] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
                                disabled={isReadOnly}
                                value={exp.note ?? ''}
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'note',
                                    e.target.value
                                  )
                                }
                                placeholder={isReadOnly ? '-' : 'Nhập ghi chú...'}
                                className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] hover:border-[#E2E8F0] dark:hover:border-[#26334D] focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            {!isReadOnly && (
                              <td className="px-2 py-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeExpenseRow(exp.id)}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/50 hover:text-[#DC2626] dark:hover:text-[#FCA5A5]"
                                  title="Xóa chi phí"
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
              {!isReadOnly && expenses.length > 0 && (
                <div className="mt-auto flex shrink-0 justify-end pt-3">
                  {addExpenseButton}
                </div>
              )}
            </section>
          </div>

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
                  placeholder="Nhập ghi chú chuyến xe"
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
                    className="h-9.5 flex-[2] cursor-pointer rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] sm:min-w-[148px] sm:flex-initial sm:px-5"
                  >
                    {mode === 'create' ? 'Lưu chuyến xe' : 'Cập nhật'}
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>

      <CatalogPickerModal
        isOpen={isCatalogOpen}
        products={usesTotalWaste ? PRODUCT_CATALOG : goodsCatalog}
        existingItems={items}
        allowRemoveExisting={mode === 'create'}
        onClose={() => setIsCatalogOpen(false)}
        usesTotalWaste={usesTotalWaste}
        onConfirm={mode === 'create' ? setItems : handleAddCatalogItems}
      />

      <ExpensePickerModal
        isOpen={isExpensePickerOpen}
        onClose={() => setIsExpensePickerOpen(false)}
        onConfirm={handleAddPickedExpenses}
      />
    </>
  );
};
