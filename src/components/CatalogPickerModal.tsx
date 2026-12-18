import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, PackagePlus, Search, X } from 'lucide-react';
import { CatalogProduct, ShipmentItem } from '../types';
import { formatNumber } from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';

interface CatalogPickerModalProps {
  isOpen: boolean;
  products: CatalogProduct[];
  existingItems: ShipmentItem[];
  allowRemoveExisting: boolean;
  onClose: () => void;
  usesTotalWaste: boolean;
  onConfirm: (selectedItems: ShipmentItem[]) => void;
}

type ItemInputs = Pick<ShipmentItem, 'userCode' | 'quantity' | 'importPrice' | 'wasteQty'>;

export const CatalogPickerModal: React.FC<CatalogPickerModalProps> = ({
  isOpen,
  products,
  existingItems,
  allowRemoveExisting,
  onClose,
  onConfirm,
  usesTotalWaste,
}) => {
  const [search, setSearch] = useState('');
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const [checkedProducts, setCheckedProducts] = useState<Record<string, boolean>>({});
  const [draftInputs, setDraftInputs] = useState<Record<string, ItemInputs>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);
  useBodyScrollLock(isOpen);

  const existingProductIds = useMemo(
    () => existingItems.map((i) => i.productId),
    [existingItems]
  );

  useEffect(() => {
    if (!isOpen) return;
    setSearch('');
    setShowSelectedOnly(false);
    setDraftInputs({});
    setCheckedProducts(allowRemoveExisting
      ? Object.fromEntries(existingProductIds.map((id) => [id, true]))
      : {});
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const focusTimer = setTimeout(() => searchInputRef.current?.focus({ preventScroll: true }), 50);
    return () => clearTimeout(focusTimer);
  }, [isOpen, allowRemoveExisting, existingProductIds]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (showSelectedOnly && !checkedProducts[p.id]) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
      );
    });
  }, [products, search, showSelectedOnly, checkedProducts]);

  const selectedCount = useMemo(
    () =>
      Object.entries(checkedProducts).filter(
        ([id, checked]) => checked && (allowRemoveExisting || !existingProductIds.includes(id))
      ).length,
    [checkedProducts, existingProductIds, allowRemoveExisting]
  );

  const selectableFiltered = useMemo(
    () =>
      filteredProducts.filter((p) => allowRemoveExisting || !existingProductIds.includes(p.id)),
    [filteredProducts, existingProductIds, allowRemoveExisting]
  );

  const allFilteredSelected =
    selectableFiltered.length > 0 &&
    selectableFiltered.every((p) => checkedProducts[p.id]);

  if (!isOpen) return null;

  const toggleOne = (id: string) => {
    if (!allowRemoveExisting && existingProductIds.includes(id)) return;
    setCheckedProducts((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const toggleAllFiltered = () => {
    const nextVal = !allFilteredSelected;
    setCheckedProducts((prev) => {
      const updated = { ...prev };
      selectableFiltered.forEach((p) => {
        updated[p.id] = nextVal;
      });
      return updated;
    });
  };

  const getInputs = (product: CatalogProduct): ItemInputs => {
    const existing = existingItems.find((item) => item.productId === product.id);
    return draftInputs[product.id] ?? {
      userCode: existing?.userCode || product.code,
      quantity: existing?.quantity ?? 0,
      importPrice: existing?.importPrice ?? product.defaultPrice,
      wasteQty: existing?.wasteQty ?? 0,
    };
  };

  const renderInput = (product: CatalogProduct, field: keyof ItemInputs, disabled: boolean) => {
    if (field === 'userCode') {
      const textValue = getInputs(product).userCode;
      return (
        <input
          type="text"
          value={textValue}
          placeholder="Mã nội bộ..."
          aria-label={`Mã user nhập ${product.name}`}
          disabled={disabled}
          onChange={(event) => {
            const nextVal = event.target.value;
            setDraftInputs((previous) => ({
              ...previous,
              [product.id]: { ...getInputs(product), ...previous[product.id], userCode: nextVal },
            }));
            if (nextVal.trim()) {
              setCheckedProducts((previous) => ({ ...previous, [product.id]: true }));
            }
          }}
          className="h-8 w-full min-w-0 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-[12.5px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:border-[#3274B8] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-1 focus:ring-[#3274B8] disabled:cursor-not-allowed disabled:bg-[#F8FAFC] dark:disabled:bg-[#0F172A]"
        />
      );
    }

    const value = getInputs(product)[field];
    const isQuantity = field !== 'importPrice';
    const label = { quantity: 'Số lượng', importPrice: 'Giá nhập', wasteQty: 'Rác hủy' }[field];

    return (
      <input
        type={isQuantity ? 'number' : 'text'}
        inputMode={isQuantity ? 'decimal' : 'numeric'}
        min={isQuantity ? 0 : undefined}
        step={isQuantity ? 'any' : undefined}
        value={value === 0 ? '' : isQuantity ? value : formatNumber(value)}
        placeholder="0"
        aria-label={`${label} ${product.name}`}
        disabled={disabled}
        onChange={(event) => {
          const rawValue = event.target.value;
          const amount = Math.max(0, Number(isQuantity ? rawValue : rawValue.replace(/\D/g, '')) || 0);
          setDraftInputs((previous) => ({
            ...previous,
            [product.id]: { ...getInputs(product), ...previous[product.id], [field]: amount },
          }));
          setCheckedProducts((previous) => ({ ...previous, [product.id]: true }));
        }}
        className="erp-numeric h-8 w-full min-w-0 rounded-md border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 text-right text-[13px] text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#3274B8] dark:focus:border-[#60A5FA] focus:outline-none focus:ring-1 focus:ring-[#3274B8] disabled:cursor-not-allowed disabled:bg-[#F8FAFC] dark:disabled:bg-[#0F172A]"
      />
    );
  };

  const handleConfirm = () => {
    const selectedItems: ShipmentItem[] = products
      .filter((p) => !existingProductIds.includes(p.id) && checkedProducts[p.id])
      .map((p) => ({
        id: `item-${Date.now()}-${p.id}`,
        productId: p.id,
        code: p.code,
        name: p.name,
        ...getInputs(p),
        soldQty: 0,
        isWaste: p.isWaste,
      }));

    if (allowRemoveExisting) {
      const catalogIds = new Set(products.map((product) => product.id));
      const retainedItems = existingItems.filter((item) =>
        checkedProducts[item.productId] || !catalogIds.has(item.productId)
      ).map((item) => ({ ...item, ...draftInputs[item.productId] }));
      onConfirm([...retainedItems, ...selectedItems]);
    } else if (selectedItems.length > 0) {
      onConfirm(selectedItems);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 flex h-dvh items-center justify-center overscroll-contain bg-[#0F172A]/40 dark:bg-black/65 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-in flex h-full max-h-full w-full max-w-[960px] flex-col overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] shadow-2xl sm:h-[86dvh] sm:max-h-[86dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC]/80 dark:bg-[#1B263B]/80 px-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 text-[#2563EB] dark:text-[#60A5FA]">
              <PackagePlus className="h-4 w-4" />
            </div>
            <h3 className="truncate text-[14px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] sm:text-[14.5px]">
              Chọn hàng hóa từ danh mục
            </h3>
            <span className="shrink-0 whitespace-nowrap rounded-full border border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-2 py-0.5 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
              {products.length} món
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
        <div className="flex shrink-0 items-center gap-2 border-b border-[#E2E8F0] dark:border-[#26334D] bg-white dark:bg-[#131C2E] px-3 py-3 sm:gap-2.5 sm:px-5">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hoặc tên hàng"
              aria-label="Tìm theo mã hoặc tên hàng hóa"
              className="h-8.5 w-full rounded-lg border border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] pl-8.5 pr-3 text-[13px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-all focus:border-[#2563EB] dark:focus:border-[#60A5FA] focus:bg-white dark:focus:bg-[#131C2E] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowSelectedOnly((prev) => !prev)}
            title={showSelectedOnly ? 'Nhấn để hiển thị tất cả mặt hàng' : 'Nhấn để lọc các mặt hàng đã chọn'}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1.5 text-[12px] transition-colors sm:px-3 ${
              showSelectedOnly
                ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/35 font-medium text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#24324B]'
            }`}
          >
            Đã chọn:{' '}
            <span className="erp-numeric font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {selectedCount}
            </span>
            <span className="sr-only sm:not-sr-only"> mặt hàng</span>
          </button>
        </div>

        {/* Table / Mobile Cards */}
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {/* Mobile Card List */}
          <div className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] md:hidden">
            {filteredProducts.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                Không tìm thấy mặt hàng nào khớp với từ khóa "{search}"
              </div>
            ) : (
              filteredProducts.map((product) => {
                const checked = Boolean(checkedProducts[product.id]);
                const alreadyInTable = !allowRemoveExisting && existingProductIds.includes(product.id);

                return (
                  <div
                    key={product.id}
                    onClick={(e) => {
                      if (alreadyInTable) return;
                      if ((e.target as HTMLElement).closest('input, button, select, textarea, a, label')) return;
                      toggleOne(product.id);
                    }}
                    className={`p-3 transition-colors ${
                      alreadyInTable
                        ? 'bg-[#F8FAFC] dark:bg-[#1B263B] opacity-60'
                        : checked
                        ? 'cursor-pointer bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/25'
                        : 'cursor-pointer bg-white dark:bg-[#131C2E]'
                    }`}
                  >
                    <label className="flex items-center gap-2 has-enabled:cursor-pointer">
                      <input
                        type="checkbox"
                        checked={alreadyInTable || checked}
                        disabled={alreadyInTable}
                        onChange={() => toggleOne(product.id)}
                        className="h-4 w-4 shrink-0 rounded accent-[#2563EB]"
                      />
                      <span className="erp-code shrink-0 whitespace-nowrap text-[12px] font-semibold text-[#1C3D7E] dark:text-[#93C5FD]">
                        {product.code}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#0F172A] dark:text-[#F1F5F9]" title={product.name}>
                        {product.name}
                      </span>
                      <span className="shrink-0 text-[12px] text-[#64748B] dark:text-[#94A3B8]">{product.unit}</span>
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 pl-6">
                      <label className="col-span-2 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        Mã user nhập
                        {renderInput(product, 'userCode', alreadyInTable)}
                      </label>
                      <label className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        Số lượng
                        {renderInput(product, 'quantity', alreadyInTable)}
                      </label>
                      <label className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        Giá nhập
                        {renderInput(product, 'importPrice', alreadyInTable)}
                      </label>
                      {!usesTotalWaste && (
                        <label className="col-span-2 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                          Rác hủy
                          {renderInput(product, 'wasteQty', alreadyInTable)}
                        </label>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <table className="hidden w-full border-collapse text-left md:table">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
              <tr>
                <th className="w-11 whitespace-nowrap px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleAllFiltered}
                    className="mx-auto block h-3.5 w-3.5 cursor-pointer rounded accent-[#2563EB]"
                    aria-label="Chọn tất cả mặt hàng đang hiển thị"
                    disabled={selectableFiltered.length === 0}
                  />
                </th>
                <th className="w-28 whitespace-nowrap px-3 py-2.5">Mã hàng</th>
                <th className="min-w-[200px] whitespace-nowrap px-3 py-2.5">
                  Tên hàng hóa
                </th>
                <th className="w-20 whitespace-nowrap px-3 py-2.5">Đơn vị</th>
                <th className="w-32 whitespace-nowrap px-3 py-2.5">Mã user nhập</th>
                <th className="w-28 whitespace-nowrap px-3 py-2.5 text-right">Số lượng</th>
                <th className="w-32 whitespace-nowrap px-3 py-2.5 text-right">Giá nhập</th>
                {!usesTotalWaste && (<th className="w-28 whitespace-nowrap px-3 py-2.5 text-right">Rác hủy</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#26334D] text-[13px]">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={usesTotalWaste ? 7 : 8}
                    className="py-12 text-center text-[13px] text-[#64748B] dark:text-[#94A3B8]"
                  >
                    Không tìm thấy mặt hàng nào khớp với từ khóa "{search}"
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const checked = Boolean(checkedProducts[product.id]);
                  const alreadyInTable = !allowRemoveExisting && existingProductIds.includes(product.id);

                  return (
                    <tr
                      key={product.id}
                      onClick={(e) => {
                        if (alreadyInTable) return;
                        if ((e.target as HTMLElement).closest('input, button, select, textarea, a, label')) return;
                        toggleOne(product.id);
                      }}
                      className={`transition-colors ${
                        alreadyInTable
                          ? 'bg-[#F8FAFC] dark:bg-[#1B263B] opacity-60'
                          : checked
                          ? 'cursor-pointer bg-[#EFF6FF]/60 dark:bg-[#1E3A8A]/25 hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/45'
                          : 'cursor-pointer bg-white dark:bg-[#131C2E] hover:bg-[#F8FAFC] dark:hover:bg-[#24324B]'
                      }`}
                    >
                      <td className="px-3 py-1.5 text-center">
                        <input
                          type="checkbox"
                          checked={alreadyInTable || checked}
                          aria-label={`Chọn ${product.name}`}
                          disabled={alreadyInTable}
                          onChange={() => toggleOne(product.id)}
                          className="mx-auto block h-3.5 w-3.5 cursor-pointer rounded accent-[#2563EB] disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="erp-code whitespace-nowrap px-3 py-1.5 text-[12px] font-medium text-[#1C3D7E] dark:text-[#93C5FD]">
                        {product.code}
                      </td>
                      <td className="px-3 py-1.5">
                        <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {product.name}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 text-[#64748B] dark:text-[#94A3B8]">{product.unit}</td>
                      <td className="px-3 py-1.5">{renderInput(product, 'userCode', alreadyInTable)}</td>
                      <td className="px-3 py-1.5">{renderInput(product, 'quantity', alreadyInTable)}</td>
                      <td className="px-3 py-1.5">{renderInput(product, 'importPrice', alreadyInTable)}</td>
                      {!usesTotalWaste && (<td className="px-3 py-1.5">{renderInput(product, 'wasteQty', alreadyInTable)}</td>)}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#E2E8F0] dark:border-[#26334D] bg-[#F8FAFC] dark:bg-[#1B263B] px-4 py-2.5 sm:px-5">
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
              disabled={selectedCount === 0 && !(allowRemoveExisting && existingItems.length > 0)}
              onClick={handleConfirm}
              className="flex h-8.5 cursor-pointer items-center gap-1.5 rounded-lg bg-[#357ABC] px-4 text-[13px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] disabled:cursor-not-allowed disabled:bg-[#94A3B8] dark:disabled:bg-[#334466]"
            >
              <Check className="h-3.5 w-3.5" />
              {allowRemoveExisting || selectedCount === 0 ? 'Xác nhận' : 'Xác nhận thêm'}
              {selectedCount > 0 && ` (${selectedCount}) mặt hàng`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
