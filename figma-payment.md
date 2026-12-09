# Figma Handoff Specification: Quản Lý Phiếu Thanh Toán / Đặt Cọc (Payment & Deposit Management)

Tài liệu đặc tả kỹ thuật UI/UX chuẩn hóa cho **Figma Auto Layout & Figma MCP**, trích xuất trực tiếp từ mã nguồn React + Tailwind CSS đã chốt (`PaymentListView.tsx`, `PaymentVoucherModal.tsx`) và `design-concept.md`.

---

## 1. Design Tokens

### 1.1. Color Palette (Hex)

| Nhóm | Token Name | Hex | Opacity | Mục đích sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas & Surface** | `bg/canvas` | `#F8FAFC` | 100% | Nền trang List View, nền khu vực Footer |
| | `bg/surface` | `#FFFFFF` | 100% | Nền Card KPI, Filter Bar, Table, Modal |
| | `bg/surface-subtle` | `#F8FAFC` | 100% | Nền Table Header (`<th>`), Input Readonly |
| | `bg/deposit-row` | `#EFF6FF` | 45% | Dòng phiếu Đặt cọc trong bảng phân bổ Thanh toán |
| | `bg/overlay` | `#0F172A` | 40% | Lớp phủ mờ sau Modal (`backdrop-blur: 2px`) |
| **Border** | `border/default` | `#E2E8F0` | 100% | Viền Card, Table, Input, Select |
| | `border/cell-divider` | `#F1F5F9` | 100% | Đường kẻ chia cột & dòng bên trong bảng |
| **Text** | `text/primary` | `#0F172A` | 100% | Tiêu đề, dữ liệu chính, số tiền bán |
| | `text/secondary` | `#334155` / `#475569` | 100% | Label form, nút Secondary |
| | `text/muted` | `#64748B` | 100% | Header bảng, breadcrumb, ngày tháng |
| | `text/placeholder` | `#94A3B8` | 100% | Placeholder, dấu `-` khi không chênh lệch |
| **Thanh toán (Emerald)** | `payment/main` | `#059669` | 100% | Radio Card `Thanh toán`, Card `Thực thu thêm từ khách`, nút `Lưu phiếu` (TT), mã `TT` |
| | `payment/hover` | `#047857` | 100% | Hover nút `Lưu phiếu` (TT), chữ badge `Thanh toán` / `Bán hàng` |
| | `payment/bg` | `#ECFDF5` | 100% | Nền badge `Thanh toán` / `Bán hàng`, nền Radio Card `Thanh toán` (60%) |
| | `payment/border` | `#A7F3D0` | 100% | Viền badge `Thanh toán` / `Bán hàng` |
| **Đặt cọc (Cobalt Blue)** | `deposit/main` | `#2563EB` | 100% | Radio Card `Đặt cọc`, nút `Lưu phiếu` (DC), số tiền đối trừ cọc, mã `DC`, nút `+ Tạo phiếu mới` |
| | `deposit/hover` | `#1D4ED8` | 100% | Hover nút `Lưu phiếu` (DC), chữ badge `Đặt cọc` |
| | `deposit/bg` | `#EFF6FF` | 100% | Nền badge `Đặt cọc`, nền Card `Đối trừ tiền đặt cọc` (70%), nút cộng nhanh |
| | `deposit/border` | `#BFDBFE` | 100% | Viền badge `Đặt cọc`, viền Card `Đối trừ tiền đặt cọc` |
| **Excess & Status** | `excess/bg` | `#FFFBEB` | 100% | Nền Card `Dư cọc tách phiếu DC mới`, nền badge `Open` |
| | `excess/border` | `#FDE68A` | 100% | Viền Card `Dư cọc tách phiếu DC mới`, viền badge `Open` |
| | `excess/text` | `#92400E` / `#B45309` | 100% | Label & giá trị Card `Dư cọc tách phiếu DC mới`, chữ badge `Open` |
| | `status/open-dot` | `#F59E0B` | 100% | Chấm tròn `6×6px` trong badge `Open` |
| | `status/done-dot` | `#10B981` | 100% | Chấm tròn `6×6px` trong badge `Done` |
| | `danger/main` | `#DC2626` | 100% | Icon `Trash2` khi hover, nút `Xóa phiếu` |

### 1.2. Typography (`Be Vietnam Pro`)

Toàn bộ text sử dụng font family **`Be Vietnam Pro`**, bật **`tabular-nums` (`tnum`)** cho tất cả số liệu, ngày tháng và mã phiếu.

| Style Name | Size | Weight | Line Height | Áp dụng |
| :--- | :--- | :--- | :--- | :--- |
| `Heading/Page` | `20px` | SemiBold (`600`) | `28px` | Tiêu đề `Quản lý Phiếu Thanh toán / Đặt cọc` |
| `Heading/Modal` | `16px` | SemiBold (`600`) | `24px` | Tiêu đề Modal `Lập phiếu TT / Đặt cọc` |
| `Deposit/InputBig` | `22px` | Bold (`700`) | `28px` | Ô nhập `Số tiền đặt cọc` |
| `KPI/Value` | `20px` | Bold (`700`) | `28px` | Giá trị chính trên 4 thẻ KPI |
| `Summary/CardValue` | `18px` | Bold (`700`) | `24px` | Giá trị trên 4 thẻ tổng kết Footer |
| `Label/Uppercase` | `11px` | SemiBold (`600`) | `16px` | Table Header (`<th>`), nhãn KPI (`tracking-wider`) |
| `Label/Breadcrumb` | `11.5px` | SemiBold (`600`) | `16px` | `TÀI CHÍNH / THANH TOÁN & ĐẶT CỌC` |
| `Label/Form` | `12px` | Medium (`500`) | `16px` | Label phía trên Input/Select, nhãn Card Footer |
| `Body/Table` | `13px` | Regular (`400`) / Medium (`500`) | `18px` | Nội dung ô bảng, Input, Select, Button |
| `Badge/Small` | `11px` | Medium (`500`) | `16px` | Pill badge Loại phiếu & Trạng thái |

### 1.3. Border Radius, Shadow & Spacing Scale

* **Border Radius:** `6px` (`rounded-md`), `8px` (`rounded-lg`), `12px` (`rounded-xl`), `16px` (`rounded-2xl`), `9999px` (`rounded-full`).
* **Shadows:** `shadow/card` (`0 1px 2px rgba(15,23,42,0.03)`), `shadow/table` (`0 1px 3px rgba(15,23,42,0.04)`), `shadow/modal` (`0 25px 50px -12px rgba(15,23,42,0.25)`).
* **Spacing Scale:** `4px`, `6px`, `8px`, `10px`, `12px`, `14px`, `16px`, `20px`, `24px`.

---

## 2. Cấu Trúc Frame & Auto Layout (Desktop `1440 × 900`)

### Frame 1: `01_Payment_Deposit_List_View` (`1440 × 900`, Fill `#F8FAFC`)

* **Auto Layout Root:** `Vertical`, Padding: `20px 24px`, Gap: `16px`.
* **Layer Hierarchy:**
  1. `Main_Container` (`Vertical`, Width: `Fill (max 1440px)`, Gap: `16px`)
     * `Page_Header` (`Horizontal`, Width: `Fill`, Justify: `Space Between`, Align: `Bottom`)
       * `Header_Left` (`Vertical`, Gap: `4px`):
         * `Breadcrumb`: `TÀI CHÍNH / THANH TOÁN & ĐẶT CỌC` (`11.5px SemiBold Uppercase #64748B`)
         * `Page_Title`: `Quản lý Phiếu Thanh toán / Đặt cọc` (`20px SemiBold #0F172A`)
         * `Page_Subtitle`: `Theo dõi thu chi công nợ khách hàng, ghi nhận đặt cọc và tự động đối trừ thanh toán.` (`12.5px #64748B`)
       * `Btn_Create_Voucher` (`Height: 36px`, Padding: `0 16px`, Radius: `8px`, Fill `#2563EB`): Icon `Plus` + `Tạo phiếu mới` (`#FFFFFF`)
     * `KPI_Grid` (`Horizontal`, Width: `Fill`, Gap: `14px`, 4 equal columns `Fill`)
       * `KPI_Card_1`: `TỔNG SỐ PHIẾU` / `15 phiếu` | Icon `CreditCard (#2563EB)` trên `#EFF6FF`
       * `KPI_Card_2`: `TỔNG ĐÃ THANH TOÁN` / `274.950.000 ₫` (`#059669`) | Icon `DollarSign (#059669)` trên `#ECFDF5`
       * `KPI_Card_3`: `QUỸ CỌC KHẢ DỤNG` / `139.800.000 ₫` (`#2563EB`) | Icon `PiggyBank (#2563EB)` trên `#EFF6FF`
       * `KPI_Card_4`: `PHIẾU ĐANG MỞ (OPEN)` / `2 phiếu` (`#D97706`) | Icon `Clock (#EA580C)` trên `#FFF7ED`
     * `Filter_Bar_Card` (`Vertical`, Padding: `14px`, Gap: `10px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`)
       * `Filter_Title`: Icon `Filter` + `BỘ LỌC & TÌM KIẾM PHIẾU THANH TOÁN / ĐẶT CỌC`
       * `Filter_Controls` (`Horizontal`, Gap: `10px`, Align: `Bottom`):
         * `Field_Keyword` (`Fill`, `36px`): `"Tìm theo mã số phiếu (TT..., DC...) hoặc tên khách hàng..."`
         * `Field_Customer` (`224px Fixed`, `36px`): `"Tất cả khách hàng"` + `ChevronDown`
         * `Field_Type` (`160px Fixed`, `36px`): `"Tất cả loại"` (`Thanh toán` / `Đặt cọc`) + `ChevronDown`
         * `Field_DateRange` (`Hug`, `36px`): `Calendar` + `dd/mm/yyyy – dd/mm/yyyy`
         * `Filter_Actions` (`Horizontal`, Gap: `8px`): `Btn_Search` (`36px`, `#2563EB`) + `Btn_Refresh` (`36×36px`, `#FFFFFF`, Stroke `#E2E8F0`)
     * `Data_Table_Card` (`Vertical`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Clip Content: `ON`)
       * `Table_Header` (`38px`, `#F8FAFC`) + `Table_Body` (10 rows × `40px`, Divider `#F1F5F9`)
       * `Pagination_Bar` (`48px`, `#F8FAFC`, 3-column layout: Left `Hiển thị 1–10 / 15 phiếu` + `Số dòng: [10 v]`, Center `< [1] [2] >`, Right `Trang 1 / 2`)

**Độ rộng các cột Bảng Thanh Toán / Đặt Cọc (Frame 1 — 7 cột):**
| Cột | Width | Căn lề | Ghi chú |
| :--- | :--- | :--- | :--- |
| 1. `MÃ PHIẾU` | `176px` | Trái | `DC` màu `#2563EB`, `TT` màu `#059669`; kèm tag `Đã đối trừ` nếu cọc đã dùng |
| 2. `LOẠI PHIẾU` | `144px` | **Giữa** | Pill badge: `Thanh toán` (`#ECFDF5`/`#047857`) hoặc `Đặt cọc` (`#EFF6FF`/`#1D4ED8`) |
| 3. `KHÁCH HÀNG` | `Fill (min 220px)` | Trái | `line-clamp-1`, Medium `#0F172A` |
| 4. `NGÀY LẬP` | `128px` | Trái | `DD/MM/YYYY`, `#64748B` |
| 5. `TỔNG SỐ TIỀN` | `176px` | Phải | `tabular-nums`, SemiBold `#0F172A` |
| 6. `TRẠNG THÁI` | `128px` | Trái | Pill badge: `● Open` (`#FFFBEB`/`#B45309`) hoặc `● Done` (`#ECFDF5`/`#047857`) |
| 7. `THAO TÁC` | `112px` | Giữa | 3 icon button `28×28px`: `Eye` (Xem), `Pencil` (Sửa), `Trash2` (Xóa) |

---

### Frame 2: `02_Payment_Voucher_Modal` (`1440 × 900` — Chế độ Thanh toán `TT`)

* **Cấu trúc nền:** Frame 1 ở lớp dưới + `Overlay_Backdrop` (`1440×900`, `#0F172A` 40%, Blur `2px`).
* **Container chính:** Căn giữa (`1360 × 820px`), Radius `16px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Shadow `modal`, Auto Layout `Vertical`.
* **Layer Hierarchy:**
  1. `Modal_Header` (`56px`, Padding: `0 24px`, Bottom Stroke `#E2E8F0`, Space Between):
     * Left: Icon Box `32×32px` (`#ECFDF5`, `CreditCard #059669`) + `Lập phiếu TT / Đặt cọc` + Pill `● Done`
     * Right: Close `X` (`32×32px`)
  2. `Step_1_Type_Selector` (`Horizontal`, Padding: `14px 24px`, Gap: `12px`, 2 equal Radio Cards):
     * Card 1 (`Thanh toán (TT)` — **Active**): Border `1px #059669` + Ring `#059669/30`, Bg `#ECFDF5/60`, Icon Box `40×40px` (`#059669`), Radio Dot `#059669`.
     * Card 2 (`Đặt cọc (DC)` — Inactive): Border `1px #E2E8F0`, Bg `#FFFFFF`, Icon Box `#F1F5F9`.
  3. `Header_Form` (`Horizontal`, Padding: `16px 24px`, Gap: `14px`, Bg `#F8FAFC/70`, Bottom Stroke `#E2E8F0`):
     * `Khách hàng *` (`4/12`): Select `36px` + `ChevronDown`
     * `Ngày lập *` (`2/12`): Date input `36px`
     * `Mã phiếu *` (`4/12`): Input `36px` (`TT 07/12/2026-16`) + Button `[Wand2] Tự sinh mã`
     * `Trạng thái` (`2/12`): Select `36px` (`Done` / `Open`) + `ChevronDown`
  4. `Allocation_Section` (`Vertical`, Padding: `16px 24px`, Gap: `12px`, Height: `Fill`):
     * Toolbar: `BẢNG PHÂN BỔ CÔNG NỢ & ĐỐI TRỪ TIỀN CỌC` + Pill `5 chứng từ liên quan` | Hint text bên phải.
     * `Allocation_Table` (`Radius: 12px`, Stroke `#E2E8F0`, 8 cột `min-w: 1060px`, không có banner cảnh báo):
       `STT (48px)` | `Mã đơn hàng / Phiếu liên quan (224px: mã + pill 'Đặt cọc' #EFF6FF hoặc 'Bán hàng' #ECFDF5)` | `Ngày bán / Cọc (128px)` | `Tổng tiền bán (160px: âm màu #2563EB cho cọc, dương #0F172A cho đơn bán)` | `Số tiền thanh toán (176px: input inline cho đơn bán)` | `Chọn (64px: Checkbox accent #2563EB cho cọc, #059669 cho đơn bán)` | `Note (Fill min 180px: input chữ thuần không có dropdown)` | `Chênh lệch (128px: căn giữa, '-' nếu 0)`.
  5. `Footer_Summary_And_Actions` (`Vertical`, Padding: `16px 24px`, Gap: `12px`, Bg `#F8FAFC`, Top Stroke `#E2E8F0`):
     * `Summary_Cards_Row` (`Horizontal`, Gap: `12px`, 4 equal cards `Fill`):
       1. `Tiền đơn hàng thanh toán (2)` (`#FFFFFF`, Stroke `#E2E8F0`, Value `#0F172A` `55.800.000 ₫`)
       2. `Đối trừ tiền đặt cọc` (`#EFF6FF/70`, Stroke `#BFDBFE`, Label `#1D4ED8`, Value `#2563EB` `-65.000.000 ₫`)
       3. `Dư cọc tách phiếu DC mới` (`#FFFBEB`, Stroke `#FDE68A`, Label `#92400E`, Value `#B45309` `9.200.000 ₫`)
       4. `Thực thu thêm từ khách` (`#059669`, Stroke `#059669`, Label `#FFFFFF/90`, Value `#FFFFFF` `0 ₫`)
     * `Action_Buttons_Row` (`Horizontal`, Justify: `End`, Gap: `10px`):
       * `Hủy` (`38px`, `#FFFFFF`, Stroke `#E2E8F0`) + `[✓] Lưu phiếu` (`38px`, min `144px`, `#059669`, chữ trắng)

---

### Frame 3: `03_Deposit_Voucher_Modal` (`1440 × 900` — Chế độ Đặt cọc `DC`)

* **Cấu trúc nền:** Frame 1 ở lớp dưới + `Overlay_Backdrop`.
* **Container chính:** Căn giữa (`1360 × 640px`), Radius `16px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Shadow `modal`, Auto Layout `Vertical`.
* **Layer Hierarchy:**
  1. `Modal_Header` (`56px`): Icon Box `#EFF6FF` (`PiggyBank #2563EB`) + `Lập phiếu TT / Đặt cọc` + Pill `● Done` | Close `X`.
  2. `Step_1_Type_Selector`: Card 1 (`Thanh toán`) Inactive; Card 2 (`Đặt cọc (DC)`) **Active** (Border `#2563EB`, Bg `#EFF6FF/70`, Icon Box `#2563EB`).
  3. `Header_Form` (4 cols): `Khách hàng *`, `Ngày lập *`, `Mã phiếu *` (`DC 07/12/2026-16` + `[Wand2] Tự sinh mã`), `Trạng thái`.
  4. `Deposit_Form_Body` (`Padding: 24px`, Center `max-width: 680px`, Radius `12px`, Bg `#F8FAFC/50`, Stroke `#E2E8F0`, Gap: `20px`):
     * `SỐ TIỀN ĐẶT CỌC *`: Input lớn (`Height: 48px`, Radius `12px`, `22px Bold #2563EB`, suffix `₫`) + dải nút cộng nhanh (`+ 5.000.000`, `+ 10.000.000`, `+ 20.000.000`, `+ 50.000.000` nền `#EFF6FF` viền `#BFDBFE` chữ `#1D4ED8`).
     * `GHI CHÚ ĐẶT CỌC`: Textarea 3 dòng (`Radius: 12px`).
  5. `Modal_Footer` (`Padding: 16px 24px`, Bg `#F8FAFC`, Top Stroke `#E2E8F0`, **không có Card tổng kết**):
     * Chỉ có cụm nút căn phải: `Hủy` (`38px`) + `[✓] Lưu phiếu` (`38px`, min `144px`, `#2563EB`, chữ trắng).

---

## 3. Component Library Cần Tạo Trước Trên Figma

1. **`Button`**: `PrimaryBlue` (`#2563EB`), `PrimaryEmerald` (`#059669`), `Secondary` (`#FFFFFF`, `#E2E8F0`), `QuickAmountPill` (`#EFF6FF`, `#BFDBFE`, `#1D4ED8`), `IconOnly` (`Eye`, `Pencil`, `Trash2`).
2. **`Radio_Type_Card`**: `PaymentActive` (`#059669` / `#ECFDF5`), `DepositActive` (`#2563EB` / `#EFF6FF`), `Inactive` (`#FFFFFF` / `#E2E8F0`).
3. **`Voucher_Type_Badge`**: `Thanh toán` (`#ECFDF5`/`#047857`), `Đặt cọc` (`#EFF6FF`/`#1D4ED8`).
4. **`Voucher_Status_Badge`**: `Open` (`#FFFBEB`/`#B45309`), `Done` (`#ECFDF5`/`#047857`).
5. **`Payment_Summary_Card`**: 4 variants (`White`, `BlueTint`, `AmberTint`, `EmeraldSolid`).

---

## 4. Prompts Dành Cho Claude (Figma MCP / Figma AI)

### Prompt 1 — Vẽ Frame `01_Payment_Deposit_List_View`

```text
Hãy tạo trên Figma một Frame Desktop kích thước 1440×900 tên là "01_Payment_Deposit_List_View" theo phong cách Modern Industrial Swiss Grid, sử dụng font "Be Vietnam Pro" (tabular-nums cho số liệu) và Auto Layout toàn phần.

1. Design Tokens:
- Canvas: #F8FAFC | Surface: #FFFFFF | Table Header: #F8FAFC | Border: #E2E8F0 | Cell Divider: #F1F5F9
- Thanh toán (TT): #059669 / #ECFDF5 / #A7F3D0 | Đặt cọc (DC): #2563EB / #EFF6FF / #BFDBFE

2. Cấu trúc Auto Layout dọc (Padding 20px 24px, Gap 16px, không có thanh topbar):
- Page Header (Space Between, Align Bottom):
  + Trái: Breadcrumb "TÀI CHÍNH / THANH TOÁN & ĐẶT CỌC" (11.5px SemiBold Uppercase #64748B), Title "Quản lý Phiếu Thanh toán / Đặt cọc" (20px SemiBold #0F172A), Subtitle "Theo dõi thu chi công nợ khách hàng, ghi nhận đặt cọc và tự động đối trừ thanh toán." (12.5px #64748B).
  + Phải: Button "+ Tạo phiếu mới" (36px, Radius 8px, Fill #2563EB, Text #FFFFFF).

- 4 Thẻ KPI (Gap 14px, 4 cột bằng nhau, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0, Padding 14px 16px):
  + "TỔNG SỐ PHIẾU" / "15 phiếu" + Icon CreditCard (#2563EB) nền #EFF6FF.
  + "TỔNG ĐÃ THANH TOÁN" / "274.950.000 ₫" (#059669) + Icon DollarSign (#059669) nền #ECFDF5.
  + "QUỸ CỌC KHẢ DỤNG" / "139.800.000 ₫" (#2563EB) + Icon PiggyBank (#2563EB) nền #EFF6FF.
  + "PHIẾU ĐANG MỞ (OPEN)" / "2 phiếu" (#D97706) + Icon Clock (#EA580C) nền #FFF7ED.

- Filter Bar Card (Padding 14px, Gap 10px, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0):
  + Tiêu đề: Icon Filter + "BỘ LỌC & TÌM KIẾM PHIẾU THANH TOÁN / ĐẶT CỌC".
  + Hàng input (Gap 10px, Align Bottom):
    * "Từ khóa tìm kiếm" (Fill, 36px, placeholder "Tìm theo mã số phiếu (TT..., DC...) hoặc tên khách hàng...")
    * "Khách hàng" (224px, 36px, "Tất cả khách hàng" + ChevronDown)
    * "Loại phiếu" (160px, 36px, "Tất cả loại" + ChevronDown)
    * "Khoảng ngày (Từ – Đến)" (1 khung, 36px, Calendar + "dd/mm/yyyy – dd/mm/yyyy")
    * Nút "Tìm kiếm" (36px, #2563EB) + Nút icon Làm mới (36×36px, stroke #E2E8F0).

- Data Table Card (Radius 12px, Fill #FFFFFF, Stroke #E2E8F0):
  + 7 cột (Header 38px #F8FAFC, 10 dòng dữ liệu 40px):
    MÃ PHIẾU (176px, DC màu #2563EB, TT màu #059669, có tag nhỏ "Đã đối trừ" cho cọc đã dùng) | LOẠI PHIẾU (144px, CĂN GIỮA, pill badge "Thanh toán" #ECFDF5/#047857 và "Đặt cọc" #EFF6FF/#1D4ED8) | KHÁCH HÀNG (Fill) | NGÀY LẬP (128px, 07/12/2026) | TỔNG SỐ TIỀN (176px, căn phải SemiBold) | TRẠNG THÁI (128px, pill "● Done" xanh và "● Open" vàng) | THAO TÁC (112px, 3 icon: Eye, Pencil, Trash2).
  + Pagination Bar (48px, #F8FAFC): Trái "Hiển thị 1–10 / 15 phiếu" + "Số dòng: 10"; Giữa "< [1] [2] >"; Phải "Trang 1 / 2".
```

### Prompt 2 — Vẽ Frame `02_Payment_Voucher_Modal`

```text
Hãy nhân bản Frame "01_Payment_Deposit_List_View" thành Frame "02_Payment_Voucher_Modal" (1440×900), phủ Overlay (#0F172A 40%, Blur 2px), và vẽ ở giữa màn hình Modal kích thước 1360×820px (Radius 16px, Fill #FFFFFF, Stroke #E2E8F0, Shadow Modal) với font "Be Vietnam Pro" (tabular-nums) và Auto Layout dọc:

1. Header (56px, Padding 0 24px, Bottom Stroke #E2E8F0):
- Trái: Icon Box 32×32px (#ECFDF5, CreditCard #059669) + "Lập phiếu TT / Đặt cọc" + Pill "● Done" (#ECFDF5/#047857).
- Phải: Nút đóng "X".

2. Bước 1 — 2 Radio Card chọn loại phiếu (Padding 14px 24px, Gap 12px):
- Card 1 "Thanh toán (TT)" (ACTIVE): Border #059669, nền #ECFDF5/60, icon box #059669 chữ trắng, chấm radio #059669. Mô tả "Thu tiền các phiếu bán hàng chưa thanh toán và tự động đối trừ phiếu đặt cọc khả dụng."
- Card 2 "Đặt cọc (DC)" (Inactive): Border #E2E8F0, nền #FFFFFF, icon box #F1F5F9.

3. Header Form (Padding 16px 24px, Bg #F8FAFC/70, Gap 14px, 4 cột):
- "Khách hàng *" (33%): "KH-001 — Siêu thị Mini Mart An Khang" + ChevronDown.
- "Ngày lập *" (17%): "07/12/2026".
- "Mã phiếu *" (33%): "TT 07/12/2026-16" + nút "[Wand2] Tự sinh mã".
- "Trạng thái" (17%): "Done" + ChevronDown.

4. Bảng phân bổ công nợ & đối trừ tiền cọc (Padding 16px 24px, không có banner cảnh báo):
- Toolbar: "BẢNG PHÂN BỔ CÔNG NỢ & ĐỐI TRỪ TIỀN CỌC" + Pill "4 chứng từ liên quan" | Phải: text nhỏ "Tick chọn để đưa vào kỳ thanh toán · Có thể sửa trực tiếp số tiền thanh toán từng dòng".
- Bảng 8 cột (Radius 12px, Stroke #E2E8F0):
  STT (48px) | Mã đơn hàng / Phiếu liên quan (224px) | Ngày bán / Cọc (128px) | Tổng tiền bán (160px) | Số tiền thanh toán (176px) | Chọn (64px) | Note (Fill, input chữ thuần không mũi tên dropdown) | Chênh lệch (128px, căn giữa, "-").
- Điền 3 dòng Đặt cọc âm màu #2563EB (-10.000.000 ₫, -20.000.000 ₫, -35.000.000 ₫, pill "Đặt cọc" #EFF6FF, checkbox #2563EB) và 2 dòng Bán hàng (31.200.000 ₫ và 24.600.000 ₫, pill "Bán hàng" #ECFDF5, checkbox #059669).

5. Footer 4 Card + Nút hành động (Padding 16px 24px, Bg #F8FAFC, Top Stroke #E2E8F0, Gap 12px):
- Hàng trên gồm 4 Card bằng nhau (Gap 12px, Radius 12px):
  + Card 1 (#FFFFFF, Stroke #E2E8F0): "Tiền đơn hàng thanh toán (2)" / "55.800.000 ₫" (#0F172A)
  + Card 2 (#EFF6FF/70, Stroke #BFDBFE): "Đối trừ tiền đặt cọc" (#1D4ED8) / "-65.000.000 ₫" (#2563EB)
  + Card 3 (#FFFBEB, Stroke #FDE68A): "Dư cọc tách phiếu DC mới" (#92400E) / "9.200.000 ₫" (#B45309)
  + Card 4 (Solid #059669): "Thực thu thêm từ khách" (trắng mờ 90%) / "0 ₫" (trắng đậm)
- Hàng dưới căn phải (Gap 10px): Nút "Hủy" (38px, #FFFFFF) + Nút "[✓] Lưu phiếu" (38px, min 144px, #059669, chữ trắng).
```

### Prompt 3 — Vẽ Frame `03_Deposit_Voucher_Modal`

```text
Hãy nhân bản Frame "02_Payment_Voucher_Modal" thành Frame "03_Deposit_Voucher_Modal" (1440×900), giữ Modal ở giữa kích thước 1360×640px (Radius 16px, Fill #FFFFFF) ở chế độ chọn "Đặt cọc (DC)":

1. Header (56px): Icon Box #EFF6FF (PiggyBank #2563EB) + "Lập phiếu TT / Đặt cọc" + Pill "● Done" | Phải: "X".

2. Bước 1 — 2 Radio Card:
- Card 1 "Thanh toán (TT)" (Inactive, Stroke #E2E8F0, #FFFFFF).
- Card 2 "Đặt cọc (DC)" (ACTIVE): Border #2563EB, nền #EFF6FF/70, icon box #2563EB chữ trắng, chấm radio #2563EB.

3. Header Form (4 cột):
- "Khách hàng *": "KH-001 — Siêu thị Mini Mart An Khang" + ChevronDown.
- "Ngày lập *": "07/12/2026".
- "Mã phiếu *": "DC 07/12/2026-16" + nút "[Wand2] Tự sinh mã".
- "Trạng thái": "Done" + ChevronDown.

4. Nội dung Đặt cọc (Padding 24px, khung giữa max-width 680px, Radius 12px, Bg #F8FAFC/50, Stroke #E2E8F0, Padding 24px, Gap 20px):
- "SỐ TIỀN ĐẶT CỌC *": Input lớn height 48px, Radius 12px, Stroke #CBD5E1, số "0" màu #2563EB (22px Bold) căn phải kèm chữ "₫". Bên dưới là hàng "Cộng nhanh:" với 4 pill "+ 5.000.000", "+ 10.000.000", "+ 20.000.000", "+ 50.000.000" (nền #EFF6FF, viền #BFDBFE, chữ #1D4ED8).
- "GHI CHÚ ĐẶT CỌC": Textarea 3 dòng, Radius 12px, placeholder "VD: Khách chuyển khoản đặt cọc lô hàng tuần 2 tháng 12...".

5. Footer (Padding 16px 24px, Bg #F8FAFC, Top Stroke #E2E8F0, KHÔNG có card tổng kết):
- Căn phải (Gap 10px): Nút "Hủy" (38px, #FFFFFF) + Nút "[✓] Lưu phiếu" (38px, min 144px, #2563EB, chữ trắng).
```

