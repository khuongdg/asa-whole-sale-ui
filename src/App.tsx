import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { PaymentListView } from './components/PaymentListView';
import { SalesOrderListView } from './components/SalesOrderListView';
import { ShipmentListView } from './components/ShipmentListView';
import { WorkspaceSidebar, type WorkspaceModule } from './components/WorkspaceSidebar';
import { INITIAL_PAYMENT_VOUCHERS, INITIAL_SALES_ORDERS, INITIAL_SHIPMENTS } from './data/mockData';
import { LanguageProvider } from './i18n';
import type { Language, PaymentVoucher, SalesOrder, Shipment, ThemeMode, WasteEntryMode } from './types';
import { formatCurrency, generatePaymentCode } from './utils/format';

const wasteEntryModeKey = 'asa.waste-entry-mode';
const themeModeKey = 'asa.theme-mode';
const languageKey = 'asa.language';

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

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(themeModeKey) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  const changeThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode);
    try {
      localStorage.setItem(themeModeKey, mode);
    } catch {
      // The preference still applies in memory when storage is unavailable.
    }
  };

  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem(languageKey) === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const changeLanguage = (lang: Language) => {
    setLanguage(lang);
    try {
      localStorage.setItem(languageKey, lang);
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
    splitDepositAmount: number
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

    let newSplitVoucher: PaymentVoucher | null = null;
    if (splitDepositAmount > 0) {
      const selectedOffsetVouchers = paymentVouchers.filter((v) =>
        usedDepositIds.has(v.id)
      );
      const isPaymentOnlyExcess =
        selectedOffsetVouchers.length > 0 &&
        selectedOffsetVouchers.every((v) => v.type === 'payment');

      if (isPaymentOnlyExcess) {
        const splitCode = generatePaymentCode(
          'payment',
          voucherData.createdAt,
          paymentVouchers.length + 1
        );
        newSplitVoucher = {
          id: `pv-split-${Date.now()}`,
          code: splitCode,
          type: 'payment',
          partnerType: voucherData.partnerType,
          customerId: voucherData.customerId,
          customerName: voucherData.customerName,
          createdAt: voucherData.createdAt,
          status: 'open',
          isDepositUsed: false,
          allocations: [
            {
              id: 'alloc-round-1',
              refType: 'sales_order',
              refId: 'payment-round',
              refCode: 'Đợt 1',
              refDate: voucherData.createdAt,
              originalAmount: 0,
              allocatedAmount: splitDepositAmount,
              selected: true,
              note: `Tự động tách tiền thanh toán dư từ phiếu ${voucherData.code}`,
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
        newSplitVoucher = {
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
      return newSplitVoucher ? [newSplitVoucher, ...baseList] : baseList;
    });

    if (newSplitVoucher) {
      const splitLabel =
        newSplitVoucher.type === 'payment'
          ? 'phiếu thanh toán mới'
          : 'phiếu đặt cọc mới';
      showToast(
        `Đã lưu ${voucherData.code} và tự động tách ${splitLabel} ${newSplitVoucher.code} (${formatCurrency(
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
      <LanguageProvider language={language} setLanguage={changeLanguage}>
        <main className="grid min-h-dvh place-items-center bg-[#F8FAFC] p-4 text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9]">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 text-center dark:border-[#26334D] dark:bg-[#131C2E]">
            <h1 className="font-semibold">Đã đăng xuất khỏi bản demo ASA</h1>
            <button type="button" onClick={() => setSignedOut(false)}
              className="mt-4 cursor-pointer rounded-lg bg-[#357ABC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3274B8]">
              Mở lại bản demo
            </button>
          </div>
        </main>
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider language={language} setLanguage={changeLanguage}>
      <div className="flex h-dvh flex-col overflow-hidden bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-[#F1F5F9] lg:grid lg:grid-cols-[216px_minmax(0,1fr)]">
        {/* Toast Notification */}
        {toast && (
          <div className="animate-modal-in fixed right-5 top-4 z-50 flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-[13px] font-medium text-[#047857] shadow-lg dark:border-[#059669]/50 dark:bg-[#064E3B] dark:text-[#6EE7B7]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        <WorkspaceSidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          wasteEntryMode={wasteEntryMode}
          onWasteEntryModeChange={changeWasteEntryMode}
          themeMode={themeMode}
          onThemeModeChange={changeThemeMode}
          onLogout={() => setSignedOut(true)}
        />

        <main className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden px-2 py-3 sm:px-3 lg:h-dvh lg:py-5">
          {activeModule === 'payments' ? (
            <PaymentListView
              vouchers={paymentVouchers}
              salesOrders={salesOrders}
              shipments={shipments}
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
    </LanguageProvider>
  );
}

export default App;
