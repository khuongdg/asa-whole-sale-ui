# Figma Handoff Specification: Quản Lý Phiếu Bán Hàng (Sales Order Management)

Tài liệu đặc tả kỹ thuật UI/UX chuẩn hóa cho **Figma Auto Layout & Figma MCP**, trích xuất trực tiếp từ mã nguồn React + Tailwind CSS đã chốt (`SalesOrderListView.tsx`, `SalesOrderModal.tsx`, `ShipmentLotPickerModal.tsx`) và `design-concept.md`.

---

## 1. Design Tokens

### 1.1. Color Palette (Hex)

| Nhóm | Token Name | Hex | Opacity | Mục đích sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas & Surface** | `bg/canvas` | `#F8FAFC` | 100% | Nền trang List View, nền khu vực Footer tổng kết |
| | `bg/surface` | `#FFFFFF` | 100% | Nền Card KPI, Filter Bar, Table, Modal |
| | `bg/surface-subtle` | `#F8FAFC` | 100% | Nền Table Header (`<th>`), Footer bảng, Input Readonly |
| | `bg/selected-row` | `#EFF6FF` | 60% | Hàng được tick chọn trong Popup chọn lô chuyến xe |
| | `bg/error-row` | `#FEF2F2` | 60% | Hàng nhập vượt tồn kho trong Popup chọn lô chuyến xe |
| | `bg/overlay` | `#0F172A` | 40% | Lớp phủ mờ sau Modal (`backdrop-blur: 2px`) |
| **Border** | `border/default` | `#E2E8F0` | 100% | Viền Card, Table, Input, Select, Tag `Chuyến xe / Chủ hàng` |
| | `border/cell-divider` | `#F1F5F9` | 100% | Đường kẻ chia cột & dòng bên trong bảng |
| | `border/primary-tint` | `#BFDBFE` | 100% | Viền thẻ `Tổng tiền bán hàng`, nút Soft Primary |
| **Text** | `text/primary` | `#0F172A` | 100% | Tiêu đề, dữ liệu chính, tên khách hàng, giá trị KPI |
| | `text/secondary` | `#334155` / `#475569` | 100% | Label form, nút Secondary, tag `HA445 / Hà` |
| | `text/muted` | `#64748B` | 100% | Header bảng, breadcrumb, đơn vị (`kg`, `phiếu`) |
| | `text/placeholder` | `#94A3B8` | 100% | Placeholder, icon tìm kiếm, đơn vị mờ trong bảng |
| **Brand / Primary** | `primary/main` | `#2563EB` | 100% | Nút chính (`Tạo phiếu bán hàng`, `Lưu`, `Cập nhật`), Mã phiếu |
| | `primary/hover` | `#1D4ED8` | 100% | Hover nút chính, text trên nền `#EFF6FF` |
| | `primary/tint` | `#EFF6FF` | 100% | Nền nút `+ Thêm hàng hóa từ chuyến xe`, nền icon KPI `Tổng phiếu bán` |
| **Semantic Status** | `status/pending-bg` | `#FFFBEB` | 100% | Nền badge `Chờ xác nhận` |
| | `status/pending-border` | `#FDE68A` | 100% | Viền badge `Chờ xác nhận` |
| | `status/pending-text` | `#B45309` | 100% | Chữ badge `Chờ xác nhận` (chấm `#F59E0B`) |
| | `status/completed-bg` | `#ECFDF5` | 100% | Nền badge `Hoàn thành` |
| | `status/completed-border` | `#A7F3D0` | 100% | Viền badge `Hoàn thành` |
| | `status/completed-text` | `#047857` | 100% | Chữ badge `Hoàn thành` (chấm `#10B981`) |
| | `status/cancelled-bg` | `#FEF2F2` | 100% | Nền badge `Đã hủy`, nền input vượt tồn |
| | `status/cancelled-border` | `#FECACA` | 100% | Viền badge `Đã hủy`, banner lỗi |
| | `status/cancelled-text` | `#B91C1C` | 100% | Chữ badge `Đã hủy` (chấm `#EF4444`), text cảnh báo vượt tồn |
| **KPI Icon Tints** | `kpi/amber` | `#FFFBEB` / `#D97706` | 100% | Icon `Package` (`Tổng sản lượng xuất`) |
| | `kpi/orange` | `#FFF7ED` / `#EA580C` | 100% | Icon `Clock` (`Chờ xác nhận`) |
| | `kpi/emerald` | `#ECFDF5` / `#059669` | 100% | Icon `DollarSign` & giá trị `Tổng doanh thu bán` |

### 1.2. Typography (`Be Vietnam Pro`)

Toàn bộ text sử dụng font family **`Be Vietnam Pro`**, bật **`tabular-nums` (`tnum`)** cho tất cả số liệu, ngày tháng và mã phiếu.

| Style Name | Size | Weight | Line Height | Áp dụng |
| :--- | :--- | :--- | :--- | :--- |
| `Heading/Page` | `20px` | SemiBold (`600`) | `28px` | Tiêu đề `Danh sách Phiếu bán hàng` |
| `Heading/Modal` | `16px` | SemiBold (`600`) | `24px` | Tiêu đề Modal `Tạo phiếu bán hàng mới` / `Phiếu bán hàng · ...` |
| `Heading/SubModal` | `14.5px` | SemiBold (`600`) | `20px` | Tiêu đề `Thêm hàng hóa từ Chuyến xe` |
| `KPI/Value` | `20px` | Bold (`700`) | `28px` | Giá trị chính trên 4 thẻ KPI |
| `Summary/Value` | `16px–17px` | Bold (`700`) | `24px` | Giá trị trên 2 thẻ tổng kết Modal |
| `Label/Uppercase` | `11px` | SemiBold (`600`) | `16px` | Table Header (`<th>`), nhãn KPI, tiêu đề phần (`tracking-wider`) |
| `Label/Breadcrumb` | `11.5px` | SemiBold (`600`) | `16px` | `BÁN HÀNG / PHIẾU BÁN HÀNG` |
| `Label/Form` | `12px` | Medium (`500`) | `16px` | Label phía trên Input/Select |
| `Body/Table` | `13px` | Regular (`400`) / Medium (`500`) | `18px` | Nội dung ô bảng, Input, Select, Button |
| `Badge/Small` | `11px` | Medium (`500`) | `16px` | Pill badge trạng thái (`Chờ xác nhận`, `Hoàn thành`, `Đã hủy`) |

### 1.3. Border Radius, Shadow & Spacing Scale

* **Border Radius:** `6px` (`rounded-md`), `8px` (`rounded-lg`), `12px` (`rounded-xl`), `16px` (`rounded-2xl`), `9999px` (`rounded-full`).
* **Shadows:** `shadow/card` (`0 1px 2px rgba(15,23,42,0.03)`), `shadow/table` (`0 1px 3px rgba(15,23,42,0.04)`), `shadow/modal` (`0 25px 50px -12px rgba(15,23,42,0.25)`).
* **Spacing Scale:** `4px`, `6px`, `8px`, `10px`, `12px`, `14px`, `16px`, `20px`, `24px`.

---

## 2. Cấu Trúc Frame & Auto Layout (Desktop `1440 × 900`)

### Frame 1: `01_Sales_Order_List_View` (`1440 × 900`, Fill `#F8FAFC`)

* **Auto Layout Root:** `Vertical`, Padding: `20px 24px`, Gap: `16px`.
* **Layer Hierarchy:**
  1. `Main_Container` (`Vertical`, Width: `Fill (max 1440px)`, Gap: `16px`)
     * `Page_Header` (`Horizontal`, Width: `Fill`, Justify: `Space Between`, Align: `Bottom`)
       * `Header_Left` (`Vertical`, Gap: `4px`):
         * `Breadcrumb`: `BÁN HÀNG / PHIẾU BÁN HÀNG` (`11.5px SemiBold Uppercase #64748B`)
         * `Page_Title`: `Danh sách Phiếu bán hàng` (`20px SemiBold #0F172A`)
         * `Page_Subtitle`: `Quản lý xuất bán hàng hóa theo chuyến xe, theo dõi doanh thu và trạng thái hoàn tất.` (`12.5px #64748B`)
       * `Btn_Create_Order` (`Height: 36px`, `Hug`, Padding: `0 16px`, Radius: `8px`, Fill `#2563EB`): Icon `Plus` + `Tạo phiếu bán hàng` (`#FFFFFF`)
     * `KPI_Grid` (`Horizontal`, Width: `Fill`, Gap: `14px`, 4 equal columns `Fill`)
       * `KPI_Card_1`: `TỔNG PHIẾU BÁN` / `11 phiếu` | Icon `Receipt (#2563EB)` trên `#EFF6FF` (`40×40px`, radius `12px`)
       * `KPI_Card_2`: `TỔNG SẢN LƯỢNG XUẤT` / `11.800 kg` | Icon `Package (#D97706)` trên `#FFFBEB`
       * `KPI_Card_3`: `CHỜ XÁC NHẬN` / `2 phiếu` (`#D97706`) | Icon `Clock (#EA580C)` trên `#FFF7ED`
       * `KPI_Card_4`: `TỔNG DOANH THU BÁN` / `389.625.000 ₫` (`#059669`) | Icon `DollarSign (#059669)` trên `#ECFDF5`
     * `Filter_Bar_Card` (`Vertical`, Padding: `14px`, Gap: `10px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`)
       * `Filter_Title`: Icon `Filter` + `BỘ LỌC & TÌM KIẾM PHIẾU BÁN HÀNG`
       * `Filter_Controls` (`Horizontal`, Gap: `10px`, Align: `Bottom`):
         * `Field_Keyword` (`Fill`, `36px`): `"Tìm theo tên hoặc mã phiếu..."`
         * `Field_Customer` (`224px Fixed`, `36px`): `"Tất cả khách hàng"` + `ChevronDown`
         * `Field_DateRange` (`Hug`, `36px`): `Calendar` + `dd/mm/yyyy – dd/mm/yyyy`
         * `Filter_Actions` (`Horizontal`, Gap: `8px`): `Btn_Search` (`36px`, `#2563EB`) + `Btn_Refresh` (`36×36px`, `#FFFFFF`, Stroke `#E2E8F0`)
     * `Data_Table_Card` (`Vertical`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Clip Content: `ON`)
       * `Table_Header` (`38px`, `#F8FAFC`) + `Table_Body` (10 rows × `40px`, Divider `#F1F5F9`)
       * `Pagination_Bar` (`48px`, `#F8FAFC`, 3-column layout: Left `Hiển thị 1–10 / 11 phiếu` + `Số dòng: [10 v]`, Center `< [1] [2] >`, Right `Trang 1 / 2`)

**Độ rộng các cột Bảng Phiếu Bán Hàng (Frame 1 — 7 cột):**
| Cột | Width | Căn lề | Ghi chú |
| :--- | :--- | :--- | :--- |
| 1. `MÃ PHIẾU` | `160px` | Trái | `whitespace-nowrap`, `#2563EB` (VD: `BH 07122026AK`) |
| 2. `NGÀY BÁN` | `128px` | Trái | `DD/MM/YYYY` (`07/12/2026`), `#64748B` |
| 3. `KHÁCH HÀNG` | `Fill (min 220px)` | Trái | `line-clamp-1`, Medium `#0F172A` |
| 4. `TỔNG SỐ LƯỢNG` | `144px` | Phải | `tabular-nums`, Medium `#0F172A` + `kg` (`#94A3B8`) |
| 5. `TỔNG TIỀN` | `176px` | Phải | `tabular-nums`, SemiBold `#0F172A` (`31.200.000 ₫`) |
| 6. `TRẠNG THÁI` | `140px` | Trái | Pill badge: `Chờ xác nhận` / `Hoàn thành` / `Đã hủy` |
| 7. `THAO TÁC` | `96px` | Giữa | 2 icon button `28×28px`: `Eye` (Xem) & `Pencil` (Sửa) |

---

### Frame 2: `02_Sales_Order_Detail_Modal` (`1440 × 900`)

* **Cấu trúc nền:** Frame 1 ở lớp dưới + `Overlay_Backdrop` (`1440×900`, `#0F172A` 40%, Blur `2px`).
* **Container chính (`Sales_Order_Modal`):** Căn giữa (`1360 × 780px` / `max-h: 92vh`), Radius `16px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Shadow `modal`, Auto Layout `Vertical`, Clip Content `ON`.
* **Layer Hierarchy:**
  1. `Modal_Header` (`Horizontal`, Height: `56px Fixed`, Padding: `0 24px`, Bottom Stroke `#E2E8F0`, Space Between)
     * Left (`Horizontal`, Gap: `12px`): Icon Box `32×32px` (`#EFF6FF`, `Receipt`) + Title `Phiếu bán hàng · BH 07122026AK` + Pill Badge `● Chờ xác nhận`
     * Right: Close Button `32×32px` (`X`)
  2. `Modal_Scroll_Body` (`Vertical`, Height: `Fill`)
     * `Section_1_General` (`Vertical`, Padding: `16px 24px`, Gap: `12px`, Fill `#F8FAFC` 70%, Bottom Stroke `#E2E8F0`)
       * Title: Circle `20×20px` (`1`) + `THÔNG TIN CHUNG`
       * Row (`Horizontal`, Gap: `14px`):
         * `Khách hàng *` (`4/12` ~ `33%`): Select `36px` + `ChevronDown`
         * `Ngày bán *` (`2/12` ~ `17%`): Date input `36px`
         * `Mã phiếu *` (`4/12` ~ `33%`): Input `36px` (`BH 07122026AK`) + Button `[Wand2] Tự sinh mã`
         * `Trạng thái` (`2/12` ~ `17%`): Select `36px` (`Chờ xác nhận` / `Hoàn thành` / `Đã hủy`) + `ChevronDown`
     * `Section_2_Items` (`Vertical`, Padding: `16px 24px`, Gap: `12px`)
       * Toolbar (`Horizontal`, Space Between): Circle `20×20px` (`2`) + `CHI TIẾT HÀNG HÓA XUẤT BÁN` + Pill `2 dòng` | Button `+ Thêm hàng hóa từ chuyến xe` (`32px`, `#EFF6FF`, Stroke `#BFDBFE`, Text `#1D4ED8`)
       * `Items_Table` (`Vertical`, Radius: `12px`, Stroke `#E2E8F0`, Clip Content `ON`):
         * 8 cột (`min-w: 960px`): `STT (48px)` | `Mã hàng (112px)` | `Tên hàng (Fill min 200px)` | `Chuyến xe / Chủ hàng (192px, tag HA445 / Hà)` | `Số lượng kg (128px)` | `Đơn giá ₫ (144px, format 29.500)` | `Thành tiền ₫ (160px, SemiBold)` | `Xóa (48px, Trash2)`.
         * Footer Row (`TỔNG CỘNG`): Tổng SL `850 kg` thẳng cột Số lượng; Tổng tiền bán `31.200.000 ₫` thẳng cột Thành tiền.
  3. `Section_3_Footer` (`Horizontal`, Padding: `16px 24px`, Fill `#F8FAFC`, Top Stroke `#E2E8F0`, Space Between, Align: `Center`)
     * Left (`Horizontal`, Gap: `12px`, max-width `560px`, 2 equal cards `Fill`):
       * Card 1 (`Vertical Center`, Padding: `12px 16px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `#E2E8F0`): `TỔNG SỐ LƯỢNG XUẤT` / `850 kg`
       * Card 2 (`Vertical Center`, Padding: `12px 16px`, Radius: `12px`, Fill `#EFF6FF` 60%, Stroke `#BFDBFE`): `TỔNG TIỀN BÁN HÀNG` (`#1D4ED8`) / `31.200.000 ₫` (`17px Bold #2563EB`)
     * Right (`Horizontal`, Gap: `10px`): `Btn_Cancel` (`Hủy`, `38px`) + `Btn_Save` (`Lưu phiếu bán hàng` / `Cập nhật`, `38px`, min `164px`, `#2563EB`)

---

### Frame 3: `03_Shipment_Lot_Picker_Modal` (`1440 × 900`)

* **Cấu trúc nền:** Frame 2 ở lớp dưới + `Overlay_Backdrop_2` (`#0F172A` 40%, Blur `2px`).
* **Container chính (`Lot_Picker_Modal`):** Căn giữa (`1060 × 740px`), Radius `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Shadow `modal`, Auto Layout `Vertical`, Clip Content `ON`.
* **Layer Hierarchy:**
  1. `Modal_Header` (`52px`, Padding: `0 20px`, Fill `#F8FAFC` 80%, Bottom Stroke `#E2E8F0`): Icon Box `28×28px` (`PackageSearch #2563EB`) + `Thêm hàng hóa từ Chuyến xe` + Pill `7 lô hàng còn tồn` | Close `X`.
  2. `Search_Bar_Area` (`Horizontal`, Padding: `12px 20px`, Gap: `12px`, Bottom Stroke `#E2E8F0`): Input `"Tìm theo mã chuyến xe, mã hàng hoặc tên hàng..."` (`Fill`, `34px`) + Counter Pill `Đã chọn: 0 mặt hàng`.
  3. *(Optional Error State)* `Over_Limit_Banner` (`#FEF2F2`, Stroke `#FECACA`, Text `#B91C1C`): hiện khi có dòng nhập vượt `SL còn lại`.
  4. `Lots_Table` (`Vertical`, Height: `Fill`):
     * 9 cột (`min-w: 940px`): `Checkbox (44px)` | `Ngày chuyến xe (112px)` | `Mã chuyến xe (128px, #2563EB)` | `Nhà cung cấp / Chủ hàng (176px)` | `Mã hàng (96px)` | `Tên hàng (Fill min 170px)` | `SL còn lại (112px)` | `Đơn giá ₫ (112px)` | `SL muốn mua (144px, mặc định 0, viền đỏ #DC2626 + nền #FEF2F2 + text "Vượt tồn" nếu > SL còn lại)`.
  5. `Modal_Footer` (`52px`, Padding: `10px 20px`, Fill `#F8FAFC`, Top Stroke `#E2E8F0`, Space Between):
     * Left: `Nhập số lượng muốn mua (≤ SL còn lại) để tự động chọn mặt hàng.`
     * Right: `Hủy` (`34px`) + `[Check] Xác nhận thêm (N) mặt hàng` (`34px`, `#2563EB`).

---

## 3. Component Library Cần Tạo Trước Trên Figma

1. **`Button`**: `Primary` (`#2563EB`), `SoftPrimary` (`#EFF6FF`, `#BFDBFE`), `Secondary` (`#FFFFFF`, `#E2E8F0`), `IconOnly` (`28×28` / `36×36`).
2. **`Input / Select`**: `Text`, `Select` (với `ChevronDown` căn giữa phải), `DateRange` (`Calendar icon`), `TableInline` (`28px`, `tabular-nums`), `TableInlineError` (viền `#DC2626`, nền `#FEF2F2`).
3. **`SalesOrder_Status_Badge` (Pill `rounded-full`)**:
   * `Chờ xác nhận`: bg `#FFFBEB`, border `#FDE68A`, text `#B45309`, dot `#F59E0B`
   * `Hoàn thành`: bg `#ECFDF5`, border `#A7F3D0`, text `#047857`, dot `#10B981`
   * `Đã hủy`: bg `#FEF2F2`, border `#FECACA`, text `#B91C1C`, dot `#EF4444`
4. **`Source_Lot_Tag`**: Pill/Badge `HA445 / Hà` (bg `#F8FAFC`, border `#E2E8F0`, text `#334155`, radius `6px`).
5. **`KPI_Card` & `Summary_Card`**.

---

## 4. Prompts Dành Cho Claude (Figma MCP / Figma AI)

### Prompt 1 — Vẽ Frame `01_Sales_Order_List_View`

```text
Hãy tạo trên Figma một Frame Desktop kích thước 1440×900 tên là "01_Sales_Order_List_View" theo phong cách Modern Industrial Swiss Grid, sử dụng font "Be Vietnam Pro" (bật tabular-nums cho số liệu) và Auto Layout toàn phần.

1. Design Tokens:
- Nền canvas: #F8FAFC | Nền card/bảng: #FFFFFF | Nền header bảng: #F8FAFC
- Viền card/bảng: 1px #E2E8F0 | Đường kẻ ô bảng: 1px #F1F5F9
- Primary: #2563EB | Text chính: #0F172A | Text phụ: #64748B

2. Cấu trúc Auto Layout dọc (Padding 20px 24px, Gap 16px, không có thanh topbar trên cùng):
- Page Header (Horizontal, Space Between, Align Bottom):
  + Trái (Vertical, Gap 4px): Breadcrumb uppercase "BÁN HÀNG / PHIẾU BÁN HÀNG" (11.5px SemiBold #64748B), Title "Danh sách Phiếu bán hàng" (20px SemiBold #0F172A), Subtitle "Quản lý xuất bán hàng hóa theo chuyến xe, theo dõi doanh thu và trạng thái hoàn tất." (12.5px #64748B).
  + Phải: Button Primary "+ Tạo phiếu bán hàng" (Height 36px, Radius 8px, Fill #2563EB, Text #FFFFFF).

- 4 Thẻ KPI (Horizontal, Gap 14px, 4 thẻ bằng nhau, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0, Padding 14px 16px, Space Between):
  + Thẻ 1: "TỔNG PHIẾU BÁN" / "11 phiếu" + Icon Receipt (#2563EB) trong ô 40×40px radius 12px nền #EFF6FF.
  + Thẻ 2: "TỔNG SẢN LƯỢNG XUẤT" / "11.800 kg" + Icon Package (#D97706) nền #FFFBEB.
  + Thẻ 3: "CHỜ XÁC NHẬN" / "2 phiếu" (số màu #D97706) + Icon Clock (#EA580C) nền #FFF7ED.
  + Thẻ 4: "TỔNG DOANH THU BÁN" / "389.625.000 ₫" (chữ màu #059669) + Icon DollarSign (#059669) nền #ECFDF5.

- Filter Bar Card (Vertical, Padding 14px, Gap 10px, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0):
  + Tiêu đề: Icon Filter + "BỘ LỌC & TÌM KIẾM PHIẾU BÁN HÀNG" (11px SemiBold Uppercase #64748B).
  + Hàng input (Horizontal, Gap 10px, Align Bottom):
    * "Từ khóa tìm kiếm" (Fill width, height 36px, icon Search, placeholder "Tìm theo tên hoặc mã phiếu...")
    * "Khách hàng" (Width 224px, height 36px, "Tất cả khách hàng" + icon ChevronDown căn giữa phải)
    * "Khoảng ngày (Từ – Đến)" (1 khung duy nhất height 36px, icon Calendar + "dd/mm/yyyy – dd/mm/yyyy")
    * Nút "Tìm kiếm" (Height 36px, #2563EB) + Nút icon Làm mới (36×36px, stroke #E2E8F0).

- Data Table Card (Vertical, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0):
  + 7 cột (Header height 38px #F8FAFC, 10 dòng dữ liệu mẫu height 40px, tất cả mã/ngày/trạng thái/số liệu nowrap):
    MÃ PHIẾU (160px, #2563EB, VD: "BH 07122026AK") | NGÀY BÁN (128px, "07/12/2026") | KHÁCH HÀNG (Fill) | TỔNG SỐ LƯỢNG (144px, căn phải) | TỔNG TIỀN (176px, căn phải, SemiBold) | TRẠNG THÁI (140px, pill badge có chấm tròn: "● Chờ xác nhận" vàng #FFFBEB/#B45309, "● Hoàn thành" xanh #ECFDF5/#047857, "● Đã hủy" đỏ #FEF2F2/#B91C1C) | THAO TÁC (96px, icon Eye & Pencil).
  + Pagination Bar ở đáy (Height 48px, Fill #F8FAFC, chia 3 vùng): Trái "Hiển thị 1–10 / 11 phiếu" + Select "Số dòng: 10"; Giữa cụm nút "< [1] [2] >" (trang 1 active #2563EB); Phải "Trang 1 / 2".
```

### Prompt 2 — Vẽ Frame `02_Sales_Order_Detail_Modal`

```text
Hãy nhân bản Frame "01_Sales_Order_List_View" thành Frame "02_Sales_Order_Detail_Modal" (1440×900), phủ lên trên một lớp Overlay (#0F172A opacity 40%, Blur 2px), và vẽ ở chính giữa màn hình một Modal lớn kích thước 1360×780px (Radius 16px, Fill #FFFFFF, Stroke 1px #E2E8F0, Shadow Modal) sử dụng font "Be Vietnam Pro" (tabular-nums) và Auto Layout dọc:

1. Modal Header (Fixed 56px, Padding 0 24px, Bottom Stroke #E2E8F0, Space Between):
- Trái: Icon Box 32×32px (#EFF6FF, icon Receipt #2563EB) + Title "Phiếu bán hàng · BH 07122026AK" (16px SemiBold) + Pill Badge "● Chờ xác nhận" (#FFFBEB, viền #FDE68A, chữ #B45309).
- Phải: Nút đóng "X" (32×32px).

2. Phần 1 — Thông tin chung (Padding 16px 24px, Fill #F8FAFC 70%, Bottom Stroke #E2E8F0):
- Tiêu đề: Hình tròn 20×20px số "1" + "THÔNG TIN CHUNG".
- 4 cột ngang (Gap 14px):
  + "Khách hàng *" (33%): Select 36px "KH-001 — Siêu thị Mini Mart An Khang" + ChevronDown.
  + "Ngày bán *" (17%): Date input 36px "07/12/2026".
  + "Mã phiếu *" (33%): Input Group 36px gồm ô "BH 07122026AK" gắn liền nút "Tự sinh mã" có icon cây bút phép (Wand2 #2563EB).
  + "Trạng thái" (17%): Select 36px "Chờ xác nhận" + ChevronDown.

3. Phần 2 — Chi tiết hàng hóa xuất bán (Padding 16px 24px):
- Toolbar: Hình tròn "2" + "CHI TIẾT HÀNG HÓA XUẤT BÁN" + Pill "2 dòng" | Phải: Nút "+ Thêm hàng hóa từ chuyến xe" (Height 32px, Fill #EFF6FF, Stroke #BFDBFE, Text #1D4ED8).
- Bảng 8 cột (Radius 12px, Stroke #E2E8F0, tiêu đề nowrap):
  STT (48px, giữa) | Mã hàng (112px) | Tên hàng (Fill) | Chuyến xe / Chủ hàng (192px, badge tag nền #F8FAFC viền #E2E8F0 chữ "HA445 / Hà") | Số lượng kg (128px, input inline) | Đơn giá ₫ (144px, input inline format "29.500") | Thành tiền ₫ (160px, căn phải, SemiBold) | Xóa (48px, icon Trash2).
- Điền 2 dòng dữ liệu mẫu (1: NS-CC01 Cà chua Beef Đà Lạt loại 1 | HA445 / Hà | 600 | 29.500 | 17.700.000 ₫; 2: NS-OC04 Ớt chuông đỏ Palermo | HA445 / Hà | 250 | 54.000 | 13.500.000 ₫) + dòng Footer "TỔNG CỘNG" thẳng cột Số lượng "850 kg" và Thành tiền "31.200.000 ₫".

4. Footer Tổng kết & Hành động (Padding 16px 24px, Fill #F8FAFC, Top Stroke #E2E8F0, Horizontal Space Between, Align Center):
- Trái là 2 Card tổng kết bằng nhau (Gap 12px, max-width 560px, căn giữa cả ngang lẫn dọc, không dòng phụ):
  + Card 1 (#FFFFFF, Stroke #E2E8F0, Radius 12px): "TỔNG SỐ LƯỢNG XUẤT" / "850 kg"
  + Card 2 (#EFF6FF 60%, Stroke #BFDBFE, Radius 12px): "TỔNG TIỀN BÁN HÀNG" (#1D4ED8) / "31.200.000 ₫" (#2563EB, 17px Bold)
- Phải: Nút "Hủy" (38px, #FFFFFF, Stroke #E2E8F0) + Nút "Lưu phiếu bán hàng" (38px, min 164px, #2563EB, chữ trắng).
```

### Prompt 3 — Vẽ Frame `03_Shipment_Lot_Picker_Modal`

```text
Hãy nhân bản Frame "02_Sales_Order_Detail_Modal" thành Frame "03_Shipment_Lot_Picker_Modal" (1440×900), phủ thêm một lớp Overlay (#0F172A opacity 40%, Blur 2px) lên trên Modal Phiếu bán hàng, và vẽ ở chính giữa màn hình Popup "Thêm hàng hóa từ Chuyến xe" kích thước 1060×740px (Radius 12px, Fill #FFFFFF, Stroke 1px #E2E8F0, Shadow Modal) sử dụng font "Be Vietnam Pro" (tabular-nums) và Auto Layout dọc:

1. Header (Height 52px, Padding 0 20px, Fill #F8FAFC 80%, Bottom Stroke #E2E8F0, Space Between):
- Trái: Icon Box 28×28px (#EFF6FF, icon PackageSearch #2563EB) + Title "Thêm hàng hóa từ Chuyến xe" (14.5px SemiBold) + Pill "7 lô hàng còn tồn".
- Phải: Nút đóng "X" (28×28px).

2. Search Bar Area (Horizontal, Padding 12px 20px, Gap 12px, Bottom Stroke #E2E8F0):
- Input tìm kiếm (Fill, Height 34px, Radius 8px, Fill #F8FAFC, Stroke #E2E8F0): icon Search + "Tìm theo mã chuyến xe, mã hàng hoặc tên hàng...".
- Pill đếm số lượng (Height 34px, Radius 8px, Fill #F8FAFC, Stroke #E2E8F0): "Đã chọn: 1 mặt hàng".

3. Bảng Nguồn Hàng Chuyến Xe (9 cột, Header #F8FAFC 11px SemiBold Uppercase nowrap):
- Checkbox (44px) | Ngày chuyến xe (112px, 07/12/2026) | Mã chuyến xe (128px, #2563EB, VD: HA445, CX-261207-004) | Nhà cung cấp / Chủ hàng (176px) | Mã hàng (96px) | Tên hàng (Fill) | SL còn lại (112px, căn phải SemiBold, VD: 1.180 kg) | Đơn giá ₫ (112px, input format 29.000) | SL muốn mua (144px, input inline).
- Thể hiện 2 trạng thái trên bảng:
  + Dòng 1 (tick chọn hợp lệ, nền #EFF6FF 60%): nhập SL muốn mua "200" (<= SL còn lại 1.180 kg).
  + Dòng 2 (cảnh báo vượt tồn, nền #FEF2F2 60%): nhập SL muốn mua "1500" (> SL còn lại 1.370 kg), ô input viền đỏ #DC2626 nền #FEF2F2 chữ #B91C1C kèm text lỗi nhỏ "Vượt tồn (1.370)" bên dưới.

4. Footer (Height 52px, Padding 10px 20px, Fill #F8FAFC, Top Stroke #E2E8F0, Space Between):
- Trái: Text "Nhập số lượng muốn mua (≤ SL còn lại) để tự động chọn mặt hàng." (12px #64748B).
- Phải: Nút "Hủy" (34px, #FFFFFF, Stroke #E2E8F0) + Nút "[Check] Xác nhận thêm (1) mặt hàng" (34px, #2563EB).
```

