import { PRODUCT_CATALOG } from '../data/mockData';

const unitsByProductId = new Map(PRODUCT_CATALOG.map(({ id, unit }) => [id, unit]));
const quantityFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 });

export function getProductUnit(productId: string): string {
  return unitsByProductId.get(productId) || 'đv';
}

export function getFormattedUnitTotals<T extends { productId: string }>(
  items: T[],
  getQuantity: (item: T) => number
): string[] {
  const totals = new Map<string, number>();
  for (const item of items) {
    const unit = getProductUnit(item.productId);
    totals.set(unit, (totals.get(unit) ?? 0) + (Number(getQuantity(item)) || 0));
  }
  return [...totals]
    .sort(([, a], [, b]) => b - a)
    .map(([unit, quantity]) => `${quantityFormatter.format(quantity)} ${unit}`);
}
