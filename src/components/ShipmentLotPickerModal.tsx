import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, PackageSearch, Search, X } from 'lucide-react';
import { SalesOrderItem, Shipment } from '../types';
import { getProductUnit } from '../utils/productUnits';
import { formatDate, formatNumber } from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';

type LotInputs = Pick<SalesOrderItem, 'quantity' | 'unitPrice'>;

interface AvailableLot {
  lotKey: string;
  shipmentId: string;
  shipmentCode: string;
  shipmentDate: string;
  supplierName: string;
  shipmentItemId: string;
  productId: string;
  productCode: string;
  productName: string;
  remainingQty: number | null;
}

interface ShipmentLotPickerModalProps {
  isOpen: boolean;
  shipments: Shipment[];
  existingItemsInOrder: SalesOrderItem[];
  savedItemsInOrder?: SalesOrderItem[];
  onClose: () => void;
  onConfirm: (selectedItems: SalesOrderItem[]) => void;
}

function getLotKey(shipmentId: string, shipmentItemId: string): string {
  return `${shipmentId}__${shipmentItemId}`;
}

export const ShipmentLotPickerModal: React.FC<ShipmentLotPickerModalProps> = ({
  isOpen,
  shipments,
  existingItemsInOrder,
  savedItemsInOrder,
  onClose,
  onConfirm,
}) => {
  const [search, setSearch] = useState('');
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [draftInputs, setDraftInputs] = useState<Record<string, Partial<LotInputs>>>({});
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const searchInputRef = useRef<HTMLInputElement>(null);
  useBodyScrollLock(isOpen);

  const existingKeys = useMemo(
    () => new Set(existingItemsInOrder.map((item) => getLotKey(item.shipmentId, item.shipmentItemId))),
    [existingItemsInOrder]
  );

  const availableLots = useMemo<AvailableLot[]>(() => {
    const lots: AvailableLot[] = [];
    shipments.forEach((shp) => {
      shp.items.forEach((item) => {
        if (item.isWaste) return;
        const remaining = Math.max(
          0,
          item.quantity - item.wasteQty - item.soldQty
        );
        const lotKey = getLotKey(shp.id, item.id);
        if (remaining > 0 || existingKeys.has(lotKey)) {
          lots.push({
            lotKey,
            shipmentId: shp.id,
            shipmentCode: shp.code,
            shipmentDate: shp.createdAt,
            supplierName: shp.supplierName,
            shipmentItemId: item.id,
            productId: item.productId,
            productCode: item.code,
            productName: item.name,
            remainingQty: remaining,
          });
        }
      });
    });
    const listedKeys = new Set(lots.map((lot) => lot.lotKey));
    existingItemsInOrder.forEach((item) => {
      const lotKey = getLotKey(item.shipmentId, item.shipmentItemId);
      if (listedKeys.has(lotKey)) return;
      listedKeys.add(lotKey);
      const shipment = shipments.find((entry) => entry.id === item.shipmentId);
      lots.push({
        lotKey,
        shipmentId: item.shipmentId,
        shipmentCode: shipment?.code ?? item.shipmentCode,
        shipmentDate: shipment?.createdAt ?? '',
        supplierName: shipment?.supplierName ?? item.supplierLabel,
        shipmentItemId: item.shipmentItemId,
        productId: item.productId,
        productCode: item.productCode,
        productName: item.productName,
        remainingQty: null,
      });
    });
    return lots;
  }, [shipments, existingItemsInOrder, existingKeys]);

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setShowSelectedOnly(false);
    setDraftInputs({});
    setSelectedKeys(new Set(existingKeys));
    if (window.matchMedia('(pointer: fine)').matches) {
      searchInputRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen, existingKeys]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredLots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableLots.filter((lot) => {
      if (showSelectedOnly && !selectedKeys.has(lot.lotKey)) return false;
      if (!q) return true;
      return (
        lot.shipmentCode.toLowerCase().includes(q) ||
        lot.productCode.toLowerCase().includes(q) ||
        lot.productName.toLowerCase().includes(q) ||
        lot.supplierName.toLowerCase().includes(q)
      );
    });
  }, [availableLots, search, showSelectedOnly, selectedKeys]);

  const selectedLots = availableLots.filter((lot) => selectedKeys.has(lot.lotKey));
  const getQuantityLimit = (lot: AvailableLot) => {
    const reserved = (savedItemsInOrder ?? [])
      .filter((item) => getLotKey(item.shipmentId, item.shipmentItemId) === lot.lotKey)
      .reduce((sum, item) => sum + item.quantity, 0);
    return (lot.remainingQty ?? 0) + reserved;
  };

  const exceedsStock = (lot: AvailableLot) => {
    const rows = existingItemsInOrder.filter(
      (item) => getLotKey(item.shipmentId, item.shipmentItemId) === lot.lotKey
    );
    const draftQuantity = draftInputs[lot.lotKey]?.quantity;
    const requested = rows.length
      ? rows.reduce((sum, item) => sum + (draftQuantity ?? item.quantity), 0)
      : draftQuantity ?? 0;
    return requested > getQuantityLimit(lot);
  };

  const hasStockError = selectedLots.some(exceedsStock);
  const allFilteredSelected =
    filteredLots.length > 0 && filteredLots.every((lot) => selectedKeys.has(lot.lotKey));

  if (!isOpen) return null;

  const toggleOne = (lotKey: string) => {
    setSelectedKeys((previous) => {
      const next = new Set(previous);
      if (next.has(lotKey)) next.delete(lotKey);
      else next.add(lotKey);
      return next;
    });
  };

  const toggleAllFiltered = () => {
    setSelectedKeys((previous) => {
      const next = new Set(previous);
      filteredLots.forEach(({ lotKey }) => {
        if (allFilteredSelected) next.delete(lotKey);
        else next.add(lotKey);
      });
      return next;
    });
  };

  const renderInput = (lot: AvailableLot, field: keyof LotInputs) => {
    const existing = existingItemsInOrder.find(
      (item) => getLotKey(item.shipmentId, item.shipmentItemId) === lot.lotKey
    );
    const value = draftInputs[lot.lotKey]?.[field] ?? existing?.[field] ?? 0;
    const isQuantity = field === 'quantity';
    const invalid = isQuantity && selectedKeys.has(lot.lotKey) && exceedsStock(lot);

    return (
      <>
        <input
          type={isQuantity ? 'number' : 'text'}
          inputMode={isQuantity ? 'decimal' : 'numeric'}
          min={isQuantity ? 0 : undefined}
          max={isQuantity ? getQuantityLimit(lot) : undefined}
          aria-invalid={invalid || undefined}
          step={isQuantity ? 'any' : undefined}
          aria-label={`${isQuantity ? 'Số lượng' : 'Đơn giá'} ${lot.productName}`}
          placeholder="0"
          value={value === 0 ? '' : isQuantity ? value : formatNumber(value)}
          onChange={(event) => {
            const raw = event.target.value;
            const amount = Math.max(0, Number(isQuantity ? raw : raw.replace(/\D/g, '')) || 0);
            setDraftInputs((previous) => ({
              ...previous,
              [lot.lotKey]: { ...previous[lot.lotKey], [field]: amount },
            }));
            setSelectedKeys((previous) => new Set(previous).add(lot.lotKey));
          }}
          className="erp-numeric h-8 w-full min-w-0 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#3274B8] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
        />
        {invalid && (
          <span className="mt-1 block text-right text-[11px] text-red-700 dark:text-[#FCA5A5]">
            Tối đa {formatNumber(getQuantityLimit(lot))} {getProductUnit(lot.productId)}
          </span>
        )}
      </>
    );
  };

  const handleConfirm = () => {
    if (hasStockError) return;
    const retainedItems = existingItemsInOrder.filter((item) =>
      selectedKeys.has(getLotKey(item.shipmentId, item.shipmentItemId))
    ).map((item) => ({ ...item, ...draftInputs[getLotKey(item.shipmentId, item.shipmentItemId)] }));
    const newItems = selectedLots.filter((lot) => !existingKeys.has(lot.lotKey)).map((lot) => ({
      id: `soi-${Date.now()}-${lot.lotKey}`,
      shipmentId: lot.shipmentId,
      shipmentCode: lot.shipmentCode,
      supplierLabel: [lot.shipmentCode, lot.supplierName].filter(Boolean).join(' / '),
      shipmentItemId: lot.shipmentItemId,
      productId: lot.productId,
      productCode: lot.productCode,
      productName: lot.productName,
      quantity: 0,
      unitPrice: 0,
      ...draftInputs[lot.lotKey],
    }));
    onConfirm([...retainedItems, ...newItems]);
    onClose();
  };

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 flex h-dvh items-center justify-center overscroll-contain bg-[#0F172A]/40 dark:bg-black/65 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-in flex h-full max-h-full w-full max-w-[1280px] flex-col overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] shadow-2xl sm:h-[86dvh] sm:max-h-[86dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/80 dark:bg-[#1B263B]/80 px-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#2563EB] dark:text-[#60A5FA]">
              <PackageSearch className="h-4 w-4" />
            </div>
            <h3 className="truncate text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] sm:text-[14.5px]">
              Thêm hàng hóa từ Chuyến xe
            </h3>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
              {availableLots.length} lô hàng
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] dark:text-[#94A3B8] transition-colors hover:bg-[#E2E8F0]/70 dark:hover:bg-[#24324B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            title="Đóng (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="flex shrink-0 items-center gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 py-3 sm:px-5">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Tìm theo mã chuyến xe, mã hàng, tên hàng hoặc nhà cung cấp"
              placeholder="Tìm lô hàng…"
              className="h-8.5 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] pl-8.5 pr-3 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowSelectedOnly((prev) => !prev)}
            title={
              showSelectedOnly
                ? 'Nhấn để hiển thị tất cả lô hàng'
                : 'Nhấn để lọc các lô hàng đã chọn'
            }
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1.5 text-[12px] transition-colors sm:px-3 ${
              showSelectedOnly
                ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 font-medium text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#24324B]'
            }`}
          >
            Đã chọn:{' '}
            <span className="erp-numeric font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {selectedLots.length}
            </span>{' '}
            <span className="sr-only sm:not-sr-only">mặt hàng</span>
          </button>
        </div>

        {/* Table / Mobile Cards */}
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {/* Mobile Card List */}
          <div className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] md:hidden">
            {filteredLots.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                Không tìm thấy lô hàng tồn nào phù hợp.
              </div>
            ) : (
              filteredLots.map((lot) => {
                return (
                  <div
                    key={lot.lotKey}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('input, button, select, textarea, a, label')) return;
                      toggleOne(lot.lotKey);
                    }}
                    className={`cursor-pointer p-3 transition-colors ${
                      selectedKeys.has(lot.lotKey)
                        ? 'bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/25'
                        : 'bg-white dark:bg-[#131C2E]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedKeys.has(lot.lotKey)}
                        aria-label={`Chọn ${lot.productName} từ chuyến xe ${lot.shipmentCode}`}
                        onChange={() => toggleOne(lot.lotKey)}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded accent-[#2563EB]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1 whitespace-nowrap">
                          <span className="erp-code truncate text-[12px] font-semibold text-[#1C3D7E] dark:text-[#93C5FD]" title={lot.shipmentCode}>
                            {lot.shipmentCode || '—'}
                          </span>
                          <span className="erp-numeric shrink-0 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                            · {formatDate(lot.shipmentDate) || '—'}
                          </span>
                          <span className="erp-code shrink-0 text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                            · {lot.productCode}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[13px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {lot.productName}
                        </div>
                        <div className="wrap-anywhere text-[11.5px] text-[#64748B] dark:text-[#94A3B8]">
                          {lot.supplierName}
                        </div>
                      </div>
                    </div>

                    <div className="erp-numeric mt-2 pl-6 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                      SL tồn: <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{lot.remainingQty === null ? '—' : `${formatNumber(lot.remainingQty)} ${getProductUnit(lot.productId)}`}</span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 pl-6">
                      <label className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Số lượng{renderInput(lot, 'quantity')}</label>
                      <label className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Đơn giá{renderInput(lot, 'unitPrice')}</label>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <table className="hidden w-full min-w-[740px] border-collapse text-left md:table">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="w-11 whitespace-nowrap px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAllFiltered}
                    className="h-3.5 w-3.5 cursor-pointer rounded accent-[#2563EB]"
                    title="Chọn tất cả dòng đang hiển thị"
                  />
                </th>
                <th className="w-32 whitespace-nowrap px-3 py-2.5">
                  Mã chuyến xe
                </th>
                <th className="whitespace-nowrap px-3 py-2.5">
                  Nhà cung cấp
                </th>
                <th className="w-24 whitespace-nowrap px-3 py-2.5">Mã hàng</th>
                <th className="w-40 whitespace-nowrap px-3 py-2.5">
                  Tên hàng
                </th>
                <th className="w-20 whitespace-nowrap px-3 py-2.5 text-center">
                  Đơn vị
                </th>
                <th className="w-28 whitespace-nowrap px-3 py-2.5 text-right">
                  SL tồn
                </th>
                <th className="w-24 whitespace-nowrap px-3 py-2.5 text-right">Số lượng</th>
                <th className="w-36 whitespace-nowrap px-3 py-2.5 text-right">Đơn giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
              {filteredLots.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-12 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]"
                  >
                    Không tìm thấy lô hàng tồn nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredLots.map((lot) => {
                  return (
                    <tr
                      key={lot.lotKey}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('input, button, select, textarea, a, label')) return;
                        toggleOne(lot.lotKey);
                      }}
                      className={`cursor-pointer transition-colors ${
                        selectedKeys.has(lot.lotKey)
                          ? 'bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/25 hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45'
                          : 'bg-white dark:bg-[#131C2E] hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]'
                      }`}
                    >
                      <td className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={selectedKeys.has(lot.lotKey)}
                          aria-label={`Chọn ${lot.productName} từ chuyến xe ${lot.shipmentCode}`}
                          onChange={() => toggleOne(lot.lotKey)}
                          className="h-3.5 w-3.5 cursor-pointer rounded accent-[#2563EB]"
                        />
                      </td>
                      <td className="erp-code whitespace-nowrap px-3 py-2 text-[12.5px] font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                        {lot.shipmentCode || '—'}
                        <div className="erp-numeric mt-0.5 text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                          {formatDate(lot.shipmentDate) || '—'}
                        </div>
                      </td>
                      <td className="min-w-[160px] px-3 py-2 text-[#334155] dark:text-[#E2E8F0]">
                        {lot.supplierName}
                      </td>
                      <td className="erp-code whitespace-nowrap px-3 py-2 text-[12px] text-[#475569] dark:text-[#CBD5E1]">
                        {lot.productCode}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                            {lot.productName}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-center text-[#475569] dark:text-[#CBD5E1]">
                        {getProductUnit(lot.productId)}
                      </td>
                      <td className="erp-numeric whitespace-nowrap px-3 py-2 text-right font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {lot.remainingQty === null ? '—' : formatNumber(lot.remainingQty)}
                      </td>
                      <td className="px-3 py-2">{renderInput(lot, 'quantity')}</td>
                      <td className="px-3 py-2">{renderInput(lot, 'unitPrice')}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-2.5 sm:px-5">
          {hasStockError ? (
            <span role="status" className="text-[12px] text-red-700 dark:text-[#FCA5A5]">
              Có lô hàng nhập số lượng vượt tồn.
            </span>
          ) : (
            <span className="hidden text-[12px] text-[#64748B] dark:text-[#94A3B8] sm:inline">
              Nhập số lượng và đơn giá cho các lô cần thêm.
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-8.5 cursor-pointer rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-4 text-[13px] font-medium text-[#334155] dark:text-[#E2E8F0] transition-colors hover:bg-[#F1F5F9] dark:hover:bg-[#24324B]"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={hasStockError || (selectedLots.length === 0 && existingItemsInOrder.length === 0)}
              onClick={handleConfirm}
              className="flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-[#94A3B8] dark:disabled:bg-[#334466]"
            >
              <Check className="h-3.5 w-3.5" />
              Xác nhận ({selectedLots.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

