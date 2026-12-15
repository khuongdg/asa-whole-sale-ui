import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PaymentListView } from './components/PaymentListView';
import { SalesOrderListView } from './components/SalesOrderListView';
import { ShipmentListView } from './components/ShipmentListView';
import { WorkspaceSidebar, type WorkspaceModule } from './components/WorkspaceSidebar';
import { INITIAL_PAYMENT_VOUCHERS, INITIAL_SALES_ORDERS, INITIAL_SHIPMENTS } from './data/mockData';
import type { PaymentVoucher, SalesOrder, Shipment, WasteEntryMode } from './types';
import { formatCurrency, generatePaymentCode } from './utils/format';

const wasteEntryModeKey = 'asa.waste-entry-mode';

export function App() {
  const [signedOut, setSignedOut] = useState(false);
  const [wasteEntryMode, setWasteEntryMode] = useState<WasteEntryMode>(() => {
    try {
      return localStorage.getItem(wasteEntryModeKey) === 'total' ? 'total' : 'per-item';
    } catch {
      return 'per-item';
    }
  });

  const changeWasteEntryMode = (mode: WasteEntryMode) => {
    setWasteEntryMode(mode);
    try {
      localStorage.setItem(wasteEntryModeKey, mode);
    } catch {
      // The preference still applies in memory when storage is unavailable.
    }
  };
  const [activeModule, setActiveModule] = useState<WorkspaceModule>('payments');
  const [shipments, setShipments] = useState<Shipment[]>(INITIAL_SHIPMENTS);
  const [salesOrders, setSalesOrders] =
    useState<SalesOrder[]>(INITIAL_SALES_ORDERS);
  const [paymentVouchers, setPaymentVouchers] = useState<PaymentVoucher[]>(
    INITIAL_PAYMENT_VOUCHERS
  );

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  const handleSaveShipment = (data: Shipment, isNew: boolean) => {
    if (!isNew && shipments.find((item) => item.id === data.id)?.status === 'inactive') {
      showToast('Chuyến xe không hoạt động chỉ có thể xem.');
      return false;
    }

    const shipmentLabel = data.code ? `chuyến xe ${data.code}` : 'chuyến xe';
    if (isNew) {
      setShipments((prev) => [data, ...prev]);
      showToast(`Đã tạo mới ${shipmentLabel} thành công.`);
    } else {
      setShipments((prev) =>
        prev.map((item) => (item.id === data.id ? data : item))
      );
      showToast(`Đã cập nhật ${shipmentLabel} thành công.`);
    }
    return true;
  };

  // Save sales order & synchronize soldQty deduction on matching shipment items
  const handleSaveSalesOrder = (orderData: SalesOrder, isNew: boolean) => {
    const oldOrder = isNew
      ? null
      : salesOrders.find((o) => o.id === orderData.id) ?? null;

    if (oldOrder?.status === 'cancelled') {
      showToast('Phiếu bán hàng đã hủy chỉ có thể xem.');
      return;
    }

    // Compute soldQty deltas per shipmentItemId (cancelled orders do not deduct stock)
    const deltaMap: Record<string, number> = {};
    if (oldOrder) {
      oldOrder.items.forEach((it) => {
        deltaMap[it.shipmentItemId] =
          (deltaMap[it.shipmentItemId] || 0) - it.quantity;
      });
    }
    if (orderData.status !== 'cancelled') {
      orderData.items.forEach((it) => {
        deltaMap[it.shipmentItemId] =
          (deltaMap[it.shipmentItemId] || 0) + it.quantity;
      });
    }

    // Apply deltas to shipments
    if (Object.keys(deltaMap).length > 0) {
      setShipments((prev) =>
        prev.map((shp) => ({
          ...shp,
          items: shp.items.map((item) => {
            const delta = deltaMap[item.id];
            if (!delta) return item;
            return {
              ...item,
              soldQty: Math.max(0, item.soldQty + delta),
            };
          }),
        }))
      );
    }

    if (isNew) {
      setSalesOrders((prev) => [orderData, ...prev]);
      showToast(
        `Đã lưu phiếu bán hàng ${orderData.code} và khấu trừ tồn kho chuyến xe.`
      );
    } else {
      setSalesOrders((prev) =>
        prev.map((o) => (o.id === orderData.id ? orderData : o))
      );
      showToast(
        `Đã cập nhật phiếu bán hàng ${orderData.code} và đồng bộ tồn kho.`
      );
    }
  };

  // Save payment/deposit voucher & auto-consume deposits / split excess deposit
  const handleSavePaymentVoucher = (
    voucherData: PaymentVoucher,
    isNew: boolean,
    splitDepositAmount: number,
    excessAction: 'split_deposit' | 'refund' = 'split_deposit'
  ) => {
    if (voucherData.type === 'deposit') {
      if (isNew) {
        setPaymentVouchers((prev) => [voucherData, ...prev]);
        showToast(
          `Đã tạo phiếu đặt cọc ${voucherData.code} (${formatCurrency(
            voucherData.totalAmount
          )}) vào quỹ cọc của ${voucherData.customerName}.`
        );
      } else {
        setPaymentVouchers((prev) =>
          prev.map((v) => (v.id === voucherData.id ? voucherData : v))
        );
        showToast(`Đã cập nhật phiếu đặt cọc ${voucherData.code}.`);
      }
      return;
    }

    // Payment voucher: mark selected deposit vouchers as used
    const usedDepositIds = new Set(
      (voucherData.allocations || [])
        .filter((al) => al.refType === 'deposit' && al.selected)
        .map((al) => al.refId)
    );

    let newSplitDeposit: PaymentVoucher | null = null;
    let newRefundVoucher: PaymentVoucher | null = null;
    if (splitDepositAmount > 0) {
      if (excessAction === 'refund') {
        const refundCode = generatePaymentCode(
          'expense_payment',
          voucherData.createdAt,
          paymentVouchers.length + 1
        );
        newRefundVoucher = {
          id: `pv-refund-${Date.now()}`,
          code: refundCode,
          type: 'expense_payment',
          partnerType: voucherData.partnerType,
          customerId: voucherData.customerId,
          customerName: voucherData.customerName,
          createdAt: voucherData.createdAt,
          status: 'done',
          depositAmount: splitDepositAmount,
          depositNote: `Hoàn tiền thừa từ phiếu ${voucherData.code}`,
          allocations: [
            {
              id: 'alloc-round-1',
              refType: 'sales_order',
              refId: 'expense-round',
              refCode: 'Đợt 1',
              refDate: voucherData.createdAt,
              originalAmount: 0,
              allocatedAmount: splitDepositAmount,
              selected: true,
              note: `Hoàn tiền thừa từ phiếu ${voucherData.code}`,
            },
          ],
          totalAmount: splitDepositAmount,
        };
      } else {
        const splitCode = generatePaymentCode(
          'deposit',
          voucherData.createdAt,
          paymentVouchers.length + 1
        );
        newSplitDeposit = {
          id: `pv-split-${Date.now()}`,
          code: splitCode,
          type: 'deposit',
          partnerType: voucherData.partnerType,
          customerId: voucherData.customerId,
          customerName: voucherData.customerName,
          createdAt: voucherData.createdAt,
          status: 'done',
          depositAmount: splitDepositAmount,
          depositNote: `Tự động tách tiền cọc dư từ phiếu ${voucherData.code}`,
          isDepositUsed: false,
          totalAmount: splitDepositAmount,
        };
      }
    }

    setPaymentVouchers((prev) => {
      const updated = prev.map((v) =>
        usedDepositIds.has(v.id) ? { ...v, isDepositUsed: true, status: 'done' as const } : v
      );
      const baseList = isNew
        ? [voucherData, ...updated]
        : updated.map((v) => (v.id === voucherData.id ? voucherData : v));
      const extraVoucher = newSplitDeposit || newRefundVoucher;
      return extraVoucher ? [extraVoucher, ...baseList] : baseList;
    });

    if (newSplitDeposit) {
      showToast(
        `Đã lưu ${voucherData.code} và tạo phiếu đặt cọc mới ${newSplitDeposit.code} (${formatCurrency(
          splitDepositAmount
        )}).`
      );
    } else if (newRefundVoucher) {
      showToast(
        `Đã lưu ${voucherData.code} và tạo phiếu chi hoàn tiền thừa ${newRefundVoucher.code} (${formatCurrency(
          splitDepositAmount
        )}).`
      );
    } else if (isNew) {
      const typeLabel =
        voucherData.type === 'expense_payment' ? 'phiếu chi' : 'phiếu thanh toán';
      showToast(`Đã lưu ${typeLabel} ${voucherData.code} thành công.`);
    } else {
      const typeLabel =
        voucherData.type === 'expense_payment' ? 'phiếu chi' : 'phiếu thanh toán';
      showToast(`Đã cập nhật ${typeLabel} ${voucherData.code}.`);
    }
  };

  const handleDeletePaymentVoucher = (voucherId: string) => {
    const target = paymentVouchers.find((v) => v.id === voucherId);
    if (!target) return;

    const restoredDepositIds = new Set(
      target.type === 'payment' || target.type === 'expense_payment'
        ? (target.allocations || [])
            .filter((al) => al.refType === 'deposit' && al.selected)
            .map((al) => al.refId)
        : []
    );

    setPaymentVouchers((prev) =>
      prev
        .filter((v) => v.id !== voucherId)
        .map((v) =>
          restoredDepositIds.has(v.id) ? { ...v, isDepositUsed: false } : v
        )
    );
    showToast(`Đã xóa phiếu ${target.code}.`);
  };

  if (signedOut) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#F8FAFC] p-4 text-[#0F172A]">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center">
          <h1 className="font-semibold">Đã đăng xuất khỏi bản demo ASA</h1>
          <button type="button" onClick={() => setSignedOut(false)}
            className="mt-4 cursor-pointer rounded-lg bg-[#357ABC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3274B8]">
            Mở lại bản demo
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] lg:grid lg:grid-cols-[216px_minmax(0,1fr)]">
      {/* Toast Notification */}
      {toast && (
        <div className="animate-modal-in fixed right-5 top-4 z-50 flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-[13px] font-medium text-[#047857] shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <WorkspaceSidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        wasteEntryMode={wasteEntryMode}
        onWasteEntryModeChange={changeWasteEntryMode}
        onLogout={() => setSignedOut(true)}
      />

      <main className="w-full min-w-0 px-2 py-5 sm:px-3">
        {activeModule === 'payments' ? (
          <PaymentListView
            vouchers={paymentVouchers}
            salesOrders={salesOrders}
            onSaveVoucher={handleSavePaymentVoucher}
            onDeleteVoucher={handleDeletePaymentVoucher}
          />
        ) : activeModule === 'sales' ? (
          <SalesOrderListView
            orders={salesOrders}
            paymentVouchers={paymentVouchers}
            shipments={shipments}
            onSaveOrder={handleSaveSalesOrder}
          />
        ) : null}
        <ShipmentListView
          isActive={activeModule === 'shipments'}
          wasteEntryMode={wasteEntryMode}
          shipments={shipments}
          onSaveShipment={handleSaveShipment}
        />
      </main>
    </div>
  );
}

export default App;
