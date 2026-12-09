import { Shipment, ShipmentExpense, ShipmentItem } from '../types';

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(value));
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(value)) + ' ₫';
}

export function generateShipmentCode(existingCount: number): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const seq = String(existingCount + 1).padStart(3, '0');
  return `CX-${yy}${mm}${dd}-${seq}`;
}

export function calcItemDiscrepancy(item: ShipmentItem): number {
  return item.quantity - item.soldQty - item.wasteQty;
}

export function calcShipmentTotals(
  items: ShipmentItem[],
  expenses: ShipmentExpense[]
) {
  const totalWeight = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const totalWaste = items.reduce((sum, item) => sum + (Number(item.wasteQty) || 0), 0);
  const totalSold = items.reduce((sum, item) => sum + (Number(item.soldQty) || 0), 0);
  const goodsAmount = items.reduce((sum, item) => {
    const netQty = Math.max(0, (Number(item.quantity) || 0) - (Number(item.wasteQty) || 0));
    return sum + netQty * (Number(item.importPrice) || 0);
  }, 0);
  const totalExpenses = expenses.reduce(
    (sum, exp) => sum + (Number(exp.quantity) || 0) * (Number(exp.unitPrice) || 0),
    0
  );
  const totalPayment = goodsAmount + totalExpenses;

  const hasCriticalDiscrepancy = items.some(
    (item) => Math.abs(calcItemDiscrepancy(item)) > 20
  );

  return {
    totalWeight,
    totalWaste,
    totalSold,
    goodsAmount,
    totalExpenses,
    totalPayment,
    hasCriticalDiscrepancy,
  };
}

export function getShipmentSummary(shipment: Shipment) {
  return calcShipmentTotals(shipment.items, shipment.expenses);
}

export function generateSalesOrderCode(existingCount: number): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  const seq = String(existingCount + 1).padStart(2, '0');
  return `BH ${dd}${mm}${yyyy}K${seq}`;
}

export function generatePaymentCode(
  type: 'payment' | 'deposit' | 'expense_payment',
  isoDate: string,
  existingCount: number
): string {
  const prefix =
    type === 'deposit' ? 'DC' : type === 'expense_payment' ? 'PC' : 'TT';
  const datePart = isoDate ? formatDate(isoDate) : formatDate(new Date().toISOString().slice(0, 10));
  const seq = String(existingCount + 1).padStart(2, '0');
  return `${prefix} ${datePart}-${seq}`;
}



