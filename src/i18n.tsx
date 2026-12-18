import { createContext, useContext, useEffect, useState } from 'react';
import type { Language } from './types';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (vi: string, en: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: 'vi',
  setLanguage: () => {},
  t: (vi) => vi,
});

const VI_TO_EN: Record<string, string> = {
  // Navigation & Settings
  'Chuyến xe': 'Shipments',
  'Phiếu bán hàng': 'Sales Orders',
  'Thanh toán / Cọc': 'Payments / Deposits',
  'Cài đặt': 'Settings',
  'Đăng xuất': 'Log out',
  'Giao diện hiển thị': 'Appearance',
  'Sáng': 'Light',
  'Tối': 'Dark',
  'Ngôn ngữ': 'Language',
  'Cách nhập rác hủy': 'Waste entry mode',
  'Theo từng sản phẩm': 'Per product',
  'Tổng theo chuyến xe': 'Total per shipment',
  'Áp dụng cho chuyến xe mới.': 'Applies to new shipments.',
  'Áp dụng ngay cho toàn bộ giao diện.': 'Applies immediately across the entire UI.',
  'Chuyển đổi ngôn ngữ hiển thị toàn hệ thống.': 'Switch display language across the app.',
  'Xác nhận': 'Confirm',
  'Đóng': 'Close',
  'Đóng (Esc)': 'Close (Esc)',
  'Cập nhật': 'Update',

  // Payment Voucher Modal & List
  'Thanh toán': 'Payment',
  'Đặt cọc': 'Deposit',
  'Phiếu chi': 'Expense',
  'Lập phiếu thanh toán': 'Create payment voucher',
  'Lập phiếu đặt cọc': 'Create deposit voucher',
  'Lập phiếu chi': 'Create expense voucher',
  'Phiếu thanh toán': 'Payment vouchers',
  'Phiếu đặt cọc': 'Deposit vouchers',
  'Phiếu mua hàng': 'Purchase shipments',
  'Loại phiếu': 'Voucher type',
  'Chọn loại phiếu': 'Select voucher type',
  'Tìm loại phiếu': 'Search voucher type',
  'Mã phiếu': 'Voucher code',
  'Tự sinh sau khi tạo': 'Auto-generated',
  'Khách hàng': 'Partner',
  'Chọn hoặc tìm khách hàng': 'Select or search partner',
  'Ngày lập': 'Created date',
  'Chứng từ chi tiền': 'Expense documents',
  'Chứng từ đặt cọc': 'Deposit documents',
  'Chứng từ thanh toán': 'Payment documents',
  'Tải lại danh sách': 'Reload list',
  'Lấy danh sách chứng từ': 'Load documents',
  'Số Tiền': 'Amount',
  'Số Tiền Thanh Toán': 'Payable Amount',
  'Tổng cộng': 'Total',
  'STT': 'No.',
  'Mã chứng từ / Đợt': 'Document / Round',
  'Ngày': 'Date',
  'Chọn': 'Select',
  'Thêm dòng': 'Add row',
  'Xóa dòng': 'Delete row',
  'Xóa đợt': 'Delete round',
  'Ghi chú': 'Note',
  'Nhập ghi chú phiếu chi': 'Enter expense voucher note',
  'Nhập ghi chú phiếu đặt cọc': 'Enter deposit voucher note',
  'Nhập ghi chú phiếu thanh toán': 'Enter payment voucher note',
  'Lưu phiếu': 'Save voucher',
  'Tổng tiền hàng': 'Total goods',
  'Tổng tiền phiếu đã chọn': 'Selected vouchers total',
  'Tiền phải thanh toán': 'Amount payable',
  'Tổng tiền': 'Total amount',
  'Đã sử dụng': 'Used',
  'Chưa sử dụng': 'Unused',
  'Đã thanh toán': 'Paid',
  'Chờ thanh toán': 'Pending',
  'Đã dùng': 'Used',
  'Chi trực tiếp': 'Direct expense',
  'Đã đối trừ': 'Offset',
  'Chưa đối trừ': 'Not offset',
  'Đã trả đủ': 'Fully paid',
  'Chọn khách hàng để xem chứng từ.': 'Select a partner to view documents.',
  'Không có phiếu thanh toán khả dụng.': 'No available payment vouchers.',
  'Không có phiếu đặt cọc khả dụng.': 'No available deposit vouchers.',
  'Không có phiếu mua hàng cần thanh toán.': 'No unpaid purchase shipments.',
  'Không có phiếu bán hàng cần thanh toán.': 'No unpaid sales orders.',
  'Vui lòng chọn Khách hàng trước khi lấy danh sách chứng từ.': 'Please select a partner before loading documents.',
  'Vui lòng chọn Khách hàng.': 'Please select a partner.',
  'Vui lòng chọn Ngày lập phiếu.': 'Please select voucher date.',
  'Vui lòng nhập Số tiền đặt cọc lớn hơn 0.': 'Please enter deposit amount greater than 0.',
  'Vui lòng chọn ít nhất 1 phiếu mua hàng / đặt cọc hoặc nhập số tiền chi.': 'Please select at least 1 purchase / deposit voucher or enter an expense amount.',
  'Vui lòng chọn ít nhất 1 phiếu bán hàng / đặt cọc hoặc nhập số tiền thanh toán.': 'Please select at least 1 sales order / deposit or enter a payment amount.',

  // Common units
  'Thùng': 'Box',
  'Ký': 'Kg',
  'Bó': 'Bunch',
  'Gói': 'Pack',
  'Túi': 'Bag',
  'Chi phí bốc xếp tại kho': 'Warehouse loading & unloading fee',

  // List views, headers, pagination, filters
  'Quản lý Phiếu Thanh toán / Đặt cọc': 'Payment & Deposit Vouchers',
  'Danh sách Phiếu bán hàng': 'Sales Order List',
  'Danh sách chuyến xe': 'Shipment List',
  'Tạo phiếu mới': 'Create voucher',
  'Tạo phiếu bán hàng': 'Create sales order',
  'Tạo phiếu bán hàng mới': 'Create new sales order',
  'Tạo chuyến xe': 'Create shipment',
  'Tạo chuyến xe mới': 'Create new shipment',
  'Mã phiếu hoặc tên đối tác': 'Voucher code or partner name',
  'Tìm theo tên hoặc mã phiếu...': 'Search by name or order code...',
  'Tìm theo tên, mã số hoặc biển số xe...': 'Search by name, code or license plate...',
  'Từ khóa tìm kiếm': 'Search keyword',
  'Từ ngày': 'From date',
  'Đến ngày': 'To date',
  'Xóa khoảng ngày': 'Clear date range',
  'Tất cả': 'All',
  'Tất cả khách hàng': 'All customers',
  'Tất cả nhà cung cấp': 'All suppliers',
  'Tất cả loại': 'All types',
  'Lọc khách hàng': 'Filter customer',
  'Lọc nhà cung cấp': 'Filter supplier',
  'Lọc loại phiếu': 'Filter voucher type',
  'Xóa lựa chọn': 'Clear selection',
  'Không tìm thấy kết quả phù hợp': 'No matching results found',
  'Không tìm thấy phiếu thanh toán / đặt cọc nào phù hợp.': 'No payment or deposit vouchers found.',
  'Không tìm thấy phiếu bán hàng nào phù hợp với điều kiện lọc.': 'No sales orders match the selected filters.',
  'Không tìm thấy chuyến xe nào phù hợp với điều kiện lọc.': 'No shipments match the selected filters.',
  'Tổng số tiền': 'Total amount',
  'Trạng thái': 'Status',
  'Thao tác': 'Action',
  'Hiển thị': 'Showing',
  'phiếu': 'vouchers',
  'chuyến xe': 'shipments',
  'Số dòng:': 'Rows:',
  'Số dòng mỗi trang': 'Rows per page',
  'Trang': 'Page',
  'Trang trước': 'Previous page',
  'Trang sau': 'Next page',
  'Ngày lập:': 'Created:',
  'Ngày bán:': 'Sale date:',
  'Ngày nhập:': 'Import date:',
  'Xem chi tiết': 'View details',
  'Chỉnh sửa': 'Edit',
  'Chỉnh sửa phiếu': 'Edit voucher',
  'Chỉnh sửa phiếu bán hàng': 'Edit sales order',
  'Chỉnh sửa chuyến xe': 'Edit shipment',

  // Shipment & Sales Order & Picker Modals
  'Thông tin chung': 'General information',
  'Nhà cung cấp': 'Supplier',
  'Chọn nhà cung cấp': 'Select supplier',
  'Ngày nhập': 'Import date',
  'Ngày bán': 'Sale date',
  'Mã chuyến xe': 'Shipment code',
  'Biển số xe': 'License plate',
  'Xác nhận chuyến xe': 'Confirm shipment',
  'Hoàn thành': 'Completed',
  'Đang mở': 'Open',
  'Đang xử lý': 'In progress',
  'Đã hủy': 'Cancelled',
  'Chi tiết chuyến xe': 'Shipment details',
  'Chi tiết phiếu bán hàng': 'Sales order details',
  'Chi tiết hàng hóa': 'Product details',
  'Lịch sử thanh toán': 'Payment history',
  'Danh sách hàng hóa': 'Product list',
  'Chi phí chuyến xe': 'Shipment expenses',
  'Tổng hàng': 'Total qty',
  'Tiền hàng': 'Goods amt',
  'Tổng rác': 'Total waste',
  'Tiền rác': 'Waste amt',
  'Chi phí chuyến': 'Expenses',
  'Tổng số lượng': 'Total qty',
  'Tổng SL': 'Total qty',
  'Tên hàng': 'Product',
  'Tên hàng hóa': 'Product name',
  'Mã hàng': 'Code',
  'Đơn vị': 'Unit',
  'Mã user nhập': 'User code',
  'Mã nội bộ...': 'Internal code...',
  'Số lượng': 'Quantity',
  'SL tồn': 'Available',
  'SL tồn:': 'Available:',
  'Giá nhập': 'Import price',
  'Đơn giá': 'Unit price',
  'Thành tiền': 'Amount',
  'Rác hủy': 'Waste',
  'SL rác hủy': 'Waste qty',
  'Xóa': 'Delete',
  'Xóa dòng hàng hóa': 'Remove item',
  'Xóa chi phí': 'Delete expense',
  'Tên chi phí': 'Expense name',
  'Nhập tên chi phí...': 'Enter expense name...',
  'Nhập tên chi phí (VD: Bốc xếp, cầu đường...)': 'Enter expense name (e.g. Loading, toll...)',
  'Ghi chú...': 'Note...',
  'Nhập ghi chú...': 'Enter note...',
  'Nhập ghi chú chuyến xe': 'Enter shipment note',
  'Nhập ghi chú phiếu bán hàng': 'Enter sales order note',
  'Thêm hàng hóa': 'Add products',
  'Thêm chi phí': 'Add expense',
  'Thêm từ chuyến xe': 'Add from shipments',
  'Chưa có hàng hóa nào.': 'No products yet.',
  'Chưa có chi phí phát sinh.': 'No expenses yet.',
  'Chưa có hàng hóa xuất bán.': 'No items sold yet.',
  'Chưa có phiếu thanh toán liên quan.': 'No related payment vouchers yet.',
  'Mã phiếu thanh toán': 'Payment voucher',
  'Tiền phân bổ': 'Allocated',
  'Chủ hàng / Chuyến xe': 'Supplier / Shipment',
  'Lưu chuyến xe': 'Save shipment',
  'Lưu phiếu bán hàng': 'Save sales order',
  'Chọn hàng hóa từ danh mục': 'Select products from catalog',
  'Thêm hàng hóa từ Chuyến xe': 'Add products from Shipments',
  'Thêm chi phí chuyến xe': 'Add shipment expenses',
  'Tìm mã hoặc tên hàng': 'Search product code or name',
  'Tìm theo mã hoặc tên hàng hóa': 'Search by product code or name',
  'Tìm theo mã chuyến xe, mã hàng, tên hàng hoặc nhà cung cấp': 'Search by shipment code, product code, name or supplier',
  'Tìm lô hàng…': 'Search lots…',
  'Đã chọn:': 'Selected:',
  'mặt hàng': 'items',
  'Chọn tất cả mặt hàng đang hiển thị': 'Select all visible products',
  'Chọn tất cả dòng đang hiển thị': 'Select all visible rows',
  'Không tìm thấy lô hàng tồn nào phù hợp.': 'No matching available lots found.',
  'Có lô hàng nhập số lượng vượt tồn.': 'Some lots exceed available stock.',
  'Nhập số lượng và đơn giá cho các lô cần thêm.': 'Enter quantity and unit price for lots to add.',
  'Xác nhận thêm': 'Confirm add',
  'Tổng chi phí thêm:': 'Total added expenses:',
  'Tổng:': 'Total:',
  'Chọn khách hàng': 'Select customer',
  'Điều hướng chính': 'Main navigation',
  'Đóng menu': 'Close menu',
  'Mở menu': 'Open menu',
  'Đóng cài đặt': 'Close settings',
  'Đã đăng xuất khỏi bản demo ASA': 'Signed out of ASA demo',
  'Mở lại bản demo': 'Reopen demo',
};

const PATTERN_RULES: Array<[RegExp, (...args: string[]) => string]> = [
  [/^(\d+)\s+phiếu$/, (_m, n) => `${n} vouchers`],
  [/^(\d+)\s+dòng$/, (_m, n) => `${n} rows`],
  [/^(\d+)\s+món$/, (_m, n) => `${n} items`],
  [/^(\d+)\s+lô hàng$/, (_m, n) => `${n} lots`],
  [/^Phiếu\s+Đặt cọc\s*·\s*(.+)$/, (_m, c) => `Deposit · ${c}`],
  [/^Phiếu\s+Chi\s*·\s*(.+)$/, (_m, c) => `Expense · ${c}`],
  [/^Phiếu\s+TT\s*·\s*(.+)$/, (_m, c) => `Payment · ${c}`],
  [/^Phiếu bán\s*·\s*(.+)$/, (_m, c) => `Sales order · ${c}`],
  [/^Chi tiết\s*·\s*(.+)$/, (_m, c) => `Details · ${c}`],
  [/^Ngày lập:\s*(.+)$/, (_m, d) => `Created: ${d}`],
  [/^Ngày bán:\s*(.+)$/, (_m, d) => `Sale date: ${d}`],
  [/^Ngày nhập:\s*(.+)$/, (_m, d) => `Import date: ${d}`],
  [/^Chi phí\s*#(\d+)$/, (_m, n) => `Expense #${n}`],
  [/^Tối đa\s+(.+)$/, (_m, s) => `Max ${s}`],
  [/^Số lượng\s*\((.+)\)$/, (_m, u) => `Quantity (${u})`],
  [/^Xác nhận\s*\((\d+)\)$/, (_m, n) => `Confirm (${n})`],
  [/^Tên đợt thanh toán\s+(\d+)$/, (_m, n) => `Payment round ${n}`],
  [/^Chọn\s+(.+)$/, (_m, s) => `Select ${s}`],
  [/^Đã dùng\s+(.+?)\s*·\s*Còn\s+(.+)$/, (_m, a, b) => `Used ${a} · Left ${b}`],
  [/^Dùng cọc\s+(.+)$/, (_m, a) => `Deposit used ${a}`],
  [/^Còn thiếu\s+(.+)$/, (_m, a) => `Short ${a}`],
  [
    /^Không thể lưu phiếu vì còn chênh lệch\s+(.+)\s+chưa thanh toán đủ\.$/,
    (_m, a) => `Cannot save voucher because ${a} remains unpaid.`,
  ],
  [
    /^Số tiền chi \((.+)\) phải bằng tổng tiền phiếu đã chọn \((.+)\)\.$/,
    (_m, a, b) => `Expense amount (${a}) must equal selected vouchers total (${b}).`,
  ],
];

const VI_CHAR_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
const CACHE_STORAGE_KEY = 'asa.i18n-cache.en';

const autoCache: Record<string, string> = (() => {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
})();

const pendingKeys = new Set<string>();
const failedKeys = new Set<string>();
const listeners = new Set<() => void>();
let notifyTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleNotify() {
  if (notifyTimer) return;
  notifyTimer = setTimeout(() => {
    notifyTimer = null;
    listeners.forEach((cb) => cb());
  }, 60);
}

function saveAutoCache() {
  try {
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(autoCache));
  } catch {
    // Ignore storage quota errors
  }
}

async function fetchGoogleTranslate(text: string): Promise<string | null> {
  const apiKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GOOGLE_TRANSLATE_API_KEY;
  if (apiKey) {
    const res = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: text, source: 'vi', target: 'en', format: 'text' }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data?.translations?.[0]?.translatedText ?? null;
  }

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=vi&tl=en&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  if (!Array.isArray(data?.[0])) return null;
  return data[0].map((part: unknown[]) => (typeof part?.[0] === 'string' ? part[0] : '')).join('');
}

function queueAutoTranslate(core: string) {
  if (pendingKeys.has(core) || failedKeys.has(core) || autoCache[core]) return;
  pendingKeys.add(core);
  fetchGoogleTranslate(core)
    .then((translated) => {
      if (translated && translated.trim() && translated.trim() !== core) {
        autoCache[core] = translated.trim();
        saveAutoCache();
        scheduleNotify();
      } else {
        failedKeys.add(core);
      }
    })
    .catch(() => {
      failedKeys.add(core);
    })
    .finally(() => {
      pendingKeys.delete(core);
    });
}

export function translateText(raw: string, allowAutoFetch = true): string {
  const leading = raw.match(/^\s*/)?.[0] ?? '';
  const trailing = raw.match(/\s*$/)?.[0] ?? '';
  const core = raw.trim();
  if (!core) return raw;

  if (VI_TO_EN[core]) {
    return `${leading}${VI_TO_EN[core]}${trailing}`;
  }

  for (const [regex, replacer] of PATTERN_RULES) {
    const match = core.match(regex);
    if (match) {
      return `${leading}${replacer(...match)}${trailing}`;
    }
  }

  if (autoCache[core]) {
    return `${leading}${autoCache[core]}${trailing}`;
  }

  if (allowAutoFetch && VI_CHAR_RE.test(core) && core.length <= 250) {
    queueAutoTranslate(core);
  }

  return raw;
}

const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'INPUT', 'TEXTAREA', 'SELECT']);

const originalTextMap = new WeakMap<Text, { original: string; lastTranslated?: string }>();
const originalAttrMap = new WeakMap<Element, Record<string, { original: string; lastTranslated?: string }>>();

function processTextNode(node: Text, lang: Language) {
  const parentTag = node.parentElement?.tagName;
  if (parentTag && SKIP_TAGS.has(parentTag)) return;

  const current = node.nodeValue ?? '';
  if (!current.trim()) return;

  if (lang === 'vi') {
    const record = originalTextMap.get(node);
    if (record && current === record.lastTranslated) {
      node.nodeValue = record.original;
      record.lastTranslated = undefined;
    }
    return;
  }

  let record = originalTextMap.get(node);
  if (!record || current !== record.lastTranslated) {
    record = { original: current };
    originalTextMap.set(node, record);
  }

  const translated = translateText(record.original);
  if (translated !== current) {
    record.lastTranslated = translated;
    node.nodeValue = translated;
  }
}

function processElementAttrs(el: Element, lang: Language) {
  let attrRecords = originalAttrMap.get(el);

  for (const attr of TRANSLATABLE_ATTRS) {
    const current = el.getAttribute(attr);
    if (current === null || !current.trim()) continue;

    if (lang === 'vi') {
      const rec = attrRecords?.[attr];
      if (rec && current === rec.lastTranslated) {
        el.setAttribute(attr, rec.original);
        rec.lastTranslated = undefined;
      }
      continue;
    }

    if (!attrRecords) {
      attrRecords = {};
      originalAttrMap.set(el, attrRecords);
    }

    let rec = attrRecords[attr];
    if (!rec || current !== rec.lastTranslated) {
      rec = { original: current };
      attrRecords[attr] = rec;
    }

    const translated = translateText(rec.original);
    if (translated !== current) {
      rec.lastTranslated = translated;
      el.setAttribute(attr, translated);
    }
  }
}

function walkAndApply(root: Node, lang: Language) {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, lang);
    return;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    processElementAttrs(root as Element, lang);
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let current: Node | null = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      processTextNode(current as Text, lang);
    } else if (current.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(current as Element, lang);
    }
    current = walker.nextNode();
  }
}

export function LanguageProvider({
  language,
  setLanguage,
  children,
}: {
  language: Language;
  setLanguage: (lang: Language) => void;
  children: React.ReactNode;
}) {
  const [, setCacheTick] = useState(0);
  const t = (vi: string, en: string) => (language === 'en' ? en : vi);

  useEffect(() => {
    if (language !== 'en') return;
    const onTranslated = () => setCacheTick((n) => n + 1);
    listeners.add(onTranslated);
    return () => {
      listeners.delete(onTranslated);
    };
  }, [language]);

  useEffect(() => {
    let isApplying = false;

    const applyAll = () => {
      if (isApplying) return;
      isApplying = true;
      try {
        walkAndApply(document.body, language);
      } finally {
        isApplying = false;
      }
    };

    applyAll();

    if (language !== 'en') return;

    const onTranslated = () => applyAll();
    listeners.add(onTranslated);

    const observer = new MutationObserver((mutations) => {
      if (isApplying) return;
      isApplying = true;
      try {
        for (const m of mutations) {
          if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
            processTextNode(m.target as Text, 'en');
          } else if (m.type === 'attributes' && m.target.nodeType === Node.ELEMENT_NODE) {
            processElementAttrs(m.target as Element, 'en');
          } else if (m.type === 'childList') {
            m.addedNodes.forEach((node) => walkAndApply(node, 'en'));
          }
        }
      } finally {
        isApplying = false;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });

    return () => {
      listeners.delete(onTranslated);
      observer.disconnect();
    };
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

