import { PRODUCT_CATALOG } from '../data/mockData';

const unitsByProductId = new Map(PRODUCT_CATALOG.map(({ id, unit }) => [id, unit]));

export function getProductUnit(productId: string): string {
  return unitsByProductId.get(productId) || 'đv';
}
