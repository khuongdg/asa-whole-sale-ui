import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  Plus,
  Trash2,
  Truck,
  Wand2,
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
import {
  calcItemDiscrepancy,
  calcShipmentTotals,
  formatCurrency,
  formatNumber,
  generateShipmentCode,
} from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';
import { CatalogPickerModal } from './CatalogPickerModal';

interface ShipmentDrawerProps {
  isOpen: boolean;
  mode: 'create' | 'view' | 'edit';
  shipment: Shipment | null;
  existingCount: number;
  onClose: () => void;
  onSave: (shipmentData: Shipment, isNew: boolean) => void;
}

const STATUS_BADGE: Record<
  ShipmentStatus,
  { label: string; className: string }
> = {
  active: {
    label: 'Hoạt động',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  },
  inactive: {
    label: 'Không hoạt động',
    className: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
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
  onClose,
  onSave,
}) => {
  const [supplierId, setSupplierId] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<ShipmentStatus>('active');
  const [items, setItems] = useState<ShipmentItem[]>([]);
  const [expenses, setExpenses] = useState<ShipmentExpense[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<(typeof shipmentTabs)[number]['id']>('items');
  const tabId = useId();

  const isReadOnly = mode === 'view';
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setActiveTab('items');
    if ((mode === 'edit' || mode === 'view') && shipment) {
      setSupplierId(shipment.supplierId);
      setLicensePlate(shipment.licensePlate);
      setCode(shipment.code);
      setStatus(shipment.status);
      setItems(shipment.items.map((it) => ({ ...it })));
      setExpenses(shipment.expenses.map((ex) => ({ ...ex })));
    } else {
      setSupplierId(SUPPLIERS[0]?.id ?? '');
      setLicensePlate('');
      setCode(generateShipmentCode(existingCount));
      setStatus('active');
      setItems([]);
      setExpenses([
        {
          id: `exp-${Date.now()}`,
          name: 'Chi phí bốc xếp tại kho',
          quantity: 1,
          unitPrice: 0,
        },
      ]);
    }
  }, [isOpen, mode, shipment, existingCount]);

  useEffect(() => {
    if (!isOpen || isCatalogOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCatalogOpen, onClose]);

  const totals = useMemo(
    () => calcShipmentTotals(items, expenses),
    [items, expenses]
  );

  if (!isOpen) return null;

  const handleAutoGenerateCode = () => {
    const rand = String(Math.floor(100 + Math.random() * 900));
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    setCode(`CX-${yy}${mm}${dd}-${rand}`);
  };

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
    field: 'userCode' | 'quantity' | 'importPrice' | 'soldQty' | 'wasteQty',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (field === 'userCode') {
          return { ...item, userCode: value.toUpperCase() };
        }
        return { ...item, [field]: Math.max(0, Number(value) || 0) };
      })
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const addExpenseRow = () => {
    setExpenses((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const updateExpenseField = (
    id: string,
    field: 'name' | 'quantity' | 'unitPrice',
    value: string
  ) => {
    setExpenses((prev) =>
      prev.map((exp) => {
        if (exp.id !== id) return exp;
        if (field === 'name') return { ...exp, name: value };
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      setErrorMsg('Vui lòng chọn Nhà cung cấp.');
      return;
    }
    if (items.length === 0) {
      setActiveTab('items');
      setErrorMsg('Vui lòng thêm ít nhất 1 mặt hàng vào chuyến xe.');
      return;
    }

    const supplier = SUPPLIERS.find((s) => s.id === supplierId);
    const today = new Date().toISOString().slice(0, 10);

    const payload: Shipment = {
      id: mode === 'edit' && shipment ? shipment.id : `shp-${Date.now()}`,
      code: code.trim().toUpperCase(),
      licensePlate: licensePlate.trim().toUpperCase(),
      supplierId,
      supplierName: supplier?.name ?? 'Nhà cung cấp',
      createdAt: mode === 'edit' && shipment ? shipment.createdAt : today,
      status,
      items,
      expenses: expenses.filter(
        (ex) => ex.name.trim() !== '' || ex.unitPrice > 0
      ),
    };

    onSave(payload, mode === 'create');
  };

  const badge = STATUS_BADGE[status];

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-center justify-center overscroll-contain bg-[#0F172A]/40 p-2 backdrop-blur-[2px] transition-opacity sm:p-5"
        onClick={onClose}
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="animate-modal-in flex max-h-[94vh] w-full max-w-[1360px] flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl sm:max-h-[92vh]"
        >
          {/* Fixed Drawer Header */}
          <div className="flex shrink-0 flex-col gap-2.5 border-b border-[#E2E8F0] bg-white px-4 py-3 sm:h-14 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB] ring-1 ring-[#BFDBFE]/60">
                  <Truck className="h-4 w-4" />
                </div>
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                  <h2 className="truncate text-[14px] font-semibold tracking-tight text-[#0F172A] sm:text-[16px]">
                    {mode === 'create'
                      ? 'Tạo chuyến xe mới'
                      : `Chi tiết · ${shipment?.code}`}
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
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] sm:hidden"
                title="Đóng (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {!isReadOnly && (
                <div className="relative flex-1 sm:flex-initial">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ShipmentStatus)}
                    aria-label="Trạng thái chuyến xe"
                    className="h-8 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-3 pr-8 text-[12px] font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] focus:border-[#2563EB] focus:bg-white focus:outline-none sm:w-auto"
                  >
                    <option value="active">Trạng thái: Hoạt động</option>
                    <option value="inactive">Trạng thái: Không hoạt động</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                </div>
              )}
              <button
                type="button"
                onClick={onClose}
                className="hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] sm:flex"
                title="Đóng (Esc)"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Validation Error Banner */}
          {errorMsg && (
            <div className="flex shrink-0 items-center gap-2 border-b border-[#FECACA] bg-[#FEF2F2] px-6 py-2.5 text-[12.5px] font-medium text-[#B91C1C]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Scrollable form body */}
          <div className="flex-1 overflow-y-auto overscroll-contain bg-white">
            <section className="border-b border-[#E2E8F0] bg-[#F8FAFC]/70 px-4 py-3.5 sm:px-6 sm:py-4">
              <h3 className="mb-3 text-[12.5px] font-bold uppercase tracking-wider text-[#0F172A]">
                Thông tin chung
              </h3>

              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12">
                <div className="md:col-span-5">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                    Nhà cung cấp <span className="text-[#DC2626]">*</span>
                  </label>
                  <div className="relative">
                    <select
                      disabled={isReadOnly}
                      value={supplierId}
                      onChange={(e) => setSupplierId(e.target.value)}
                      className="h-9 w-full appearance-none rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-[13px] text-[#0F172A] shadow-2xs transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:cursor-default disabled:bg-[#F8FAFC] disabled:text-[#334155]"
                    >
                      <option value="">-- Chọn nhà cung cấp --</option>
                      {SUPPLIERS.map((sup) => (
                        <option key={sup.id} value={sup.id}>
                          {sup.code} — {sup.name}
                        </option>
                      ))}
                    </select>
                    {!isReadOnly && (
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    )}
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                    Biển số xe
                  </label>
                  <input
                    type="text"
                    readOnly={isReadOnly}
                    value={licensePlate}
                    onChange={(e) =>
                      setLicensePlate(e.target.value.toUpperCase())
                    }
                    placeholder="VD: 29C-542.19"
                    className="erp-code h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium uppercase text-[#0F172A] shadow-2xs placeholder:font-sans placeholder:normal-case placeholder:text-[#94A3B8] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] read-only:text-[#334155] read-only:focus:ring-0"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="mb-1.5 block text-[12px] font-medium text-[#334155]">
                    Mã chuyến xe
                  </label>
                  <div className="flex rounded-lg shadow-2xs">
                    <input
                      type="text"
                      readOnly={isReadOnly}
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="VD: CX-261207-001"
                      className={`erp-code h-9 flex-1 border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium uppercase text-[#0F172A] transition-all focus:z-10 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-[#F8FAFC] read-only:text-[#334155] read-only:focus:ring-0 ${
                        isReadOnly ? 'rounded-lg' : 'rounded-l-lg border-r-0'
                      }`}
                    />
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={handleAutoGenerateCode}
                        className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-r-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[12px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        title="Tự động sinh mã chuyến xe mới"
                      >
                        <Wand2 className="h-3.5 w-3.5 text-[#2563EB]" />
                        Tự sinh mã
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <div
              role="tablist"
              aria-label="Chi tiết chuyến xe"
              className="flex flex-wrap gap-x-4 border-b border-[#E2E8F0] px-4 sm:gap-x-6 sm:px-6"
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
                  className="min-h-11 cursor-pointer border-b-2 border-transparent px-1 text-left text-[12.5px] font-semibold text-[#475569] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2563EB] aria-selected:border-[#2563EB] aria-selected:text-[#1D4ED8]"
                >
                  {label}
                  {id === 'items' && (
                    <span className="ml-1.5 inline-block rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] text-[#475569]">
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
              className="px-4 py-3.5 sm:px-6 sm:py-4"
            >
              <div className="flex justify-end not-empty:mb-3">
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => setIsCatalogOpen(true)}
                    className="flex h-8 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-3 text-[12.5px] font-semibold text-[#1D4ED8] transition-all hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm hàng hóa
                  </button>
                )}
              </div>

              {/* Mobile Goods Card List */}
              <div className="space-y-2.5 md:hidden">
                {items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC]/50 px-4 py-8 text-center text-[13px] text-[#64748B]">
                    Chưa có hàng hóa nào.{' '}
                    {!isReadOnly && (
                      <button
                        type="button"
                        onClick={() => setIsCatalogOpen(true)}
                        className="cursor-pointer font-semibold text-[#2563EB] underline-offset-2 hover:underline"
                      >
                        + Thêm hàng hóa
                      </button>
                    )}
                  </div>
                ) : (
                  items.map((item) => {
                    const diff = calcItemDiscrepancy(item);
                    const netQty = Math.max(
                      0,
                      (Number(item.quantity) || 0) -
                        (Number(item.wasteQty) || 0)
                    );
                    const lineAmount = netQty * (Number(item.importPrice) || 0);

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="erp-code text-[11.5px] font-semibold text-[#1C3D7E]">
                              {item.code}
                            </span>
                            <div className="text-[13px] font-semibold text-[#0F172A]">
                              {item.name}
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
                              Mã user nhập
                            </label>
                            <input
                              type="text"
                              readOnly={isReadOnly}
                              value={item.userCode}
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'userCode',
                                  e.target.value
                                )
                              }
                              placeholder={isReadOnly ? '-' : 'Mã nội bộ...'}
                              className="erp-code h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-[12px] text-[#0F172A] read-only:bg-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B]">
                              Số lượng (kg)
                            </label>
                            <input
                              type="number"
                              min={0}
                              readOnly={isReadOnly}
                              value={item.quantity}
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
                              Giá nhập (₫)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              readOnly={isReadOnly}
                              value={formatNumber(item.importPrice)}
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'importPrice',
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] read-only:bg-[#F8FAFC]"
                            />
                          </div>
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B]">
                              SL rác hủy
                            </label>
                            <input
                              type="number"
                              min={0}
                              readOnly={isReadOnly}
                              value={item.wasteQty}
                              onChange={(e) =>
                                updateItemField(
                                  item.id,
                                  'wasteQty',
                                  e.target.value
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] read-only:bg-[#F8FAFC]"
                            />
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-[12px]">
                          <span className="text-[#64748B]">
                            Đã bán:{' '}
                            <strong className="erp-numeric text-[#334155]">
                              {formatNumber(item.soldQty)}
                            </strong>{' '}
                            · Lệch:{' '}
                            <strong className="erp-numeric text-[#0F172A]">
                              {diff === 0 ? '-' : formatNumber(diff)}
                            </strong>
                          </span>
                          <span className="erp-numeric font-bold text-[#0F172A]">
                            {formatCurrency(lineAmount)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Goods Table */}
              <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                <table className="w-full min-w-[1140px] border-collapse text-left">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                        Mã hàng
                      </th>
                      <th className="min-w-[190px] whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                        Tên hàng
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5">
                        Mã user nhập
                      </th>
                      <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Số lượng (kg)
                      </th>
                      <th className="w-32 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Giá nhập (₫)
                      </th>
                      <th className="w-24 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        SL đã bán
                      </th>
                      <th className="w-24 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-center">
                        Chênh lệch
                      </th>
                      <th className="w-28 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        SL rác hủy
                      </th>
                      <th className="w-36 whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right">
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
                          colSpan={isReadOnly ? 9 : 10}
                          className="bg-[#F8FAFC]/50 py-10 text-center text-[#64748B]"
                        >
                          Chưa có hàng hóa nào.
                        </td>
                      </tr>
                    ) : (
                      items.map((item, idx) => {
                        const diff = calcItemDiscrepancy(item);
                        const netQty = Math.max(
                          0,
                          (Number(item.quantity) || 0) -
                            (Number(item.wasteQty) || 0)
                        );
                        const lineAmount =
                          netQty * (Number(item.importPrice) || 0);

                        return (
                          <tr
                            key={item.id}
                            className="bg-white transition-colors hover:bg-[#F8FAFC]"
                          >
                            <td className="erp-code whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-[12px] font-medium text-[#1C3D7E]">
                              {item.code}
                            </td>
                            <td className="border-r border-[#F1F5F9] px-3 py-1.5 font-medium text-[#0F172A]">
                              {item.name}
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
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
                                className="erp-code h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[12px] text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="number"
                                min={0}
                                readOnly={isReadOnly}
                                data-grid-col="quantity"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'quantity', idx)
                                }
                                value={item.quantity}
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
                                data-grid-col="importPrice"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'importPrice', idx)
                                }
                                value={formatNumber(item.importPrice)}
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'importPrice',
                                    e.target.value.replace(/\D/g, '')
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="number"
                                min={0}
                                readOnly={isReadOnly}
                                data-grid-col="soldQty"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'soldQty', idx)
                                }
                                value={item.soldQty}
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'soldQty',
                                    e.target.value
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-transparent bg-[#F8FAFC] px-2 text-right text-[13px] text-[#475569] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:bg-transparent read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td
                              className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-1.5 text-center text-[13px] font-medium text-[#0F172A]"
                              title="Chênh lệch = Số lượng - SL đã bán - SL rác hủy"
                            >
                              {diff === 0 ? (
                                <span className="text-[#94A3B8]">-</span>
                              ) : (
                                formatNumber(diff)
                              )}
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="number"
                                min={0}
                                readOnly={isReadOnly}
                                data-grid-col="wasteQty"
                                data-grid-row={idx}
                                onKeyDown={(e) =>
                                  handleCellKeyDown(e, 'wasteQty', idx)
                                }
                                value={item.wasteQty}
                                onChange={(e) =>
                                  updateItemField(
                                    item.id,
                                    'wasteQty',
                                    e.target.value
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
                          colSpan={8}
                          className="border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[11.5px] font-bold uppercase tracking-wider text-[#475569]"
                        >
                          TỔNG TIỀN HÀNG (SAU TRỪ RÁC HỦY)
                        </td>
                        <td className="erp-numeric whitespace-nowrap border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[14px] font-bold text-[#0F172A]">
                          {formatCurrency(totals.goodsAmount)}
                        </td>
                        {!isReadOnly && <td />}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </section>

            <section
              id={`${tabId}-panel-expenses`}
              role="tabpanel"
              aria-labelledby={`${tabId}-tab-expenses`}
              hidden={activeTab !== 'expenses'}
              onInvalid={() => setActiveTab('expenses')}
              tabIndex={0}
              className="px-4 py-3.5 sm:px-6 sm:py-4"
            >
              <div className="flex justify-end not-empty:mb-3">
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={addExpenseRow}
                    className="flex h-7.5 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium text-[#334155] shadow-2xs transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm chi phí
                  </button>
                )}
              </div>

              {/* Mobile Expense Card List */}
              <div className="space-y-2.5 md:hidden">
                {expenses.length === 0 ? (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/50 px-4 py-5 text-center text-[12.5px] text-[#64748B]">
                    Chưa có chi phí phát sinh.
                  </div>
                ) : (
                  expenses.map((exp) => {
                    const lineTotal =
                      (Number(exp.quantity) || 0) *
                      (Number(exp.unitPrice) || 0);
                    return (
                      <div
                        key={exp.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            readOnly={isReadOnly}
                            value={exp.name}
                            onChange={(e) =>
                              updateExpenseField(exp.id, 'name', e.target.value)
                            }
                            placeholder="Nhập tên chi phí..."
                            className="h-8 flex-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[13px] font-medium text-[#0F172A] read-only:bg-[#F8FAFC]"
                          />
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() => removeExpenseRow(exp.id)}
                              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                              title="Xóa chi phí"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="mt-2 grid grid-cols-3 items-end gap-2">
                          <div>
                            <label className="mb-0.5 block text-[11px] font-medium text-[#64748B]">
                              SL / Klg
                            </label>
                            <input
                              type="number"
                              min={0}
                              readOnly={isReadOnly}
                              value={exp.quantity}
                              onChange={(e) =>
                                updateExpenseField(
                                  exp.id,
                                  'quantity',
                                  e.target.value
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] read-only:bg-[#F8FAFC]"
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
                              value={formatNumber(exp.unitPrice)}
                              onChange={(e) =>
                                updateExpenseField(
                                  exp.id,
                                  'unitPrice',
                                  e.target.value.replace(/\D/g, '')
                                )
                              }
                              className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] read-only:bg-[#F8FAFC]"
                            />
                          </div>
                          <div className="pb-1 text-right">
                            <div className="text-[10.5px] font-medium text-[#64748B]">
                              Thành tiền
                            </div>
                            <div className="erp-numeric text-[13px] font-bold text-[#0F172A]">
                              {formatCurrency(lineTotal)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Desktop Expense Table */}
              <div className="hidden overflow-x-auto rounded-xl border border-[#E2E8F0] shadow-[0_1px_2px_rgba(15,23,42,0.03)] md:block">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <tr>
                      <th className="border-r border-[#F1F5F9] px-3 py-2.5">
                        Tên chi phí
                      </th>
                      <th className="w-36 border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Số lượng / Klg
                      </th>
                      <th className="w-40 border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Đơn giá (₫)
                      </th>
                      <th className="w-44 border-r border-[#F1F5F9] px-3 py-2.5 text-right">
                        Thành tiền (₫)
                      </th>
                      {!isReadOnly && (
                        <th className="w-11 px-2 py-2.5 text-center">Xóa</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                    {expenses.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isReadOnly ? 4 : 5}
                          className="py-5 text-center text-[12.5px] text-[#64748B]"
                        >
                          Chưa có chi phí phát sinh.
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
                            className="bg-white transition-colors hover:bg-[#F8FAFC]"
                          >
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="text"
                                readOnly={isReadOnly}
                                value={exp.name}
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'name',
                                    e.target.value
                                  )
                                }
                                placeholder="Nhập tên chi phí..."
                                className="h-7 w-full rounded-md border border-transparent bg-transparent px-2 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#E2E8F0] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:hover:border-transparent read-only:focus:border-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="number"
                                min={0}
                                readOnly={isReadOnly}
                                value={exp.quantity}
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'quantity',
                                    e.target.value
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="border-r border-[#F1F5F9] p-1">
                              <input
                                type="text"
                                inputMode="numeric"
                                readOnly={isReadOnly}
                                value={formatNumber(exp.unitPrice)}
                                onChange={(e) =>
                                  updateExpenseField(
                                    exp.id,
                                    'unitPrice',
                                    e.target.value.replace(/\D/g, '')
                                  )
                                }
                                className="erp-numeric h-7 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] transition-all focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 read-only:border-transparent read-only:bg-transparent read-only:focus:ring-0"
                              />
                            </td>
                            <td className="erp-numeric border-r border-[#F1F5F9] px-3 py-1.5 text-right font-medium text-[#0F172A]">
                              {formatCurrency(lineTotal)}
                            </td>
                            {!isReadOnly && (
                              <td className="px-2 py-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => removeExpenseRow(exp.id)}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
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
                  <tfoot>
                    <tr className="border-t border-[#E2E8F0] bg-[#F8FAFC]">
                      <td
                        colSpan={3}
                        className="border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[11.5px] font-bold uppercase tracking-wider text-[#475569]"
                      >
                        TỔNG CHI PHÍ CHUYẾN XE
                      </td>
                      <td className="erp-numeric border-r border-[#F1F5F9] px-3 py-2.5 text-right text-[14px] font-bold text-[#0F172A]">
                        {formatCurrency(totals.totalExpenses)}
                      </td>
                      {!isReadOnly && <td />}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>

          {/* PHẦN 4: THANH TỔNG KẾT CỐ ĐỊNH DẠNG CARD & HÀNH ĐỘNG */}
          <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 sm:gap-3 sm:px-6 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid flex-1 grid-cols-3 gap-2 sm:gap-3">
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-2 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] sm:text-[11px]">
                  Tổng KL
                </div>
                <div className="erp-numeric mt-0.5 text-[13.5px] font-bold text-[#0F172A] sm:text-[16px]">
                  {formatNumber(totals.totalWeight)}{' '}
                  <span className="text-[11px] font-normal text-[#64748B] sm:text-[12px]">
                    kg
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-2 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] sm:text-[11px]">
                  Rác hủy
                </div>
                <div className="erp-numeric mt-0.5 text-[13.5px] font-bold text-[#0F172A] sm:text-[16px]">
                  {formatNumber(totals.totalWaste)}{' '}
                  <span className="text-[11px] font-normal text-[#64748B] sm:text-[12px]">
                    kg
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/60 px-2 py-2 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8] sm:text-[11px]">
                  Trả NCC
                </div>
                <div className="erp-numeric mt-0.5 truncate text-[13.5px] font-bold tracking-tight text-[#2563EB] sm:text-[17px]">
                  {formatCurrency(totals.totalPayment)}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-2.5 lg:pl-2">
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
        products={PRODUCT_CATALOG}
        existingItems={items}
        allowRemoveExisting={mode === 'create'}
        onClose={() => setIsCatalogOpen(false)}
        onConfirm={mode === 'create' ? setItems : handleAddCatalogItems}
      />
    </>
  );
};
