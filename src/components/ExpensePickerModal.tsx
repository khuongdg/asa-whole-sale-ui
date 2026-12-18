import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Receipt, Trash2, X } from 'lucide-react';
import { ShipmentExpense } from '../types';
import { formatNumber } from '../utils/format';
import { useBodyScrollLock } from '../utils/useBodyScrollLock';

interface ExpensePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selectedExpenses: ShipmentExpense[]) => void;
}

const createEmptyExpenseRow = (): ShipmentExpense => ({
  id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  name: '',
  quantity: 0,
  unitPrice: 0,
  note: '',
});

export const ExpensePickerModal: React.FC<ExpensePickerModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  const [rows, setRows] = useState<ShipmentExpense[]>([createEmptyExpenseRow()]);
  const firstInputRef = useRef<HTMLInputElement>(null);
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setRows([createEmptyExpenseRow()]);
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const focusTimer = setTimeout(
      () => firstInputRef.current?.focus({ preventScroll: true }),
      50
    );
    return () => clearTimeout(focusTimer);
  }, [isOpen]);

  const validRows = useMemo(
    () => rows.filter((r) => r.name.trim() !== ''),
    [rows]
  );

  const totalAmount = useMemo(
    () =>
      validRows.reduce(
        (sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0),
        0
      ),
    [validRows]
  );

  if (!isOpen) return null;

  const handleAddRow = () => {
    setRows((prev) => [...prev, createEmptyExpenseRow()]);
  };

  const handleRemoveRow = (id: string) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      return next.length > 0 ? next : [createEmptyExpenseRow()];
    });
  };

  const updateRow = (
    id: string,
    field: 'name' | 'quantity' | 'unitPrice' | 'note',
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        if (field === 'name' || field === 'note') return { ...r, [field]: value };
        return { ...r, [field]: Math.max(0, Number(value) || 0) };
      })
    );
  };

  const handleConfirm = () => {
    if (validRows.length === 0) return;
    onConfirm(
      validRows.map((r) => ({
        ...r,
        name: r.name.trim(),
        note: r.note?.trim() || '',
      }))
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 flex h-dvh items-center justify-center overscroll-contain bg-[#0F172A]/40 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-in flex h-full max-h-full w-full max-w-[880px] flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-2xl sm:h-[78dvh] sm:max-h-[78dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC]/80 px-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              <Receipt className="h-4 w-4" />
            </div>
            <h3 className="truncate text-[13.5px] font-semibold text-[#0F172A] sm:text-[14.5px]">
              Thêm chi phí chuyến xe
            </h3>
            <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569] sm:inline-flex">
              {rows.length} dòng
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-[#3274B8] bg-[#EFF6FF] px-2.5 text-[11.5px] font-semibold text-[#3274B8] transition-colors hover:bg-[#3274B8] hover:text-white sm:px-3 sm:text-[12px]"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              Thêm dòng
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#E2E8F0]/70 hover:text-[#0F172A]"
              title="Đóng (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Table / Mobile Cards */}
        <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
          {/* Mobile Cards */}
          <div className="divide-y divide-[#F1F5F9] md:hidden">
            {rows.map((row, idx) => {
              const lineTotal =
                (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
              return (
                <div key={row.id} className="space-y-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Chi phí #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRow(row.id)}
                      className="rounded p-1 text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      title="Xóa dòng"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                    placeholder="Nhập tên chi phí (VD: Bốc xếp, cầu đường...)"
                    className="h-8.5 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3274B8] focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <label className="text-[11px] font-medium text-[#64748B]">
                      Số lượng
                      <input
                        type="number"
                        min={0}
                        value={row.quantity === 0 ? '' : row.quantity}
                        placeholder="0"
                        onChange={(e) =>
                          updateRow(row.id, 'quantity', e.target.value)
                        }
                        className="erp-numeric mt-0.5 h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] focus:border-[#3274B8] focus:outline-none"
                      />
                    </label>
                    <label className="text-[11px] font-medium text-[#64748B]">
                      Đơn giá
                      <input
                        type="text"
                        inputMode="numeric"
                        value={
                          row.unitPrice === 0
                            ? ''
                            : formatNumber(row.unitPrice)
                        }
                        placeholder="0"
                        onChange={(e) =>
                          updateRow(
                            row.id,
                            'unitPrice',
                            e.target.value.replace(/\D/g, '')
                          )
                        }
                        className="erp-numeric mt-0.5 h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] focus:border-[#3274B8] focus:outline-none"
                      />
                    </label>
                    <div className="text-right">
                      <div className="text-[11px] font-medium text-[#64748B]">
                        Thành tiền
                      </div>
                      <div className="erp-numeric mt-0.5 flex h-8 items-center justify-end text-[13px] font-semibold text-[#0F172A]">
                        {formatNumber(lineTotal)}
                      </div>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={row.note ?? ''}
                    onChange={(e) => updateRow(row.id, 'note', e.target.value)}
                    placeholder="Ghi chú..."
                    className="h-8 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC]/60 px-2.5 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3274B8] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
                  />
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <table className="hidden w-full border-collapse text-left md:table">
            <thead className="sticky top-0 z-10 border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="w-12 whitespace-nowrap px-3 py-2.5 text-center">
                  STT
                </th>
                <th className="min-w-[260px] whitespace-nowrap px-3 py-2.5">
                  Tên chi phí <span className="text-[#DC2626]">*</span>
                </th>
                <th className="w-28 whitespace-nowrap px-3 py-2.5 text-right">
                  Số lượng
                </th>
                <th className="w-40 whitespace-nowrap px-3 py-2.5 text-right">
                  Đơn giá
                </th>
                <th className="w-36 whitespace-nowrap px-3 py-2.5 text-right">
                  Thành tiền
                </th>
                <th className="min-w-[160px] whitespace-nowrap px-3 py-2.5">
                  Ghi chú
                </th>
                <th className="w-14 whitespace-nowrap px-2 py-2.5 text-center">
                  Xóa
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
              {rows.map((row, idx) => {
                const lineTotal =
                  (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
                return (
                  <tr
                    key={row.id}
                    className="bg-white transition-colors hover:bg-[#F8FAFC]"
                  >
                    <td className="erp-numeric whitespace-nowrap px-3 py-1.5 text-center text-[12.5px] text-[#64748B]">
                      {idx + 1}
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        ref={idx === 0 ? firstInputRef : undefined}
                        type="text"
                        value={row.name}
                        onChange={(e) =>
                          updateRow(row.id, 'name', e.target.value)
                        }
                        placeholder="Nhập tên chi phí (VD: Bốc xếp, cầu đường...)"
                        className="h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3274B8] focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="number"
                        min={0}
                        value={row.quantity === 0 ? '' : row.quantity}
                        placeholder="0"
                        onChange={(e) =>
                          updateRow(row.id, 'quantity', e.target.value)
                        }
                        className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] focus:border-[#3274B8] focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={
                          row.unitPrice === 0
                            ? ''
                            : formatNumber(row.unitPrice)
                        }
                        placeholder="0"
                        onChange={(e) =>
                          updateRow(
                            row.id,
                            'unitPrice',
                            e.target.value.replace(/\D/g, '')
                          )
                        }
                        className="erp-numeric h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-right text-[13px] text-[#0F172A] focus:border-[#3274B8] focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
                      />
                    </td>
                    <td className="erp-numeric whitespace-nowrap px-3 py-1.5 text-right font-semibold text-[#0F172A]">
                      {formatNumber(lineTotal)}
                    </td>
                    <td className="px-3 py-1.5">
                      <input
                        type="text"
                        value={row.note ?? ''}
                        onChange={(e) =>
                          updateRow(row.id, 'note', e.target.value)
                        }
                        placeholder="Ghi chú..."
                        className="h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#3274B8] focus:outline-none focus:ring-1 focus:ring-[#3274B8]"
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        className="mx-auto flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#94A3B8] transition-colors hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        title="Xóa dòng"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 sm:px-5">
          <div className="min-w-0 truncate text-[12px] text-[#475569] sm:text-[12.5px]">
            <span className="sm:hidden">Tổng: </span>
            <span className="hidden sm:inline">Tổng chi phí thêm: </span>
            <span className="erp-numeric font-bold text-[#0F172A]">
              {formatNumber(totalAmount)}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-8.5 shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9] sm:px-4 sm:text-[13px]"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={validRows.length === 0}
              onClick={handleConfirm}
              className="flex h-8.5 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg bg-[#357ABC] px-3 text-[12.5px] font-semibold text-white shadow-xs transition-all hover:bg-[#3274B8] disabled:cursor-not-allowed disabled:bg-[#94A3B8] sm:gap-1.5 sm:px-4 sm:text-[13px]"
            >
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">
                Xác nhận{validRows.length > 0 ? ` (${validRows.length})` : ''}
              </span>
              <span className="hidden sm:inline">
                Xác nhận thêm
                {validRows.length > 0 && ` (${validRows.length}) chi phí`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
