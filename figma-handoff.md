# Figma Handoff Specification: Quản Lý Chuyến Xe (ERP Kho Vận)

Tài liệu đặc tả kỹ thuật UI/UX chuẩn hóa cho **Figma Auto Layout & Figma MCP**, trích xuất trực tiếp từ mã nguồn React + Tailwind CSS đã chốt (`App.tsx`, `ShipmentDrawer.tsx`, `CatalogPickerModal.tsx`, `index.css`) và `design-concept.md`.

---

## 1. Design Tokens

### 1.1. Color Palette (Hex)

| Nhóm | Token Name | Hex | Opacity | Mục đích sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Canvas & Surface** | `bg/canvas` | `#F8FAFC` | 100% | Nền trang List View, nền khu vực Tổng kết |
| | `bg/surface` | `#FFFFFF` | 100% | Nền Card KPI, Filter Bar, Table, Modal |
| | `bg/surface-subtle` | `#F8FAFC` | 100% | Nền Table Header (`<th>`), Footer bảng, Input Readonly |
| | `bg/row-hover` | `#F8FAFC` | 100% | Hover row bảng |
| | `bg/selected-row` | `#EFF6FF` | 60% | Hàng được tick chọn trong Catalog Picker |
| | `bg/overlay` | `#0F172A` | 40% | Lớp phủ mờ sau Modal (`backdrop-blur: 2px`) |
| **Border** | `border/default` | `#E2E8F0` | 100% | Viền Card, Table, Input, Select, Button Secondary |
| | `border/cell-divider` | `#F1F5F9` | 100% | Đường kẻ chia cột & dòng bên trong bảng |
| | `border/primary-tint` | `#BFDBFE` | 100% | Viền thẻ `Tổng thanh toán trả NCC`, nút Soft Primary |
| **Text** | `text/primary` | `#0F172A` | 100% | Tiêu đề, dữ liệu chính, số lượng `Rác hủy`, giá trị KPI |
| | `text/secondary` | `#334155` / `#475569` | 100% | Label form, nút Secondary, text phụ |
| | `text/muted` | `#64748B` | 100% | Header bảng, breadcrumb, đơn vị (`kg`, `chuyến`) |
| | `text/placeholder` | `#94A3B8` | 100% | Placeholder, icon tìm kiếm, dấu `-` khi chênh lệch `= 0` |
| **Brand / Primary** | `primary/main` | `#2563EB` | 100% | Nút chính (`Tạo chuyến xe mới`, `Lưu`, `Cập nhật`, `Tìm kiếm`), Mã chuyến xe |
| | `primary/hover` | `#1D4ED8` | 100% | Hover nút chính, text trên nền `#EFF6FF` |
| | `primary/tint` | `#EFF6FF` | 100% | Nền nút `+ Thêm hàng hóa`, nền icon KPI `Tổng chuyến xe` |
| **Semantic & KPI** | `success/text` | `#047857` / `#059669` | 100% | Badge `Hoàn thành`, số tiền KPI `Tổng thanh toán NCC` |
| | `success/bg` | `#ECFDF5` | 100% | Nền badge `Hoàn thành`, nền icon KPI `Tổng thanh toán NCC` |
| | `success/border` | `#A7F3D0` | 100% | Viền badge `Hoàn thành` |
| | `success/dot` | `#10B981` | 100% | Chấm tròn `6×6px` trong badge `Hoàn thành` |
| | `warning/text` | `#B45309` / `#D97706` | 100% | Badge `Đang xử lý`, số liệu KPI `Đang xử lý`, icon `Scale` |
| | `warning/bg` | `#FFFBEB` | 100% | Nền badge `Đang xử lý`, nền icon KPI `Tổng khối lượng nhập` |
| | `warning/border` | `#FDE68A` | 100% | Viền badge `Đang xử lý` |
| | `warning/dot` | `#F59E0B` | 100% | Chấm tròn `6×6px` trong badge `Đang xử lý` |
| | `orange/tint` | `#FFF7ED` | 100% | Nền icon KPI `Đang xử lý` (`Clock` màu `#EA580C`) |
| | `info/text` | `#1D4ED8` | 100% | Badge `Nháp`, badge `Đã có` |
| | `info/bg` | `#EFF6FF` | 100% | Nền badge `Nháp` |
| | `info/dot` | `#3B82F6` | 100% | Chấm tròn `6×6px` trong badge `Nháp` |
| | `danger/text` | `#DC2626` / `#B91C1C` | 100% | Dấu `*` bắt buộc, icon thùng rác khi hover, banner lỗi |

### 1.2. Typography (`Be Vietnam Pro`)

Tất cả các text style sử dụng font family **`Be Vietnam Pro`**, bật **`tabular-nums` (`tnum`)** cho toàn bộ số liệu, ngày tháng, mã chuyến và biển số xe.

| Style Name | Size | Weight | Line Height | Letter Spacing | Áp dụng |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Heading/Page` | `20px` | SemiBold (`600`) | `28px` | `-0.02em` | Tiêu đề `Danh sách chuyến xe` |
| `Heading/Modal` | `16px` | SemiBold (`600`) | `24px` | `-0.01em` | Tiêu đề Modal chi tiết/tạo mới |
| `Heading/SubModal` | `14.5px` | SemiBold (`600`) | `20px` | `0` | Tiêu đề `Chọn hàng hóa từ danh mục` |
| `KPI/Value` | `20px` | Bold (`700`) | `28px` | `0` | Giá trị chính trên 4 thẻ KPI |
| `Summary/Value` | `16px–17px` | Bold (`700`) | `24px` | `0` | Giá trị trên 3 thẻ tổng kết Modal |
| `Label/Uppercase` | `11px` | SemiBold (`600`) | `16px` | `0.05em` | Table Header (`<th>`), nhãn thẻ KPI, tiêu đề phần |
| `Label/Breadcrumb` | `11.5px` | SemiBold (`600`) | `16px` | `0.05em` | `VẬN HÀNH / CHUYẾN XE` |
| `Label/Form` | `12px` | Medium (`500`) | `16px` | `0` | Label phía trên ô Input/Select |
| `Body/Table` | `13px` | Regular (`400`) / Medium (`500`) | `18px` | `0` | Nội dung ô bảng, Input, Select, Button |
| `Body/Code` | `12px–13px` | Medium (`500`) / SemiBold (`600`) | `18px` | `0` | Mã chuyến xe, Mã hàng, Biển số xe |
| `Badge/Small` | `11px` | Medium (`500`) | `16px` | `0` | Pill badge trạng thái (`Hoàn thành`, `Đang xử lý`, `Nháp`) |

### 1.3. Border Radius, Shadow & Spacing Scale

* **Border Radius:**
  * `radius-md`: `6px` (Biển số xe badge, inline table input, nút phân trang)
  * `radius-lg`: `8px` (Input, Select, Button, Date Range box, Icon box nhỏ `32×32`)
  * `radius-xl`: `12px` (KPI Card, Filter Bar, Table Container, Catalog Picker Modal, Summary Card)
  * `radius-2xl`: `16px` (Main Detail/Create Modal)
  * `radius-full`: `9999px` (Status Pills, Section Number Circle `20×20px`, Count Badge)
* **Shadows:**
  * `shadow/card`: `0 1px 2px 0 rgba(15, 23, 42, 0.03)`
  * `shadow/table`: `0 1px 3px 0 rgba(15, 23, 42, 0.04)`
  * `shadow/modal`: `0 25px 50px -12px rgba(15, 23, 42, 0.25)`
* **Spacing Scale:** `4px`, `6px`, `8px`, `10px`, `12px`, `14px`, `16px`, `20px`, `24px`.

---

## 2. Cấu Trúc Frame & Auto Layout (Desktop `1440 × 900`)

### Frame 1: `01_Shipment_List_View` (`1440 × 900`, Fill `#F8FAFC`)

* **Auto Layout Root:** `Vertical`, Padding: `20px 24px`, Gap: `16px`, Alignment: `Top Center`.
* **Layer Hierarchy:**
  1. `Main_Container` (`Vertical`, Width: `Fill (max 1440px)`, Gap: `16px`)
     * `Page_Header` (`Horizontal`, Width: `Fill`, Height: `Hug`, Justify: `Space Between`, Align: `Bottom`)
       * `Header_Left` (`Vertical`, Gap: `4px`, Width: `Hug`)
         * `Breadcrumb` (`Horizontal`, Gap: `6px`): `VẬN HÀNH` `/` `CHUYẾN XE` (`11.5px SemiBold Uppercase #64748B`)
         * `Page_Title` (`20px SemiBold #0F172A`): `Danh sách chuyến xe`
         * `Page_Subtitle` (`12.5px Regular #64748B`): `Theo dõi nhập hàng, đối soát số lượng bán – rác hủy và chi phí thanh toán nhà cung cấp.`
       * `Btn_Create_Shipment` (`Fixed Height: 36px`, `Hug Width`, Padding: `0 16px`, Radius: `8px`, Fill `#2563EB`): Icon `Plus (16px)` + `Tạo chuyến xe mới` (`13px SemiBold #FFFFFF`)
     * `KPI_Grid` (`Horizontal`, Width: `Fill`, Gap: `14px`, 4 columns equal `Fill`)
       * `KPI_Card_1` (`Horizontal`, Padding: `14px 16px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Justify: `Space Between`)
         * Left (`Vertical`, Gap: `4px`): `TỔNG CHUYẾN XE` + `12 chuyến`
         * Right (`40×40px`, Radius: `12px`, Fill `#EFF6FF`): Icon `Truck (#2563EB)`
       * `KPI_Card_2`: `TỔNG KHỐI LƯỢNG NHẬP` + `63.470 kg` | Icon `Scale (#D97706)` trên `#FFFBEB`
       * `KPI_Card_3`: `ĐANG XỬ LÝ` + `3 chuyến` (`#D97706`) | Icon `Clock (#EA580C)` trên `#FFF7ED`
       * `KPI_Card_4`: `TỔNG THANH TOÁN NCC` + `1.624.474.500 ₫` (`#059669`) | Icon `DollarSign (#059669)` trên `#ECFDF5`
     * `Filter_Bar_Card` (`Vertical`, Padding: `14px`, Gap: `10px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`)
       * `Filter_Title` (`Horizontal`, Gap: `6px`): Icon `Filter (14px #94A3B8)` + `BỘ LỌC & TÌM KIẾM CHUYẾN XE` (`11px SemiBold Uppercase #64748B`)
       * `Filter_Controls` (`Horizontal`, Width: `Fill`, Gap: `10px`, Align: `Bottom`)
         * `Field_Keyword` (`Vertical`, Width: `Fill`, Gap: `4px`): Label `Từ khóa tìm kiếm` + Input `36px` (`Search icon` + placeholder)
         * `Field_DateRange` (`Vertical`, Width: `Hug`, Gap: `4px`): Label `Khoảng ngày (Từ – Đến)` + Unified Box `36px` (`Calendar icon` + `dd/mm/yyyy` `–` `dd/mm/yyyy`)
         * `Field_Supplier` (`Vertical`, Width: `224px Fixed`, Gap: `4px`): Label `Nhà cung cấp` + Select `36px` (`Tất cả nhà cung cấp` + `ChevronDown`)
         * `Filter_Actions` (`Horizontal`, Gap: `8px`): `Btn_Search` (`36px`, `#2563EB`) + `Btn_Refresh` (`36×36px`, `#FFFFFF`, Stroke `#E2E8F0`, `RotateCcw icon`)
     * `Data_Table_Card` (`Vertical`, Width: `Fill`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Clip Content: `ON`)
       * `Table_Header` (`Horizontal`, Height: `38px`, Fill `#F8FAFC`, Bottom Stroke `1px #E2E8F0`)
       * `Table_Body` (`Vertical`, 10 rows × `40px`, Divider `1px #F1F5F9`)
       * `Pagination_Bar` (`Horizontal`, Height: `48px`, Padding: `10px 16px`, Fill `#F8FAFC`, Top Stroke `1px #E2E8F0`, Justify: `Space Between`)
         * Left (`Horizontal`, Gap: `12px`): `Hiển thị 1–10 / 12 chuyến xe` + `Số dòng: [10 v]`
         * Center (`Horizontal`, Gap: `4px`): `[<]` `[1]` `[2]` `[>]`
         * Right: `Trang 1 / 2`

**Độ rộng các cột Bảng Danh Sách (Frame 1 — Tổng `~1392px`):**
| Cột | Width | Căn lề | Ghi chú |
| :--- | :--- | :--- | :--- |
| 1. `MÃ CHUYẾN XE` | `160px` | Trái | `whitespace-nowrap`, `#2563EB`, kèm icon cảnh báo nếu lệch > 20 |
| 2. `BIỂN SỐ XE` | `128px` | Trái | `whitespace-nowrap`, badge `#F8FAFC` viền `#E2E8F0` |
| 3. `NHÀ CUNG CẤP` | `Fill (min 240px)` | Trái | `line-clamp-1`, Font Medium `#0F172A` |
| 4. `NGÀY NHẬP` | `116px` | Trái | `DD/MM/YYYY` (`07/12/2026`), `#64748B` |
| 5. `TRẠNG THÁI` | `140px` | Trái | Pill badge có chấm tròn màu |
| 6. `RÁC HỦY` | `116px` | Phải | Màu đen `#0F172A` + `kg` (`#94A3B8`) |
| 7. `TỔNG KHỐI LƯỢNG` | `144px` | Phải | `#0F172A` Medium + `kg` (`#94A3B8`) |
| 8. `TỔNG TIỀN` | `160px` | Phải | `#0F172A` SemiBold (`132.065.000 ₫`) |
| 9. `THAO TÁC` | `96px` | Giữa | 2 icon button `28×28px`: `Eye` (Xem) & `Pencil` (Sửa) |

---

### Frame 2: `02_Shipment_Form_Drawer` (`1440 × 900`)

* **Cấu trúc nền:** Copy `01_Shipment_List_View` ở lớp dưới cùng + `Overlay_Backdrop` (`1440×900`, `#0F172A` 40%, Layer Blur `2px`).
* **Container chính (`Shipment_Detail_Modal`):** Căn giữa (`1360 × 828px` / `max-h: 92vh`), Radius `16px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Shadow `modal`, Auto Layout `Vertical`, Clip Content `ON`.
* **Layer Hierarchy bên trong Modal:**
  1. `Modal_Header` (`Horizontal`, Height: `56px Fixed`, Padding: `0 24px`, Bottom Stroke `1px #E2E8F0`, Justify: `Space Between`)
     * Left (`Horizontal`, Gap: `12px`): Icon Box `32×32px` (`#EFF6FF`, `Truck`) + Title (`Chi tiết chuyến xe · CX-261207-001` hoặc `Tạo chuyến xe mới`) + Status Pill (`● Đang xử lý`)
     * Right (`Horizontal`, Gap: `10px`): Dropdown `Trạng thái: Đang xử lý` (`32px`, `ChevronDown`) + Close Button `32×32px` (`X`)
  2. `Modal_Scroll_Body` (`Vertical`, Height: `Fill`, Padding: `0`)
     * `Section_1_General` (`Vertical`, Padding: `16px 24px`, Gap: `12px`, Fill `#F8FAFC` 70%, Bottom Stroke `1px #E2E8F0`)
       * Section Title (`Horizontal`, Gap: `8px`): Circle `20×20px` (`1`) + `THÔNG TIN CHUNG`
       * Form Row (`Horizontal`, Width: `Fill`, Gap: `14px`):
         * `Nhà cung cấp *` (`Fill ~42%`): Select `36px` + `ChevronDown`
         * `Biển số xe *` (`Fill ~25%`): Input `36px` (`29C-542.19`)
         * `Mã chuyến xe *` (`Fill ~33%`): Input Group `36px` (`CX-261207-001` + Button `[Wand2] Tự sinh mã`)
     * `Section_2_Goods` (`Vertical`, Padding: `16px 24px`, Gap: `12px`, Bottom Stroke `1px #E2E8F0`)
       * Toolbar (`Horizontal`, Justify: `Space Between`): Circle `20×20px` (`2`) + `DANH SÁCH HÀNG HÓA` + Pill `3 dòng` | Button `+ Thêm hàng hóa` (`32px`, `#EFF6FF`, Stroke `#BFDBFE`, Text `#1D4ED8`)
       * `Goods_Table` (`Vertical`, Radius: `12px`, Stroke `1px #E2E8F0`, Clip Content `ON`): 10 cột + Footer row `TỔNG TIỀN HÀNG (SAU TRỪ RÁC HỦY)`
     * `Section_3_Expenses` (`Vertical`, Padding: `16px 24px`, Gap: `12px`)
       * Toolbar (`Horizontal`, Justify: `Space Between`): Circle `20×20px` (`3`) + `CHI PHÍ CHUYẾN XE` | Button `+ Thêm chi phí` (`30px`, `#FFFFFF`, Stroke `#E2E8F0`)
       * `Expenses_Table` (`Vertical`, Radius: `12px`, Stroke `1px #E2E8F0`, Clip Content `ON`): 5 cột (`Tên chi phí`, `Số lượng / Klg` `144px`, `Đơn giá (₫)` `160px`, `Thành tiền (₫)` `176px`, `Xóa` `44px`) + Footer row `TỔNG CHI PHÍ CHUYẾN XE`
  3. `Section_4_Sticky_Footer` (`Horizontal`, Width: `Fill`, Padding: `16px 24px`, Gap: `16px`, Fill `#F8FAFC`, Top Stroke `1px #E2E8F0`, Align: `Center`)
     * `Summary_Cards_Grid` (`Horizontal`, Width: `Fill`, Gap: `12px`, 3 equal cards `Fill`):
       * Card 1 (`Vertical Center`, Padding: `12px 16px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`): `TỔNG KHỐI LƯỢNG` / `4.370 kg`
       * Card 2 (`Vertical Center`, Padding: `12px 16px`, Radius: `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`): `TỔNG RÁC HỦY` / `95 kg`
       * Card 3 (`Vertical Center`, Padding: `12px 16px`, Radius: `12px`, Fill `#EFF6FF` 60%, Stroke `1px #BFDBFE`): `TỔNG THANH TOÁN TRẢ NCC` (`#1D4ED8`) / `132.065.000 ₫` (`17px Bold #2563EB`) — *không có dòng phụ*
     * `Footer_Buttons` (`Horizontal`, Gap: `10px`, Width: `Hug`): `Btn_Cancel` (`Hủy`, `38px`) + `Btn_Submit` (`Cập nhật` / `Lưu chuyến xe`, `38px`, min `148px`, `#2563EB`)

**Độ rộng các cột Bảng Hàng Hóa (Frame 2 — 10 cột):**
`Mã hàng (112px)` | `Tên hàng (Fill min 190px)` | `Mã user nhập (128px)` | `Số lượng (112px)` | `Giá nhập (128px, format 24.500)` | `SL đã bán (96px)` | `Chênh lệch (96px, căn giữa, '-' nếu 0)` | `SL rác hủy (112px, đen)` | `Thành tiền (144px, phải)` | `Xóa (48px, giữa)`.

---

### Frame 3: `03_Product_Picker_Modal` (`1440 × 900`)

* **Cấu trúc nền:** Frame 2 ở lớp dưới + `Overlay_Backdrop_2` (`#0F172A` 40%, Blur `2px`).
* **Container chính (`Catalog_Picker_Modal`):** Căn giữa (`940 × 740px`), Radius `12px`, Fill `#FFFFFF`, Stroke `1px #E2E8F0`, Shadow `modal`, Auto Layout `Vertical`, Clip Content `ON`.
* **Layer Hierarchy:**
  1. `Modal_Header` (`Horizontal`, Height: `52px`, Padding: `0 20px`, Fill `#F8FAFC` 80%, Bottom Stroke `1px #E2E8F0`, Justify: `Space Between`)
     * Left: Icon Box `28×28px` (`PackagePlus #2563EB` trên `#EFF6FF`) + `Chọn hàng hóa từ danh mục` + Pill `14 mặt hàng`
     * Right: Close Button `28×28px` (`X`)
  2. `Search_Bar_Area` (`Horizontal`, Padding: `12px 20px`, Gap: `12px`, Bottom Stroke `1px #E2E8F0`)
     * `Search_Input` (`Fill`, Height: `34px`, Radius: `8px`, Fill `#F8FAFC`, Stroke `#E2E8F0`): `Search icon` + placeholder
     * `Selected_Counter` (`Hug`, Padding: `6px 12px`, Radius: `8px`, Fill `#F8FAFC`, Stroke `#E2E8F0`): `Đã chọn: 0 mặt hàng`
  3. `Catalog_Table` (`Vertical`, Height: `Fill`, Clip Content `ON`)
     * 6 cột (`min-w: 760px`): `Checkbox (44px)` | `Mã hàng (112px)` | `Tên hàng hóa (Fill, kèm pill 'Đã có' nếu đã nằm trong chuyến)` | `Số lượng kg (128px, mặc định 0)` | `Giá nhập ₫ (144px, format 24.500)` | `SL rác hủy (128px, mặc định 0, màu đen)`.
  4. `Modal_Footer` (`Horizontal`, Padding: `10px 20px`, Fill `#F8FAFC`, Top Stroke `1px #E2E8F0`, Justify: `Space Between`)
     * Left: Tip text `Mẹo: Nhập trực tiếp số lượng hoặc giá nhập sẽ tự động chọn dòng.` (`12px #64748B`)
     * Right (`Horizontal`, Gap: `8px`): `Btn_Cancel` (`Hủy`, `34px`) + `Btn_Confirm` (`[Check] Xác nhận thêm (N) mặt hàng`, `34px`, `#2563EB`)

---

## 3. Component Library Cần Tạo Trước Trên Figma

1. **`Button`**:
   * `Variant=Primary` (`#2563EB`, text `#FFFFFF`, radius `8px`, height `36px` / `38px`)
   * `Variant=SoftPrimary` (`#EFF6FF`, stroke `#BFDBFE`, text `#1D4ED8`, radius `8px`, height `32px`)
   * `Variant=Secondary` (`#FFFFFF`, stroke `#E2E8F0`, text `#334155`, radius `8px`, height `36px` / `38px`)
   * `Variant=IconOnly` (`28×28px` hoặc `36×36px`, transparent/white, hover `#EFF6FF` / `#FEF2F2`)
2. **`Input / Select`**:
   * `Type=Text` (`36px`, radius `8px`, stroke `#E2E8F0`, focus `#2563EB`)
   * `Type=Select` (`36px`, radius `8px`, stroke `#E2E8F0`, right icon `ChevronDown 16px #64748B`)
   * `Type=DateRange` (`36px`, radius `8px`, `Calendar icon` + 2 date slots + `–`)
   * `Type=TableInline` (`28px`, radius `6px`, right-aligned `tabular-nums`)
   * `Type=ReadOnly` (background `#F8FAFC` / transparent, no border)
3. **`Status_Badge` (Pill `rounded-full`)**:
   * `Status=Completed` (`Hoàn thành`, dot `#10B981`, bg `#ECFDF5`, text `#047857`, border `#A7F3D0`)
   * `Status=Processing` (`Đang xử lý`, dot `#F59E0B`, bg `#FFFBEB`, text `#B45309`, border `#FDE68A`)
   * `Status=Draft` (`Nháp`, dot `#3B82F6`, bg `#EFF6FF`, text `#1D4ED8`, border `#BFDBFE`)
4. **`KPI_Card` & `Summary_Card`**:
   * `KPI_Card` (Horizontal, left label + value, right `40×40px` tinted icon box)
   * `Summary_Card` (Vertical centered, label + bold value, default `#FFFFFF` / highlighted `#EFF6FF`)
5. **`Table_Row`**:
   * `Header_Row` (`38px`, `#F8FAFC`, `11px SemiBold Uppercase #64748B`)
   * `List_Row` (`40px`, `#FFFFFF`, 9 columns)
   * `Goods_Row` (`40px`, `#FFFFFF`, 10 columns with inline inputs)
   * `Expense_Row` (`40px`, `#FFFFFF`, 5 columns)
   * `Catalog_Row` (`40px`, 6 columns with Checkbox)

---

## 4. Prompts Dành Cho Claude (Figma MCP / Figma AI)

### Prompt 1 — Vẽ Frame `01_Shipment_List_View`

```text
Hãy tạo trên Figma một Frame Desktop kích thước 1440×900 tên là "01_Shipment_List_View" theo phong cách Modern Industrial Swiss Grid, sử dụng font "Be Vietnam Pro" (bật tabular-nums cho số liệu) và Auto Layout toàn phần.

1. Design Tokens:
- Nền canvas: #F8FAFC | Nền card/bảng: #FFFFFF | Nền header bảng: #F8FAFC
- Viền card/bảng: 1px #E2E8F0 | Đường kẻ ô bảng: 1px #F1F5F9
- Primary: #2563EB | Text chính: #0F172A | Text phụ: #64748B | Muted: #94A3B8

2. Cấu trúc Auto Layout dọc (Padding 20px 24px, Gap 16px, bỏ thanh topbar trên cùng):
- Page Header (Horizontal, Space Between, Align Bottom):
  + Trái (Vertical, Gap 4px): Breadcrumb uppercase "VẬN HÀNH / CHUYẾN XE" (11.5px SemiBold #64748B), Title "Danh sách chuyến xe" (20px SemiBold #0F172A), Subtitle "Theo dõi nhập hàng, đối soát số lượng bán – rác hủy và chi phí thanh toán nhà cung cấp." (12.5px #64748B).
  + Phải: Button Primary "+ Tạo chuyến xe mới" (Height 36px, Radius 8px, Fill #2563EB, Text #FFFFFF).

- 4 Thẻ KPI (Horizontal, Gap 14px, 4 thẻ bằng nhau, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0, Padding 14px 16px, Space Between):
  + Thẻ 1: "TỔNG CHUYẾN XE" / "12 chuyến" + Icon Truck (#2563EB) trong ô 40×40px radius 12px nền #EFF6FF.
  + Thẻ 2: "TỔNG KHỐI LƯỢNG NHẬP" / "63.470 kg" + Icon Scale (#D97706) nền #FFFBEB.
  + Thẻ 3: "ĐANG XỬ LÝ" / "3 chuyến" (số màu #D97706) + Icon Clock (#EA580C) nền #FFF7ED.
  + Thẻ 4: "TỔNG THANH TOÁN NCC" / "1.624.474.500 ₫" (chữ màu #059669) + Icon DollarSign (#059669) nền #ECFDF5.

- Filter Bar Card (Vertical, Padding 14px, Gap 10px, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0):
  + Tiêu đề: Icon Filter + "BỘ LỌC & TÌM KIẾM CHUYẾN XE" (11px SemiBold Uppercase #64748B).
  + Hàng input (Horizontal, Gap 10px, Align Bottom):
    * "Từ khóa tìm kiếm" (Fill width, height 36px, icon Search)
    * "Khoảng ngày (Từ – Đến)" (1 khung duy nhất height 36px, icon Calendar + "dd/mm/yyyy – dd/mm/yyyy")
    * "Nhà cung cấp" (Width 224px, height 36px, "Tất cả nhà cung cấp" + icon ChevronDown căn giữa phải)
    * Nút "Tìm kiếm" (Height 36px, #2563EB) + Nút icon Làm mới (36×36px, stroke #E2E8F0).

- Data Table Card (Vertical, Radius 12px, Fill #FFFFFF, Stroke #E2E8F0):
  + 9 cột (Header height 38px #F8FAFC, 10 dòng dữ liệu mẫu height 40px, tất cả mã/số liệu không xuống dòng):
    MÃ CHUYẾN XE (160px, #2563EB) | BIỂN SỐ XE (128px, badge #F8FAFC viền #E2E8F0) | NHÀ CUNG CẤP (Fill) | NGÀY NHẬP (116px, định dạng 07/12/2026) | TRẠNG THÁI (140px, pill badge có chấm màu: "Đang xử lý" vàng, "Hoàn thành" xanh) | RÁC HỦY (116px, căn phải, số màu đen #0F172A + kg) | TỔNG KHỐI LƯỢNG (144px, căn phải) | TỔNG TIỀN (160px, căn phải, SemiBold) | THAO TÁC (96px, icon Eye & Pencil).
  + Pagination Bar ở đáy (Height 48px, Fill #F8FAFC, chia 3 vùng): Trái "Hiển thị 1–10 / 12 chuyến xe" + Select "Số dòng: 10"; Giữa cụm nút "< [1] [2] >" (trang 1 active #2563EB); Phải "Trang 1 / 2".
```

### Prompt 2 — Vẽ Frame `02_Shipment_Form_Drawer`

```text
Hãy nhân bản Frame "01_Shipment_List_View" thành Frame "02_Shipment_Form_Drawer" (1440×900), phủ lên trên một lớp Overlay (#0F172A opacity 40%, Background Blur 2px), và vẽ ở chính giữa màn hình một Modal lớn kích thước 1360×828px (Radius 16px, Fill #FFFFFF, Stroke 1px #E2E8F0, Shadow Modal) sử dụng font "Be Vietnam Pro" (tabular-nums) và Auto Layout dọc chia 4 phần rõ ràng:

1. Modal Header (Fixed 56px, Padding 0 24px, Bottom Stroke #E2E8F0, Space Between):
- Trái: Icon Box 32×32px (#EFF6FF, icon Truck #2563EB) + Title "Chi tiết chuyến xe · CX-261207-001" (16px SemiBold) + Pill Badge "● Đang xử lý" (#FFFBEB, viền #FDE68A, chữ #B45309).
- Phải: Select "Trạng thái: Đang xử lý" (Height 32px, icon ChevronDown) + Nút đóng "X" (32×32px).

2. Phần 1 — Thông tin chung (Padding 16px 24px, Fill #F8FAFC 70%, Bottom Stroke #E2E8F0):
- Tiêu đề: Hình tròn 20×20px số "1" + "THÔNG TIN CHUNG".
- 3 cột ngang (Gap 14px):
  + "Nhà cung cấp *" (42%): Select 36px "NCC-002 — HTX Rau Sạch Đà Lạt GAP" + ChevronDown.
  + "Biển số xe *" (25%): Input 36px "29C-542.19".
  + "Mã chuyến xe *" (33%): Input Group 36px gồm ô "CX-261207-001" gắn liền nút "Tự sinh mã" có icon cây bút phép (Wand2 #2563EB).

3. Phần 2 — Danh sách hàng hóa (Padding 16px 24px, Bottom Stroke #E2E8F0):
- Toolbar: Hình tròn "2" + "DANH SÁCH HÀNG HÓA" + Pill "3 dòng" | Phải: Nút "+ Thêm hàng hóa" (Height 32px, Fill #EFF6FF, Stroke #BFDBFE, Text #1D4ED8).
- Bảng 10 cột (Radius 12px, Stroke #E2E8F0, tiêu đề nowrap):
  Mã hàng (112px) | Tên hàng (Fill) | Mã user nhập (128px) | Số lượng kg (112px) | Giá nhập ₫ (128px, format dấu chấm hàng nghìn: 24.500) | SL đã bán (96px) | Chênh lệch (96px, căn giữa, trung tính không màu sắc: hiện "-" nếu bằng 0, "15" nếu dương) | SL rác hủy (112px, chữ màu đen #0F172A) | Thành tiền ₫ (144px, căn phải, SemiBold) | Xóa (48px, icon Trash2).
- Điền 3 dòng dữ liệu mẫu (Cà chua Beef 2.400kg × 24.500đ, Xà lách Romaine 1.150kg × 32.000đ, Ớt chuông đỏ 820kg × 46.000đ) + dòng Footer "TỔNG TIỀN HÀNG (SAU TRỪ RÁC HỦY)" căn phải thẳng cột Thành tiền: "130.515.000 ₫".

4. Phần 3 — Chi phí chuyến xe (Padding 16px 24px):
- Toolbar: Hình tròn "3" + "CHI PHÍ CHUYẾN XE" | Phải: Nút "+ Thêm chi phí" (Height 30px, #FFFFFF, Stroke #E2E8F0).
- Bảng 5 cột: Tên chi phí (Fill) | Số lượng / Klg (144px) | Đơn giá ₫ (160px, format 850.000) | Thành tiền ₫ (176px) | Xóa (44px).
- 3 dòng mẫu + dòng Footer "TỔNG CHI PHÍ CHUYẾN XE": "1.550.000 ₫".

5. Phần 4 — Thanh tổng kết cố định ở đáy (Padding 16px 24px, Fill #F8FAFC, Top Stroke #E2E8F0, Horizontal Gap 16px):
- Bên trái là 3 Card tổng kết bằng nhau (Gap 12px, căn giữa cả ngang lẫn dọc, không có dòng phụ):
  + Card 1 (#FFFFFF, Stroke #E2E8F0, Radius 12px): "TỔNG KHỐI LƯỢNG" / "4.370 kg"
  + Card 2 (#FFFFFF, Stroke #E2E8F0, Radius 12px): "TỔNG RÁC HỦY" / "95 kg"
  + Card 3 (#EFF6FF 60%, Stroke #BFDBFE, Radius 12px): "TỔNG THANH TOÁN TRẢ NCC" (#1D4ED8) / "132.065.000 ₫" (#2563EB, 17px Bold)
- Bên phải: Nút "Hủy" (38px, #FFFFFF, Stroke #E2E8F0) + Nút "Cập nhật" (38px, min 148px, #2563EB, chữ trắng).
```

### Prompt 3 — Vẽ Frame `03_Product_Picker_Modal`

```text
Hãy nhân bản Frame "02_Shipment_Form_Drawer" thành Frame "03_Product_Picker_Modal" (1440×900), phủ thêm một lớp Overlay (#0F172A opacity 40%, Blur 2px) lên trên Modal chi tiết, và vẽ ở chính giữa màn hình Popup "Chọn hàng hóa từ danh mục" kích thước 940×740px (Radius 12px, Fill #FFFFFF, Stroke 1px #E2E8F0, Shadow Modal) sử dụng font "Be Vietnam Pro" (tabular-nums) và Auto Layout dọc:

1. Header (Height 52px, Padding 0 20px, Fill #F8FAFC 80%, Bottom Stroke #E2E8F0, Space Between):
- Trái: Icon Box 28×28px (#EFF6FF, icon PackagePlus #2563EB) + Title "Chọn hàng hóa từ danh mục" (14.5px SemiBold) + Pill "14 mặt hàng".
- Phải: Nút đóng "X" (28×28px).

2. Search Bar Area (Horizontal, Padding 12px 20px, Gap 12px, Bottom Stroke #E2E8F0):
- Input tìm kiếm (Fill, Height 34px, Radius 8px, Fill #F8FAFC, Stroke #E2E8F0): icon Search + "Tìm nhanh theo mã hàng (VD: NS-CC01) hoặc tên hàng hóa...".
- Pill đếm số lượng (Height 34px, Radius 8px, Fill #F8FAFC, Stroke #E2E8F0): "Đã chọn: 0 mặt hàng".

3. Bảng Danh Mục (6 cột, Header #F8FAFC 11px SemiBold Uppercase nowrap, dòng height 40px):
- Checkbox (44px) | Mã hàng (112px, #2563EB) | Tên hàng hóa (Fill, kèm pill nhỏ "Đã có" màu #EFF6FF cho các món đã có trong chuyến) | Số lượng (kg) (128px, ô input inline mặc định giá trị "0") | Giá nhập (₫) (144px, ô input inline format dấu chấm hàng nghìn như "24.500") | SL rác hủy (128px, ô input inline mặc định "0", chữ đen #0F172A).
- Hiển thị khoảng 10 dòng sản phẩm nông sản Việt Nam thực tế (Cà chua Beef Đà Lạt loại 1, Xà lách Romaine thủy canh, Khoai tây bi vàng Đà Lạt, Ớt chuông đỏ Palermo, Bơ sáp 034 Đắk Lắk, Sầu riêng Ri6 tuyển chọn...).

4. Footer (Height 52px, Padding 10px 20px, Fill #F8FAFC, Top Stroke #E2E8F0, Space Between):
- Trái: Text nhỏ "Mẹo: Nhập trực tiếp số lượng hoặc giá nhập sẽ tự động chọn dòng." (12px #64748B).
- Phải: Nút "Hủy" (34px, #FFFFFF, Stroke #E2E8F0) + Nút "[Check] Xác nhận thêm (0) mặt hàng" (34px, #94A3B8 khi 0 hoặc #2563EB khi >= 1).
```

