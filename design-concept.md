# Design Concept: Phân Hệ Quản Lý Chuyến Xe (Truck / Shipment Management)

Tài liệu đặc tả định hướng thiết kế giao diện (UI/UX) dành cho phân hệ **Quản lý Chuyến xe** trong hệ thống ERP vận hành kho bãi, thu mua và phân phối hàng hóa.

---

## 1. Chân Dung Người Dùng & Bối Cảnh Thao Tác

| Tiêu chí | Đặc tả thực tế |
| :--- | :--- |
| **Đối tượng sử dụng** | Nhân viên kế toán kho, Điều phối viên vận tải, Quản lý thu mua. |
| **Thiết bị & Môi trường** | Màn hình Desktop/Laptop (`1366px` – `1920px+`), làm việc liên tục 6–8 giờ/ngày trong môi trường văn phòng hoặc trạm cân kho. |
| **Tần suất & Tính chất** | Nhập liệu bảng biểu cường độ cao, đối chiếu số lượng nhập – bán – rác hủy, kiểm tra chi phí và tổng thanh toán theo từng chuyến xe. |
| **Mục tiêu UX cốt lõi** | **Tốc độ nhập liệu** (hỗ trợ `Tab`/`Enter` như Excel), **Độ chính xác thị giác** (số liệu thẳng hàng `tabular-nums`, format hàng nghìn rõ ràng), **Giảm mỏi mắt** (nền sáng dịu, bo góc hiện đại, không gradient trang trí). |

---

## 2. Đề Xuất 3 Hướng Phong Cách Thiết Kế (B2B / High-Density ERP)

Cả 3 phương án đều tuân thủ nguyên tắc **Zero-Chrome & Hairline-Driven** (loại bỏ gradient trang trí và card lồng nhiều lớp; dùng đường viền `1px` sắc nét, bo góc tinh tế `8px–16px` và đổ bóng siêu mảnh để tối đa hóa diện tích hiển thị dữ liệu).

### Hướng 1: Industrial Swiss Grid (Lưới Thụy Sĩ Công Nghiệp — *Đã chọn & Tinh chỉnh Hiện đại*)
* **Cảm hứng:** Linear, Stripe Dashboard, SAP Fiori Horizon (Light).
* **Đặc trưng thị giác:** Nền canvas xám lạnh cực nhẹ (`#F8FAFC`), bề mặt bảng và thẻ trắng tinh (`#FFFFFF`), phân tách khối bằng đường viền hairline (`#E2E8F0`), bo góc hiện đại (`rounded-xl` cho bảng/thẻ/bộ lọc, `rounded-lg` cho input/nút, `rounded-2xl` cho Modal chi tiết, `rounded-full` cho badge trạng thái). Điểm nhấn chính dùng Cobalt Blue (`#2563EB`) và xanh ngọc (`#059669`) cho tổng thanh toán NCC.
* **Ưu điểm:** Độ tương phản chữ-nền cao, bảng biểu thoáng và sắc nét dù mật độ dữ liệu dày, phù hợp nhất cho thao tác kế toán – đối soát nhiều giờ.

### Hướng 2: Warm Ledger Paper (Sổ Kế Toán Hiện Đại)
* **Cảm hứng:** Xero, Ramp, Harvest.
* **Đặc trưng thị giác:** Thay nền trắng tinh bằng tông giấy ấm nhẹ (`#FAF9F5` / `#F4F3EE`) giúp giảm ánh sáng xanh gây mỏi mắt. Sử dụng màu mực Slate đậm (`#1E293B`) kết hợp xanh Teal trầm (`#0F766E`) cho các nút hành động chính.
* **Ưu điểm:** Tạo cảm giác "sổ sách tài chính" tin cậy, dịu mắt cho nhân viên kế toán kho làm việc ca tối hoặc phòng ánh sáng mạnh.

### Hướng 3: High-Contrast Operations Console (Bảng Điều Phối Tương Phản Cao)
* **Cảm hứng:** Flexport, Samsara, hệ thống WMS công nghiệp.
* **Đặc trưng thị giác:** Khung điều hướng dùng nền Slate tối (`#0F172A`) để neo thị giác, tách biệt hoàn toàn với vùng làm việc bảng biểu nền sáng (`#FFFFFF`) có đường kẻ ô rõ nét (`#CBD5E1`). Điểm nhấn sử dụng xanh dương kết hợp hổ phách (`#D97706`).
* **Ưu điểm:** Tách biệt rành mạch giữa vùng điều hướng hệ thống và vùng nhập liệu.

---

## 3. Hệ Thống Bảng Màu & Semantic Tokens (Hướng 1 — Hiện Hành)

### 3.1. Bảng màu nền tảng

| Token | Mã Hex | Vai trò sử dụng |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | Nền tổng thể của trang (List View & khu vực phụ) |
| `--bg-surface` | `#FFFFFF` | Nền bảng dữ liệu, thẻ KPI, Modal, Input, Filter bar |
| `--bg-surface-subtle` | `#F8FAFC` / `#F1F5F9` | Nền Table Header (`<th>`), dòng tổng kết, hover row |
| `--text-primary` | `#0F172A` | Tiêu đề, số liệu chính, số lượng rác hủy, nội dung bảng |
| `--text-secondary` | `#475569` / `#64748B` | Nhãn form, tên cột bảng, đường dẫn breadcrumb, đơn vị phụ |
| `--text-muted` | `#94A3B8` | Placeholder, dấu `-` khi không chênh lệch, icon phụ |
| `--border-default` | `#E2E8F0` | Đường kẻ `1px` phân chia hàng/cột bảng, viền thẻ và input |
| `--color-primary` | `#2563EB` | Nút `[+ Tạo chuyến xe mới]`, `[Tìm kiếm]`, `[Lưu]` / `[Cập nhật]`, link Mã chuyến |
| `--color-primary-hover` | `#1D4ED8` | Trạng thái hover của nút chính |

### 3.2. Semantic Colors cho Trạng Thái & KPI

| Trạng thái nghiệp vụ | Text Color | Background | Border | Áp dụng cụ thể |
| :--- | :--- | :--- | :--- | :--- |
| **Hoàn thành (`Success`)** | `#047857` / `#059669` | `#ECFDF5` | `#A7F3D0` | Badge `Hoàn thành` (chấm `#10B981`), thẻ KPI `Tổng thanh toán NCC` |
| **Đang xử lý (`Warning`)** | `#B45309` / `#D97706` | `#FFFBEB` | `#FDE68A` | Badge `Đang xử lý` (chấm `#F59E0B`), thẻ KPI `Đang xử lý` & `Tổng khối lượng nhập` |
| **Nháp / Thông tin (`Info`)** | `#1D4ED8` / `#2563EB` | `#EFF6FF` | `#BFDBFE` | Badge `Nháp` (chấm `#3B82F6`), thẻ KPI `Tổng chuyến xe` & `Tổng thanh toán trả NCC` |

> [!NOTE]
> **Quy ước hiển thị số liệu trên bảng:**
> - **Số lượng `Rác hủy`:** Giữ màu chữ đen chuẩn (`#0F172A`), không tô màu đỏ để giữ bảng sạch sẽ, dễ quét mắt.
> - **Cột `Chênh lệch`:** Hiển thị trung tính không màu sắc, căn giữa; hiển thị `-` khi bằng `0`, hiển thị số bình thường (không có dấu `+`) khi dương, và `-N` khi âm.

---

## 4. Hệ Thống Font Chữ (Typography & Tabular Numbers)

Sử dụng thống nhất bộ font **`Be Vietnam Pro`** cho toàn bộ giao diện (tiêu đề, nhãn, tên hàng hóa, mã chuyến xe, biển số xe và số liệu kế toán) để đảm bảo dấu tiếng Việt sắc nét ở cỡ nhỏ (`12px–13px`), đường nét hiện đại, mềm mại và thẳng cột tuyệt đối nhờ `tabular-nums`.

```css
@import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');

.erp-numeric {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1, "zero" 1;
}
```

### Thang kích thước chữ (High-Density Scale)

| Thành phần | Font Size / Line Height | Weight | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Breadcrumb** | `11.5px` / `16px` | `600` (SemiBold) | Uppercase (`VẬN HÀNH / CHUYẾN XE`), màu `#64748B` |
| **Tiêu đề trang** | `20px` / `28px` | `600` (SemiBold) | Gọn gàng, đặt ngay dưới breadcrumb |
| **Giá trị thẻ KPI** | `20px` / `28px` | `700` (Bold) | `tabular-nums`, kèm đơn vị nhỏ (`chuyến`, `kg`) |
| **Table Header (`<th>`)** | `11px` / `16px` | `600` (SemiBold) | Uppercase (`tracking-wider`), `whitespace-nowrap`, màu `#64748B` |
| **Table Cell & Form Input** | `13px` / `18px` | `400` / `500` | Chiều cao dòng bảng `40px`, input `36px` |
| **Giá trị tổng kết (Modal Footer)** | `16px–17px` / `24px` | `700` (Bold) | `tabular-nums`, căn giữa trong 3 thẻ tổng kết |

---

## 5. Cấu Trúc Layout Chi Tiết

### 5.1. Màn Hình 1: Danh Sách Chuyến Xe (List View)

Bố cục toàn màn hình dạng **Full-Width Workspace** (`max-width: 1440px`, `padding: 20px 24px`), bỏ topbar thừa, xếp dọc 4 khối rõ ràng:

```text
VẬN HÀNH / CHUYẾN XE
Danh sách chuyến xe                                         [ + Tạo chuyến xe mới ]
Theo dõi nhập hàng, đối soát số lượng bán – rác hủy và chi phí thanh toán nhà cung cấp.

+------------------+  +---------------------+  +------------------+  +---------------------+
| TỔNG CHUYẾN XE   |  | TỔNG KHỐI LƯỢNG NHẬP|  | ĐANG XỬ LÝ       |  | TỔNG THANH TOÁN NCC |
| 12 chuyến   [🚚] |  | 63.470 kg      [⚖️] |  | 3 chuyến    [🕒] |  | 1.624.474.500 ₫ [$] |
+------------------+  +---------------------+  +------------------+  +---------------------+

+-----------------------------------------------------------------------------------------+
| ▽ BỘ LỌC & TÌM KIẾM CHUYẾN XE                                                           |
| [🔍 Tìm theo tên, mã số hoặc biển số...] [📅 Từ – Đến] [Tất cả nhà cung cấp v] [Tìm] [↻]|
+-----------------------------------------------------------------------------------------+
| Mã chuyến | Biển số | Nhà cung cấp | Ngày nhập | Trạng thái | Rác hủy | Tổng KL | Tổng tiền | Thao tác |
| CX-2612-01|29C-542.19| HTX Đà Lạt  |07/12/2026 | ● Đang xử lý|   95 kg| 4.370 kg|132.065.000₫| [👁] [✏] |
+-----------------------------------------------------------------------------------------+
| Hiển thị 1–10 / 12 chuyến  Số dòng: [10 v]       [<] [1] [2] [>]            Trang 1 / 2 |
+-----------------------------------------------------------------------------------------+
```

* **Header trang:** Breadcrumb tối giản `VẬN HÀNH / CHUYẾN XE` ở trên cùng; tiêu đề `Danh sách chuyến xe` + mô tả ngắn bên trái; nút Primary `[+ Tạo chuyến xe mới]` bên phải.
* **4 Thẻ Thống Kê KPI:** `Tổng chuyến xe`, `Tổng khối lượng nhập`, `Đang xử lý`, `Tổng thanh toán NCC` — mỗi thẻ có nhãn uppercase, số liệu lớn bên trái và ô icon bo góc nền màu dịu bên phải; tự động cập nhật theo bộ lọc.
* **Filter Bar:** Có tiêu đề `BỘ LỌC & TÌM KIẾM CHUYẾN XE` và nhãn cho từng trường:
  1. `Từ khóa tìm kiếm` (tìm real-time theo mã chuyến, biển số xe, nhà cung cấp, tên hàng).
  2. `Khoảng ngày (Từ – Đến)` (gộp chung 1 khung nhập liệu có icon lịch và nút `×` xóa nhanh).
  3. `Nhà cung cấp` (dropdown chuẩn hóa với `appearance-none` + icon `ChevronDown` căn giữa).
  4. Nút `[Tìm kiếm]` và nút icon `[Làm mới]`.
* **Data Table mật độ cao & Responsive:**
  * Chiều cao mỗi hàng `40px`, toàn bộ các cột mã/biển số/ngày/trạng thái/số liệu dùng `whitespace-nowrap` để không bị gãy dòng; cuộn ngang mượt (`overflow-x-auto`) trên màn hình hẹp.
  * Thứ tự cột: `Mã chuyến xe` | `Biển số xe` | `Nhà cung cấp` | `Ngày nhập` (định dạng `DD/MM/YYYY`) | `Trạng thái` (pill badge `Hoàn thành` / `Đang xử lý` / `Nháp`) | `Rác hủy` (màu đen `#0F172A`) | `Tổng khối lượng` | `Tổng tiền` | `Thao tác` (`Xem` / `Sửa`).
* **Pagination Bar:** Mặc định **10 dòng/trang** (`10 / 20 / 50 / 100`), cụm nút phân trang **căn giữa**, thông tin số bản ghi ở bên trái và chỉ số `Trang X / Y` ở bên phải.

---

### 5.2. Màn Hình 2: Centered Modal — Tạo Mới, Xem Chi Tiết & Cập Nhật Chuyến Xe

Container dạng **Centered Large Modal** (`max-width: 1360px`, `max-height: 92vh`, `rounded-2xl`) căn giữa màn hình với nền `backdrop-blur-[2px]`, hỗ trợ **3 chế độ độc lập**:
* **`create` (Tạo mới):** Cho phép nhập liệu đầy đủ, footer có nút `[Hủy]` và `[Lưu chuyến xe]`.
* **`view` (Xem chi tiết — khi click dòng hoặc icon Mắt):** Toàn bộ trường nhập ở trạng thái chỉ đọc (`readOnly`/`disabled`), ẩn nút `[Tự sinh mã]`, `[+ Thêm hàng hóa]`, `[+ Thêm chi phí]`, cột `Xóa` và nút `[Cập nhật]`; footer chỉ hiển thị nút `[Đóng]`.
* **`edit` (Chỉnh sửa — khi click icon Bút):** Cho phép chỉnh sửa và bấm `[Cập nhật]` kèm thông báo toast thành công.

#### Cấu trúc 4 phần bên trong Modal:
1. **Header cố định (`56px`):** Icon xe tải + Tiêu đề + Pill Badge trạng thái bên trái; Dropdown đổi trạng thái (ẩn khi xem chi tiết) + nút đóng `[✕]` (`Esc`) bên phải.
2. **Phần 1 — Thông tin chung (3 cột ngang):**
   * `Nhà cung cấp *` (dropdown chuẩn hóa `ChevronDown`), `Biển số xe *` (auto-uppercase), `Mã chuyến xe *` (gắn liền nút `[Tự sinh mã]` dùng icon cây bút phép `Wand2`).
3. **Phần 2 — Danh sách hàng hóa & Popup danh mục:**
   * **Popup Danh mục hàng hóa (`max-width: 940px`, `rounded-xl`):** Tìm kiếm real-time; bảng responsive (`min-w-[760px]`, `whitespace-nowrap` tiêu đề); cột `Checkbox` chọn nhiều dòng; nhập trực tiếp `Số lượng` (**mặc định `0`**), `Giá nhập` (format dấu chấm hàng nghìn `24.500`), `SL rác hủy` (màu đen); tự động tick chọn khi người dùng nhập số.
   * **Bảng Chi tiết hàng hóa (10 cột, responsive `min-w-[1140px]`):**
     `Mã hàng` | `Tên hàng` | `Mã user nhập` | `Số lượng (kg)` | `Giá nhập (₫)` (format `24.500`) | `SL đã bán` | `Chênh lệch` (căn giữa, trung tính không màu, hiện `-` nếu `= 0`, số bình thường nếu dương) | `SL rác hủy` (màu đen `#0F172A`) | `Thành tiền (₫)` (`(Số lượng - SL rác hủy) × Giá nhập`) | `Xóa` (ẩn khi xem chi tiết).
   * Có dòng tổng kết cuối bảng: **`TỔNG TIỀN HÀNG (SAU TRỪ RÁC HỦY)`**.
4. **Phần 3 — Chi phí chuyến xe:**
   * Bảng 5 cột (`Tên chi phí` có gợi ý preset, `Số lượng / Klg`, `Đơn giá` format `850.000`, `Thành tiền`, `Xóa`) + dòng footer **`TỔNG CHI PHÍ CHUYẾN XE`**.
5. **Phần 4 — Thanh tổng kết cố định dạng 3 Card & Hành động:**
   * 3 thẻ căn giữa nội dung (`flex flex-col items-center justify-center text-center`):
     1. `Tổng khối lượng` (`kg`)
     2. `Tổng rác hủy` (`kg`, màu đen `#0F172A`)
     3. `Tổng thanh toán trả NCC` (nền xanh nhạt `#EFF6FF/60`, chữ `#2563EB` đậm, không có dòng phụ bên dưới)
   * Cụm nút hành động bên phải: `[Đóng]` (chế độ xem) hoặc `[Hủy]` + `[Lưu chuyến xe]` / `[Cập nhật]`.

---

## 6. Quy Tắc Tương Tác Bàn Phím & Tốc Độ Nhập Liệu

1. **Điều hướng bảng như Excel:** Trong Phần 2, nhấn `Tab` di chuyển sang ô kế tiếp cùng hàng; nhấn `Enter` di chuyển xuống ô cùng cột ở hàng tiếp theo.
2. **Focus Ring rõ ràng:** Ô đang active có viền `#2563EB` kèm ring nhẹ `ring-[#2563EB]/15` giúp nhận diện nhanh vị trí con trỏ.
3. **Phím tắt `Esc`:** Đóng nhanh Popup danh mục hoặc Modal chi tiết chuyến xe.


---

## 7. Đặc Tả Phân Hệ Tiếp Theo: Quản Lý Phiếu Bán Hàng (Sales Order Management)

Phân hệ **Quản lý Phiếu bán hàng** kế thừa toàn bộ Design System đã thống nhất ở trên (**Hướng 1 — Industrial Swiss Grid hiện đại**, font `Be Vietnam Pro` + `tabular-nums`, bảng mật độ cao `40px/row`, bo góc `rounded-xl` / `rounded-lg` / `rounded-2xl`, nút dropdown chuẩn `ChevronDown`, và Modal căn giữa).

### 7.1. Chân Dung Người Dùng & Mục Tiêu Nghiệp Vụ

| Tiêu chí | Đặc tả thực tế |
| :--- | :--- |
| **Đối tượng sử dụng** | Nhân viên bán hàng tại kho, Kế toán công nợ, Điều phối xuất hàng. |
| **Bối cảnh thao tác** | Xuất bán hàng trực tiếp từ tồn kho của từng **Chuyến xe** đã nhập, theo dõi công nợ khách hàng và đối chiếu tồn còn lại trên từng chuyến xe theo thời gian thực. |
| **Nguyên tắc kiểm soát** | Không cho phép xuất vượt quá `Số lượng còn lại` của từng mặt hàng trên chuyến xe nguồn (cảnh báo đỏ tức thì ngay tại Popup chọn hàng). |

### 7.2. Màn Hình 1: Danh Sách Phiếu Bán Hàng (List View)

Bố cục **Full-Width Workspace** (`max-width: 1440px`, `padding: 20px 24px`), giữ nguyên cấu trúc 4 tầng đồng bộ với phân hệ Chuyến xe:

```text
BÁN HÀNG / PHIẾU BÁN HÀNG
Danh sách Phiếu bán hàng                                    [ + Tạo phiếu bán hàng ]
Quản lý xuất bán hàng hóa theo chuyến xe, theo dõi doanh thu và trạng thái hoàn tất.

+------------------+  +---------------------+  +------------------+  +---------------------+
| TỔNG PHIẾU BÁN   |  | TỔNG SẢN LƯỢNG XUẤT |  | PHIẾU ĐANG MỞ    |  | TỔNG DOANH THU BÁN  |
| 24 phiếu    [🧾] |  | 41.250 kg      [📦] |  | 5 phiếu     [🕒] |  | 1.285.400.000 ₫ [$] |
+------------------+  +---------------------+  +------------------+  +---------------------+

+-----------------------------------------------------------------------------------------+
| ▽ BỘ LỌC & TÌM KIẾM PHIẾU BÁN HÀNG                                                      |
| [🔍 Tìm theo tên hoặc mã phiếu...] [Khách hàng v] [📅 Khoảng ngày Từ – Đến] [Tìm] [↻]   |
+-----------------------------------------------------------------------------------------+
| Mã phiếu       | Ngày bán   | Khách hàng            | Tổng SL  | Tổng tiền     | Trạng thái | Thao tác |
| BH 09082026TC  | 09/08/2026 | Siêu thị Mini Mart A  | 1.250 kg | 48.500.000 ₫  | ● Open     | [👁] [✏] |
| BH 08082026NB  | 08/08/2026 | Chuỗi Bếp Ăn Công Nghiệp| 3.400 kg| 112.800.000 ₫| ● Done     | [👁] [✏] |
+-----------------------------------------------------------------------------------------+
| Hiển thị 1–10 / 24 phiếu   Số dòng: [10 v]       [<] [1] [2] [3] [>]        Trang 1 / 3 |
+-----------------------------------------------------------------------------------------+
```

* **Header & Toolbar:**
  * Breadcrumb tối giản: `BÁN HÀNG / PHIẾU BÁN HÀNG` (`11.5px SemiBold Uppercase #64748B`).
  * Tiêu đề `Danh sách Phiếu bán hàng` (`20px SemiBold`) bên trái; nút Primary `[+ Tạo phiếu bán hàng]` (`#2563EB`, `height: 36px`, `rounded-lg`) ở góc trên bên phải.
* **4 Thẻ Thống Kê KPI (`rounded-xl`, đồng bộ phong cách):**
  * `Tổng phiếu bán` (icon `Receipt` trên `#EFF6FF`) | `Tổng sản lượng xuất` (icon `Package` trên `#FFFBEB`) | `Phiếu đang mở (Open)` (icon `Clock` trên `#FFF7ED`) | `Tổng doanh thu bán` (chữ `#059669`, icon `DollarSign` trên `#ECFDF5`).
* **Bar Tìm kiếm & Bộ lọc (`rounded-xl`, tiêu đề `BỘ LỌC & TÌM KIẾM PHIẾU BÁN HÀNG`):**
  1. **Ô tìm kiếm** (`flex: 1`, `min-width: 240px`): Placeholder `"Tìm theo tên hoặc mã phiếu..."`.
  2. **Dropdown chọn Khách hàng** (`width: 224px`, `appearance-none` + `ChevronDown` căn giữa).
  3. **Khoảng thời gian** (gộp chung 1 khung `Từ ngày – Đến ngày` có icon lịch `Calendar` và nút `×` xóa nhanh).
  4. **Cụm nút:** `[Tìm kiếm]` (`#2563EB`) và nút icon `[Làm mới]` (`RotateCcw`).
* **Data Table phân trang (`40px/row`, `whitespace-nowrap` cho mã/ngày/trạng thái/số liệu):**

| Cột | Độ rộng gợi ý | Căn lề | Hiển thị & Quy tắc |
| :--- | :--- | :--- | :--- |
| 1. **Mã phiếu** | `160px` | Trái | `tabular-nums`, màu `#2563EB` (VD: `BH 09082026TC`), click mở chế độ Xem chi tiết |
| 2. **Ngày bán** | `120px` | Trái | Định dạng `DD/MM/YYYY` (`09/08/2026`), `tabular-nums`, màu `#64748B` |
| 3. **Khách hàng** | `Fill (min 220px)` | Trái | `line-clamp-1`, Font Medium `#0F172A` |
| 4. **Tổng số lượng** | `140px` | Phải | `tabular-nums`, đơn vị `kg` (`#94A3B8`) |
| 5. **Tổng tiền** | `160px` | Phải | `tabular-nums`, SemiBold `#0F172A` (format `48.500.000 ₫`) |
| 6. **Trạng thái** | `120px` | Trái | Pill Badge `rounded-full` phân biệt rõ:<br>• **`Open`**: nền `#EFF6FF`, viền `#BFDBFE`, chữ `#1D4ED8`, chấm `#3B82F6` (hoặc Amber `#FFFBEB`/`#B45309` nếu muốn nhấn chờ xử lý)<br>• **`Done`**: nền `#ECFDF5`, viền `#A7F3D0`, chữ `#047857`, chấm `#10B981` |
| 7. **Thao tác** | `96px` | Giữa | Icon **Mắt (`Eye`)** mở Xem chi tiết (`view` — chỉ đọc) và Icon **Bút (`Pencil`)** mở Chỉnh sửa (`edit`) |

* **Pagination Bar:** Mặc định **10 dòng/trang** (`10 / 20 / 50 / 100`), cụm nút phân trang **căn giữa**, bên trái hiển thị `Hiển thị 1–10 / N phiếu`, bên phải hiển thị `Trang X / Y`.

---

### 7.3. Màn Hình 2: Centered Large Modal — Tạo Mới, Xem Chi Tiết & Cập Nhật Phiếu Bán Hàng

Container dạng **Centered Large Modal** (`max-width: 1360px`, `max-height: 92vh`, `rounded-2xl`, nền `#FFFFFF`) với lớp phủ `backdrop-blur-[2px]`. Hỗ trợ đầy đủ **3 chế độ**: `create` (Tạo mới), `view` (Xem chi tiết — `readOnly`/`disabled` toàn bộ, ẩn nút thêm/xóa & nút Cập nhật, chỉ hiện `[Đóng]`) và `edit` (Chỉnh sửa).

#### A. Modal Header (`56px`)
* Bên trái: Icon Box `32×32px` (`#EFF6FF`, `Receipt`) + Tiêu đề (`Tạo phiếu bán hàng mới` hoặc `Chi tiết phiếu bán hàng · BH 09082026TC`) + Pill Badge trạng thái (`Open` / `Done`).
* Bên phải: Nút đóng `[✕]` (`Esc`).

#### B. Phần 1 — Thông Tin Chung (Header Form, 4 cột ngang)
Nền `#F8FAFC/70`, viền dưới `1px solid #E2E8F0`, `padding: 16px 24px`, `grid-template-columns: 1.5fr 1fr 1.2fr 0.8fr`, gap `14px`:
1. **Khách hàng `*`:** Dropdown chuẩn hóa (`appearance-none` + `ChevronDown`), có danh sách khách hàng sỉ/lẻ.
2. **Ngày bán `*`:** DatePicker (`DD/MM/YYYY`).
3. **Mã phiếu `*`:** Input group gồm ô nhập mã (mặc định tự sinh theo quy tắc `BH DDMMYYYYXX`, **vẫn cho phép sửa tay**) gắn liền nút `[Tự sinh mã]` dùng icon cây bút phép (`Wand2`).
4. **Trạng thái:** Dropdown chọn `Open` / `Done` (khi ở chế độ `view` chuyển sang chỉ đọc).

#### C. Phần 2 — Chi Tiết Hàng Hóa Xuất Bán (Items Table)
* **Toolbar phần:** Tiêu đề `2. Chi tiết hàng hóa xuất bán` + pill đếm số dòng bên trái; nút Soft Primary `[+ Thêm hàng hóa từ chuyến xe]` (`#EFF6FF`, viền `#BFDBFE`, chữ `#1D4ED8`) bên phải (ẩn ở chế độ `view`).
* **Bảng Chi Tiết Hàng Hóa (8 cột, responsive `min-w-[980px]`, tiêu đề `whitespace-nowrap`):**

| Cột | Độ rộng gợi ý | Căn lề | Hành vi & Hiển thị |
| :--- | :--- | :--- | :--- |
| 1. **STT** | `52px` | Giữa | Tự động đánh số `1, 2, 3...`, `tabular-nums`, `#64748B` |
| 2. **Mã hàng** | `112px` | Trái | Readonly, `#475569` |
| 3. **Tên hàng** | `Fill (min 190px)` | Trái | Text đậm `#0F172A` |
| 4. **Chuyến xe / Chủ hàng** | `160px` | Trái | Badge/tag gọn hiển thị nguồn hàng (VD: `HA445 / Hà`), nền `#F8FAFC`, viền `#E2E8F0` |
| 5. **Số lượng** | `120px` | Phải | Input số (`tabular-nums`), kiểm tra không vượt tồn còn lại của chuyến xe |
| 6. **Đơn giá (₫)** | `140px` | Phải | Input tiền tệ format dấu chấm hàng nghìn (`24.500`) |
| 7. **Thành tiền (₫)** | `156px` | Phải | Tự động tính (`Số lượng × Đơn giá`), `tabular-nums`, SemiBold `#0F172A` |
| 8. **Xóa** | `48px` | Giữa | Icon thùng rác `Trash2` (ẩn khi ở chế độ `view`) |

* **Dòng tổng kết cuối bảng (`<tfoot>`, nền `#F8FAFC`):**
  * Nhãn **`TỔNG CỘNG`** căn phải ở cột trước `Số lượng`.
  * Hiển thị **`Tổng SL`** thẳng hàng cột `Số lượng` (in đậm, kèm đơn vị `kg`).
  * Hiển thị **`Tổng tiền bán`** thẳng hàng cột `Thành tiền` (in đậm `#0F172A`).

#### D. Phần 3 — Footer Actions & Summary Cards
Nền `#F8FAFC`, viền trên `1px solid #E2E8F0`, `padding: 16px 24px`:
* **Bên trái — 2 Card tổng kết căn giữa nội dung (không có dòng phụ):**
  1. `TỔNG SỐ LƯỢNG XUẤT`: `1.250 kg` (card trắng `#FFFFFF`, viền `#E2E8F0`, `rounded-xl`).
  2. `TỔNG TIỀN BÁN HÀNG`: `48.500.000 ₫` (card nền `#EFF6FF/60`, viền `#BFDBFE`, chữ `#2563EB` đậm).
* **Bên phải — Cụm nút hành động:**
  * Chế độ `view`: Chỉ hiển thị nút `[Đóng]`.
  * Chế độ `create` / `edit`: Nút `[Hủy]` (Secondary `#FFFFFF`) và nút `[Lưu phiếu bán hàng]` / `[Cập nhật]` (Primary `#2563EB`, `min-width: 160px`).

---

### 7.4. Màn Hình 3: Nested Popup "Thêm Hàng Hóa Từ Chuyến Xe"

Mở đè lên Modal Phiếu bán hàng (`z-50`, `max-width: 1060px`, `max-height: 86vh`, `rounded-xl`, nền `#FFFFFF`, lớp phủ `bg-[#0F172A]/40 backdrop-blur-[2px]`):

* **Header (`52px`):** Icon `PackageSearch` (`#2563EB` trên `#EFF6FF`) + Tiêu đề `Thêm hàng hóa từ Chuyến xe` + pill đếm số dòng nguồn hàng khả dụng; nút `[✕]` bên phải.
* **Bộ lọc tìm kiếm (`padding: 12px 20px`):**
  * Ô tìm kiếm real-time: `"Tìm theo mã chuyến xe, mã hàng hoặc tên hàng..."`.
  * Pill đếm bên phải: `Đã chọn: N mặt hàng`.
* **Bảng Dữ Liệu Nguồn Hàng (9 cột, `min-w-[920px]`, tiêu đề `whitespace-nowrap`):**

| Cột | Độ rộng gợi ý | Căn lề | Hành vi & Hiển thị |
| :--- | :--- | :--- | :--- |
| 1. **Checkbox** | `44px` | Giữa | Tick chọn từng dòng hoặc chọn tất cả dòng đang lọc |
| 2. **Ngày chuyến xe** | `110px` | Trái | `DD/MM/YYYY`, `tabular-nums`, `#64748B` |
| 3. **Mã chuyến xe** | `132px` | Trái | Font Medium `#2563EB` (VD: `CX-261207-001` / `HA445`) |
| 4. **Nhà cung cấp / Chủ hàng** | `180px` | Trái | `line-clamp-1`, `#334155` |
| 5. **Mã hàng** | `104px` | Trái | `#475569` |
| 6. **Tên hàng** | `Fill (min 170px)` | Trái | `#0F172A` Medium |
| 7. **Số lượng còn lại** | `116px` | Phải | Tồn khả dụng trong chuyến xe, `tabular-nums`, SemiBold `#0F172A` |
| 8. **Đơn giá (₫)** | `116px` | Phải | Giá bán gợi ý format dấu chấm hàng nghìn (`24.500`) |
| 9. **SL muốn mua** | `136px` | Phải | Ô input số mặc định `0`; tự động tick Checkbox khi nhập `> 0` |

* **Trạng thái cảnh báo vượt tồn (`SL muốn mua > Số lượng còn lại`):**
  * Ô input `SL muốn mua` chuyển sang **viền đỏ `#DC2626`, nền `#FEF2F2`, chữ `#B91C1C`** kèm dòng thông báo lỗi nhỏ bên dưới (`Vượt tồn còn lại`) hoặc tooltip cảnh báo.
  * Hàng có lỗi vượt tồn được highlight nhẹ viền trái `#DC2626`; nút `[Xác nhận thêm (N) mặt hàng]` ở Footer tự động chuyển sang trạng thái **disabled** kèm thông báo nhắc sửa số lượng hợp lệ trước khi xác nhận.
* **Footer Popup:**
  * Bên trái: Ghi chú ngắn `Nhập số lượng muốn mua (≤ SL còn lại) để tự động chọn mặt hàng.`
  * Bên phải: Nút `[Hủy]` và nút `[✓ Xác nhận thêm (N) mặt hàng]` (`#2563EB`).


---

## 8. Đặc Tả Phân Hệ Tiếp Theo: Quản Lý Phiếu Thanh Toán / Đặt Cọc (Payment & Deposit Management)

Phân hệ **Quản lý Phiếu Thanh toán / Đặt cọc** kế thừa toàn bộ Design System đã thống nhất (**Hướng 1 — Industrial Swiss Grid hiện đại**, font `Be Vietnam Pro` + `tabular-nums`, bảng mật độ cao `40px/row`, bo góc `rounded-xl` / `rounded-lg` / `rounded-2xl`, nút dropdown chuẩn `ChevronDown`, và Modal căn giữa).

### 8.1. Chân Dung Người Dùng & Mục Tiêu Nghiệp Vụ

| Tiêu chí | Đặc tả thực tế |
| :--- | :--- |
| **Đối tượng sử dụng** | Kế toán công nợ, Thu ngân kho, Quản lý tài chính. |
| **Bối cảnh thao tác** | Ghi nhận tiền đặt cọc trước của khách hàng (`DC`) và thực hiện thanh toán / đối trừ công nợ nhiều phiếu bán hàng + phiếu cọc trong một lần thu/chi (`TT`). |
| **Nghiệp vụ đặc thù** | Hỗ trợ đối trừ tiền cọc âm, tự động phát hiện tiền cọc dư để tách phiếu cọc mới (`DC ...`), và ghi nhận chênh lệch trả khách / bồi thường ngay trên từng dòng công nợ. |

### 8.2. Màn Hình 1: Danh Sách Phiếu Thanh Toán / Đặt Cọc (List View)

Bố cục **Full-Width Workspace** (`max-width: 1440px`, `padding: 20px 24px`), giữ nguyên cấu trúc 4 tầng đồng bộ:

```text
TÀI CHÍNH / THANH TOÁN & ĐẶT CỌC
Quản lý Phiếu Thanh toán / Đặt cọc                              [ + Tạo phiếu mới ]
Theo dõi thu chi công nợ khách hàng, ghi nhận đặt cọc và đối trừ thanh toán.

+------------------+  +---------------------+  +------------------+  +---------------------+
| TỔNG SỐ PHIẾU    |  | TỔNG ĐÃ THANH TOÁN  |  | TỔNG CỌC ĐANG GIỮ|  | PHIẾU ĐANG MỞ (OPEN)|
| 18 phiếu    [💳] |  | 842.500.000 ₫  [💵] |  | 95.000.000 ₫ [🏦] |  | 4 phiếu        [🕒] |
+------------------+  +---------------------+  +------------------+  +---------------------+

+-----------------------------------------------------------------------------------------+
| ▽ BỘ LỌC & TÌM KIẾM PHIẾU THANH TOÁN / ĐẶT CỌC                                          |
| [🔍 Tìm theo mã số phiếu (TT..., DC...)...] [Khách hàng v] [📅 Từ – Đến] [Tìm] [↻]      |
+-----------------------------------------------------------------------------------------+
| Mã phiếu       | Loại phiếu | Khách hàng          | Ngày lập   | Tổng số tiền | Trạng thái | Thao tác |
| TT 09/08/2026  | Thanh toán | Siêu thị An Khang   | 09/08/2026 | 48.500.000 ₫ | ● Open     | [👁] [✏] |
| DC 09/09/2026  | Đặt cọc    | Bếp Ăn Bình Dương   | 09/09/2026 | 30.000.000 ₫ | ● Done     | [👁] [✏] |
+-----------------------------------------------------------------------------------------+
| Hiển thị 1–10 / 18 phiếu   Số dòng: [10 v]       [<] [1] [2] [>]            Trang 1 / 2 |
+-----------------------------------------------------------------------------------------+
```

* **Toolbar:** Breadcrumb `TÀI CHÍNH / THANH TOÁN & ĐẶT CỌC`; tiêu đề `Quản lý Phiếu Thanh toán / Đặt cọc` (`20px SemiBold`) bên trái; nút Primary `[+ Tạo phiếu mới]` (`#2563EB`, `height: 36px`) bên phải.
* **4 Thẻ Thống Kê KPI (`rounded-xl`):** `Tổng số phiếu`, `Tổng đã thanh toán` (`#059669`), `Tổng cọc đang giữ` (`#6D28D9` / `#2563EB`), `Phiếu đang mở (Open)` (`#D97706`).
* **Filter Bar (`rounded-xl`):**
  1. Ô tìm kiếm theo Mã số phiếu (`TT 09/08/2026`, `DC 09/09/2026`) hoặc tên khách hàng.
  2. Dropdown chọn `Khách hàng` (`appearance-none` + `ChevronDown`).
  3. Bộ chọn `Khoảng ngày (Từ – Đến)` gộp 1 ô duy nhất.
  4. Nút `[Tìm kiếm]` & nút icon `[Làm mới]`.
* **Data Table phân trang (`40px/row`, `whitespace-nowrap`, phân trang căn giữa mặc định 10 dòng/trang):**

| Cột | Độ rộng gợi ý | Căn lề | Hiển thị & Quy tắc |
| :--- | :--- | :--- | :--- |
| 1. **Mã phiếu** | `168px` | Trái | `tabular-nums`, màu `#2563EB` (VD: `TT 09/08/2026`, `DC 09/09/2026`) |
| 2. **Loại phiếu** | `132px` | Trái | Pill Badge phân biệt rõ:<br>• **`Thanh toán`**: nền `#EFF6FF`, viền `#BFDBFE`, chữ `#1D4ED8`<br>• **`Đặt cọc`**: nền `#F5F3FF`, viền `#DDD6FE`, chữ `#6D28D9` |
| 3. **Khách hàng** | `Fill (min 220px)` | Trái | `line-clamp-1`, Medium `#0F172A` |
| 4. **Ngày lập** | `120px` | Trái | Định dạng `DD/MM/YYYY`, `tabular-nums`, `#64748B` |
| 5. **Tổng số tiền** | `168px` | Phải | `tabular-nums`, SemiBold `#0F172A` (VNĐ) |
| 6. **Trạng thái** | `116px` | Trái | Pill Badge: **`Open`** (`#FFFBEB` / `#B45309`, chấm `#F59E0B`) hoặc **`Done`** (`#ECFDF5` / `#047857`, chấm `#10B981`) |
| 7. **Thao tác** | `96px` | Giữa | Icon **Mắt (`Eye`)** mở Xem chi tiết (`view`) và Icon **Bút (`Pencil`)** mở Chỉnh sửa (`edit`) |

---

### 8.3. Màn Hình 2: Centered Large Modal — Lập Phiếu Thanh Toán / Đặt Cọc

Container dạng **Centered Large Modal** (`max-width: 1360px`, `max-height: 92vh`, `rounded-2xl`, nền `#FFFFFF`), hỗ trợ 3 chế độ `create` / `view` (chỉ đọc) / `edit`.

#### Bước 1 — Segmented Control / Radio Card Chọn Loại Phiếu (Nổi bật trên cùng)
Đặt ngay dưới Modal Header (`padding: 14px 24px`, nền `#FFFFFF`, viền dưới `1px solid #E2E8F0`), gồm **2 Radio Card ngang (`grid-cols-2`, gap `12px`)**:
* **Card 1 — `[Thanh toán]`:** Icon `CreditCard` / `Receipt`, tiêu đề `Phiếu Thanh toán`, mô tả ngắn `Thu tiền bán hàng và đối trừ các phiếu đặt cọc của khách hàng`. Khi active: viền `2px solid #2563EB`, nền `#EFF6FF/50`.
* **Card 2 — `[Đặt cọc]`:** Icon `Wallet` / `PiggyBank`, tiêu đề `Phiếu Đặt cọc`, mô tả ngắn `Ghi nhận khoản tiền khách hàng đặt cọc trước để đối trừ sau`. Khi active: viền `2px solid #6D28D9`, nền `#F5F3FF/60`.
*(Khi ở chế độ `view` hoặc `edit`, không cho phép đổi loại phiếu để bảo toàn cấu trúc dữ liệu đã lưu).*

#### Phần 2 — Header Form (4 cột ngang)
Nền `#F8FAFC/70`, `padding: 16px 24px`, `grid-template-columns: 1.5fr 1fr 1.2fr 0.8fr`, gap `14px`:
1. **Khách hàng `*`:** Dropdown chuẩn hóa (`ChevronDown`). Khi đổi khách hàng ở loại `[Thanh toán]`, tự động nạp danh sách Phiếu bán hàng chưa thanh toán & Phiếu đặt cọc chưa sử dụng của khách hàng đó.
2. **Ngày lập `*`:** DatePicker (`DD/MM/YYYY`).
3. **Mã phiếu `*`:** Tự động sinh tiền tố **`TT`** hoặc **`DC`** theo loại phiếu + ngày lập (VD: `TT 07/12/2026-01` hoặc `DC 07/12/2026-01`), gắn nút `[Tự sinh mã]` icon `Wand2`, vẫn cho phép người dùng sửa tay.
4. **Trạng thái:** Dropdown `Open` / `Done`.

#### Phần 3 — Nội Dung Động (Dynamic Body) Theo Loại Phiếu

##### Trường hợp A: Chọn `[Đặt cọc]`
* Ẩn hoàn toàn bảng công nợ.
* Hiển thị Form gọn, thoáng (`max-width: 680px`, `padding: 24px`):
  * **Số tiền đặt cọc `*`:** Input cỡ lớn (`height: 48px`, font `20px Bold tabular-nums`, căn phải kèm hậu tố `₫`), tự động format dấu chấm hàng nghìn (`30.000.000`). Kèm dải nút chọn nhanh mệnh giá gợi ý (`+ 5.000.000`, `+ 10.000.000`, `+ 20.000.000`, `+ 50.000.000`).
  * **Ghi chú đặt cọc:** Textarea 3 dòng (`rounded-lg`, placeholder `"VD: Khách chuyển khoản Vietcombank đặt cọc lô hàng sầu riêng tuần 2..."`).

##### Trường hợp B: Chọn `[Thanh toán]`
* Hiển thị **Bảng phân bổ công nợ & đối trừ cọc** (`min-w-[1060px]`, tiêu đề `whitespace-nowrap`, `40px/row`):

| Cột | Độ rộng gợi ý | Căn lề | Hành vi & Hiển thị |
| :--- | :--- | :--- | :--- |
| 1. **STT** | `48px` | Giữa | `1, 2, 3...`, `#64748B` |
| 2. **Mã đơn hàng / Phiếu liên quan** | `200px` | Trái | Hiển thị mã (`BH 07122026AK` hoặc `DC 05/12/2026`) kèm pill nhỏ phân loại **`Bán hàng`** (`#EFF6FF`) hoặc **`Đặt cọc`** (`#F5F3FF`) |
| 3. **Ngày bán / Ngày cọc** | `120px` | Trái | `DD/MM/YYYY`, `tabular-nums`, `#64748B` |
| 4. **Tổng tiền bán** | `152px` | Phải | `tabular-nums`; nếu là Phiếu đặt cọc hiển thị số âm `-30.000.000 ₫` (màu `#6D28D9`) |
| 5. **Số tiền thanh toán** | `160px` | Phải | Input tiền format dấu chấm hàng nghìn, cho phép kế toán sửa số tiền thanh toán từng phần linh hoạt |
| 6. **Chọn** | `64px` | Giữa | `Checkbox` (`✓` / `✗`); tick chọn tự điền đủ số tiền còn lại, bỏ tick đặt về `0` |
| 7. **Note** | `180px` | Trái | Input kèm datalist gợi ý nhanh: `"trả khách"`, `"bồi thường"`, `"thanh toán một phần"` |
| 8. **Chênh lệch** | `120px` | Giữa | Tự động tính (`Tổng tiền - Số tiền thanh toán`), hiển thị `-` nếu bằng `0`, số thuần nếu có chênh lệch |

#### Phần 4 — Footer Tổng Kết & Banner Thông Báo Nghiệp Vụ Đặc Biệt
* **Banner Thông Báo Tự Động** (hiển thị ngay phía trên thanh Footer khi phát sinh điều kiện):
  * **Tự động tách phiếu cọc dư:** Khi `Tổng tiền cọc đối trừ > Tổng tiền hàng chọn thanh toán`, hiển thị banner thông báo (`bg-[#F5F3FF] border-[#DDD6FE] text-[#6D28D9]`): *"Tiền cọc đối trừ vượt tổng tiền hàng — Hệ thống sẽ tự động tạo thêm **Phiếu đặt cọc mới (`DC ...`)** cho phần dư `X.XXX.XXX ₫`."*
  * **Cảnh báo cân bằng chênh lệch:** Khi có dòng chọn thanh toán phát sinh `Chênh lệch ≠ 0` hoặc có ghi chú `"trả khách"` / `"bồi thường"`, hiển thị banner nhắc nhở (`bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]`): *"Có khoản chênh lệch trả khách / bồi thường cần xác nhận trước khi chuyển trạng thái sang Done."*
* **Thanh Tổng Kết Cố Định (`padding: 16px 24px`, nền `#F8FAFC`, viền trên `#E2E8F0`):**
  * **Bên trái — 3 Card tổng kết căn giữa nội dung** (với loại `Thanh toán`):
    1. `TỔNG TIỀN HÀNG CHỌN THANH TOÁN`: `48.500.000 ₫`
    2. `TỔNG TIỀN CỌC ĐỐI TRỪ`: `-30.000.000 ₫` (mang dấu âm rõ ràng)
    3. `TỔNG TIỀN THỰC THU / CHI`: `18.500.000 ₫` (card nổi bật `#EFF6FF/60`, viền `#BFDBFE`, chữ `#2563EB` Bold)
    *(Với loại `Đặt cọc`, hiển thị 1 Card duy nhất: `TỔNG TIỀN ĐẶT CỌC`)*
  * **Bên phải — Cụm nút hành động:** `[Hủy]` và `[Lưu phiếu]` / `[Cập nhật]` (hoặc chỉ `[Đóng]` khi ở chế độ `view`).
