export interface Supplier {
  id: string;
  code: string;
  name: string;
  phone: string;
}

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  unit: string;
  defaultPrice: number;
  isWaste?: boolean;
}

export interface ShipmentItem {
  id: string;
  productId: string;
  code: string;
  name: string;
  userCode: string;
  quantity: number;
  importPrice: number;
  soldQty: number;
  wasteQty: number;
  note?: string;
  isWaste?: boolean;
}

export interface ShipmentExpense {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  note?: string;
}

export type ShipmentStatus = 'active' | 'inactive';

export type WasteEntryMode = 'per-item' | 'total';

export type ThemeMode = 'light' | 'dark';

export type Language = 'vi' | 'en';

export interface Shipment {
  id: string;
  voucherCode?: string;
  code: string;
  licensePlate: string;
  supplierId: string;
  supplierName: string;
  createdAt: string; // YYYY-MM-DD
  status: ShipmentStatus;
  items: ShipmentItem[];
  expenses: ShipmentExpense[];
  note?: string;
  wasteEntryMode?: WasteEntryMode;
  totalWasteQty?: number;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  phone: string;
}

export type SalesOrderStatus = 'pending' | 'completed' | 'cancelled';

export interface SalesOrderItem {
  id: string;
  shipmentId: string;
  shipmentCode: string;
  supplierLabel: string;
  shipmentItemId: string;
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  note?: string;
}

export interface SalesOrder {
  id: string;
  code: string;
  saleDate: string; // YYYY-MM-DD
  customerId: string;
  customerName: string;
  status: SalesOrderStatus;
  items: SalesOrderItem[];
  note?: string;
}

export type PaymentType = 'payment' | 'deposit' | 'expense_payment';
export type PaymentVoucherStatus = 'open' | 'done';

export interface PaymentAllocationItem {
  id: string;
  refType: 'sales_order' | 'deposit' | 'shipment';
  refId: string;
  refCode: string;
  refDate: string; // YYYY-MM-DD
  originalAmount: number; // positive for sales_order/shipment, negative for deposit
  allocatedAmount: number; // positive for sales_order/shipment, negative for deposit
  selected: boolean;
  note: string;
}

export interface PaymentVoucher {
  id: string;
  code: string;
  type: PaymentType;
  partnerType?: 'customer' | 'supplier';
  customerId: string; // partnerId (customerId or supplierId)
  customerName: string; // partnerName
  createdAt: string; // YYYY-MM-DD
  status: PaymentVoucherStatus;
  depositAmount?: number;
  depositNote?: string;
  isDepositUsed?: boolean;
  allocations?: PaymentAllocationItem[];
  totalAmount: number;
}



