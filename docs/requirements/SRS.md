# Đặc tả yêu cầu phần mềm (SRS) — Giftly

> Trạng thái: **bản nháp v0.2** (đã cập nhật theo schema DB 27 bảng: biến thể, set quà, đặt cọc, snapshot, đánh giá) — dựa trên đề cương “Design and Development of a Personalized Gift E-commerce Website”. Cần xác nhận phạm vi với giảng viên hướng dẫn.

## 1. Giới thiệu

### 1.1 Mục đích
Mô tả yêu cầu chức năng và phi chức năng của **Giftly**, website thương mại điện tử kinh doanh quà tặng cá nhân hóa.

### 1.2 Bài toán
- Khó tìm được set quà phù hợp với từng dịp.
- Khách muốn tự chọn thành phần nhưng chưa có công cụ trực quan.
- Khó kiểm soát tổng chi phí khi kết hợp nhiều sản phẩm.
- Cửa hàng cần quản lý sản phẩm, đơn hàng và yêu cầu cá nhân hóa.

### 1.3 Giải pháp
Một website tập trung sản phẩm, có hai cách mua:
- **Ready-made Gifts**: set quà lắp sẵn theo dịp (sinh nhật, tốt nghiệp, kỷ niệm…), có thể chọn thêm thiệp/phụ kiện; ngoài ra có sản phẩm lẻ và hộp quà bán riêng.
- **Custom Gifts (Gift Box Builder)**: khách tự chọn hộp, sản phẩm, phụ kiện, thiệp/lời chúc và xem tổng giá.

### 1.4 Đối tượng sử dụng
| Vai trò | Mô tả |
|---|---|
| Khách vãng lai | Xem sản phẩm, tìm kiếm, thiết kế thử hộp quà; **chưa thêm được vào giỏ** — phải đăng ký / đăng nhập |
| Khách hàng (đã đăng nhập) | Như trên + đặt hàng, xem lịch sử và trạng thái đơn |
| Quản trị viên | Quản lý sản phẩm, danh mục, khách hàng, đơn hàng, xem thống kê |

## 2. Yêu cầu chức năng

Cột **FE** thể hiện trạng thái phía frontend hiện tại (dùng mock API): ✅ đã có · 🚧 một phần · ⏳ chưa làm.

### 2.1 Khách hàng
| ID | Yêu cầu | Ưu tiên | FE |
|---|---|---|---|
| FR-01 | Đăng ký / đăng nhập bằng số điện thoại và mật khẩu (không yêu cầu email); trang xác thực toàn màn hình, không có header storefront và có nút về cửa hàng; đăng xuất; tài khoản tạm khoá / ngừng hoạt động không đăng nhập được; access token ngắn hạn trong bộ nhớ + refresh token cookie HttpOnly | Cao | ✅ |
| FR-01a | Khách hàng đã đăng nhập xem/cập nhật họ tên, email và số điện thoại tại `/profile`; đổi mật khẩu bằng mật khẩu hiện tại, mật khẩu mới và mã xác nhận gửi tới email đăng ký. Mật khẩu mới dài 8–72 ký tự và khác mật khẩu hiện tại | Cao | ✅ |
| FR-02 | Xem danh sách sản phẩm, lọc theo danh mục và loại; trang chi tiết `/products/:id` chọn SKU/biến thể và xem đầy đủ giá, tồn kho, trạng thái, thuộc tính, kích thước, khối lượng, chính sách và đánh giá; review có lọc sao, phân trang và ảnh; SKU duy nhất được chọn mặc định | Cao | ✅ |
| FR-03 | Tìm kiếm sản phẩm theo tên | Cao | ✅ |
| FR-04 | Giỏ hàng **lưu trên server theo tài khoản**: thêm biến thể thường (kèm lựa chọn của set quà), đổi số lượng (không vượt tồn kho), xoá. Hộp custom không thuộc giỏ hàng | Cao | ✅ |
| FR-05 | Thanh toán: chọn / thêm **địa chỉ giao hàng** (kiểm tra họ tên, SĐT VN, địa chỉ) và phương thức thanh toán; đơn có đặt cọc không dùng COD | Cao | ✅ |
| FR-06 | Hộp thoại xác nhận đơn hàng trước khi gửi | Cao | ✅ |
| FR-07 | Đặt hàng, nhận mã đơn | Cao | ✅ |
| FR-08 | Xem lịch sử mua theo trang; tìm kiếm, lọc ngày/tổng tiền, tải thêm, thu gọn chi tiết đơn nhưng luôn thấy trạng thái và tổng tiền | Trung bình | ✅ |
| FR-09 | Thanh toán — chọn COD, chuyển khoản, ví điện tử, thẻ tín dụng/ghi nợ (ngoài COD chỉ mô phỏng); một đơn có nhiều `payment` theo giai đoạn (toàn bộ, đặt cọc, phần còn lại) | Trung bình | ✅ |
| FR-09b | Đánh giá sản phẩm đã mua (đơn đã giao/hoàn thành) theo dòng đơn hoặc từng món trong set/hộp; đính kèm tối đa 3 ảnh; danh sách đánh giá ở trang chi tiết hỗ trợ lọc sao và phân trang | Trung bình | ✅ |
| FR-09c | Hiển thị chính sách trước khi mua: không đổi trả, hàng dễ hỏng, tỷ lệ + số tiền đặt cọc (giỏ, thanh toán, đơn hàng) | Cao | ✅ |

### 2.2 Gift Box Builder (tính năng trọng tâm)
| ID | Yêu cầu | Ưu tiên | FE |
|---|---|---|---|
| FR-10 | Chọn hộp chứa (biến thể của `READY_MADE_GIFT_BOX`, xem kích thước lòng hộp và tải trọng) | Cao | ✅ |
| FR-11 | Người dùng đã đăng nhập chọn món đưa vào hộp (sản phẩm `REGULAR` đủ điều kiện; tìm theo tên/SKU, lọc theo danh mục; ưu tiên hiển thị món có thể thêm, xếp món vượt giới hạn kích thước/tải trọng xuống cuối nhưng vẫn cho xem; kiểm tra tồn kho, số món; hiển thị ước tính độ đầy do BE trả, ghi rõ không mô phỏng cách xếp; khi vượt 100% cung cấp liên hệ Zalo để tư vấn; không tự tính bù khi thiếu dữ liệu) | Cao | ✅ |
| FR-11a | Từ trang chi tiết, người dùng đã đăng nhập có thể gom món/hộp đủ điều kiện vào bản nháp custom mà không rời trang; xem tóm tắt có ảnh. Liên kết “Hộp đang gom” nằm ở header và mở màn xem lại nội dung bản nháp trước khi tiếp tục chọn hộp hoặc thiết kế. Món đã gom được giữ khi chọn hộp; nếu hộp đã chọn thì mở bước chọn món | Trung bình | ✅ |
| FR-12 | Chọn phụ kiện đóng gói (miễn phí) và thiệp (tuỳ chọn); mỗi thiệp có lời chúc và cách thể hiện viết tay/in | Cao | ✅ |
| FR-13 | Xem tổng giá và cấu hình hộp quà trước khi đặt | Cao | ✅ |
| FR-13a | Xóa món `REGULAR`, phụ kiện hoặc thiệp khỏi hộp đang gom; khách có thể đổi hộp chứa bằng cách chọn hộp khác | Trung bình | ✅ |
| FR-14 | Gift Box Builder chỉ dành cho người dùng đã đăng nhập; đặt mua hộp custom độc lập với giỏ hàng: chọn địa chỉ, lưu cấu hình và tạo đơn trực tiếp; khi thành công xóa nháp và mã cấu hình đã lưu trên thiết bị | Cao | ✅ |
| FR-15 | Hướng dẫn chọn hộp theo sức chứa; khi đặt mua, BE kiểm tra món quà, tồn kho, eligibility, trọng lượng và kích thước | Cao | ✅ |
| FR-16 | Trang chủ hiển thị danh mục, sản phẩm hot trong tháng và thông tin liên hệ Zalo/Facebook; tab “Liên hệ” trên desktop cuộn nhanh tới thông tin liên hệ, mobile có nút Zalo nổi | Cao | ✅ |

### 2.3 Quản trị viên
| ID | Yêu cầu | Ưu tiên | FE |
|---|---|---|---|
| FR-20 | CRUD sản phẩm: tên, mô tả, danh mục, loại, loại thành phần custom, trạng thái, cờ cho phép vào hộp tùy chỉnh và **các biến thể** (SKU, giá, tồn kho, trạng thái, kích thước, khối lượng, chính sách đổi trả / đặt cọc / hạn dùng, lòng hộp và tải trọng với hộp quà), **ảnh** (chung hoặc riêng từng biến thể), **tuỳ chọn** (màu, cỡ…) và **thành phần / nhóm tuỳ chọn của set quà**; kiểm tra theo ràng buộc DB (hàng dễ hỏng phải không đổi trả và cọc ≥ 50%) | Cao | ✅ |
| FR-21 | Quản lý danh mục (thêm/sửa/xoá, đếm sản phẩm) | Trung bình | ✅ |
| FR-22 | Xem danh sách đơn hàng và chi tiết đơn (snapshot thành phần, chính sách, các khoản thanh toán) | Cao | ✅ |
| FR-23 | Cập nhật trạng thái đơn theo quy tắc chuyển hợp lệ (xem 2.4) | Cao | ✅ |
| FR-24 | Quản lý khách hàng (tìm kiếm, chi tiêu, khoá/mở khoá) và đánh giá (phân trang theo BE, xem ảnh đính kèm, xoá có xác nhận) | Trung bình | ✅ |
| FR-25 | Dashboard (KPI, doanh thu, cảnh báo cần xử lý) và Analytics (sản phẩm bán chạy, doanh thu theo danh mục, khách VIP, hộp tùy chỉnh) | Trung bình | ✅ |
| FR-26 | Danh sách sản phẩm dạng **cha → biến thể** (bấm hàng cha để xem biến thể đầy đủ thuộc tính), hàng xen kẽ màu, giá in đậm; thêm ảnh bằng **URL hoặc tải từ thiết bị** | Cao | ✅ |
| FR-27 | Trang **Yêu cầu hộp quà**: admin lọc/phân trang yêu cầu, xem cấu hình và khách/đơn liên quan, duyệt, yêu cầu chỉnh sửa hoặc từ chối kèm lý do; có thể tạo, sửa và xóa yêu cầu theo quyền BE | Cao | ✅ API admin gift-box requests |

### 2.4 Quy tắc nghiệp vụ
- **Tồn kho theo biến thể**: không cho thêm vào giỏ / đặt quá số lượng tồn; biến thể hết hàng hoặc ngừng bán không được mua. Backend **phải** kiểm tra lại khi tạo đơn (FE chỉ là lớp hỗ trợ). Phụ kiện miễn phí vẫn trừ kho; set quà trừ kho của set (đã lắp sẵn) và các lựa chọn thêm, không trừ lại thành phần cố định.
- **Giá**: tính bằng VND, số nguyên, do **backend** tính theo ngữ cảnh (phụ kiện trong set/hộp = 0; thiệp theo `pricing_mode`). Sau khi đặt, đơn chỉ đọc **snapshot** (tên, SKU, thuộc tính, giá, chính sách) — không tính lại từ giá hiện tại.
- **Trạng thái đơn**:
  `PENDING_CONFIRMATION → CONFIRMED → PROCESSING → PACKAGING → READY_TO_SHIP → SHIPPING → DELIVERED → COMPLETED`; có thể `CANCELLED` trước khi giao cho vận chuyển, `FAILED` khi giao thất bại, `RETURN_REQUESTED → RETURNED` khi trả hàng. Huỷ / giao thất bại / trả hàng hoàn lại tồn kho. `COMPLETED`, `CANCELLED`, `RETURNED`, `FAILED` là trạng thái cuối.
- **Xác thực & phân quyền**: JWT; vai trò `ROLE_USER` / `ROLE_ADMIN`; tài khoản `SUSPENDED`/`INACTIVE` không đăng nhập được; `/builder`, `/cart`, `/checkout`, `/orders` cần đăng nhập, `/admin` cần `ROLE_ADMIN`.
- **Chính sách tổng hợp** (set quà, hộp tùy chỉnh): có thành phần `NO_RETURN` → cả dòng không đổi trả; tỷ lệ đặt cọc = cao nhất trong các thành phần. Tiền cọc = làm tròn(thành tiền dòng × tỷ lệ). Đơn có cọc tách `ADVANCE_PAYMENT` + `REMAINING_PAYMENT`; không dùng COD.
- **Hộp quà tùy chỉnh**: lưu cấu hình rồi tạo đơn riêng qua `/gift-boxes/{id}/purchase`, không thêm/xóa cart item; cần địa chỉ giao hàng và ít nhất 1 món không phải phụ kiện/thiệp. BE xác minh quyền sở hữu, eligibility, trạng thái, tồn kho, trọng lượng và kích thước. Hộp custom không được checkout cùng giỏ hàng.
- **Đánh giá**: chỉ đơn `DELIVERED`/`COMPLETED` của chính người dùng; mỗi nguồn mua một lần; điểm trung bình theo sản phẩm gộp mọi biến thể.
- **Số điện thoại**: định dạng di động VN `0xxxxxxxxx` hoặc `+84xxxxxxxxx`.

## 3. Yêu cầu phi chức năng

| ID | Nhóm | Yêu cầu |
|---|---|---|
| NFR-01 | Giao diện | Phong cách minimalist; bảng màu `#E5EAE2`, `#3A0F34`, `#EAAA00`, không dùng màu thuần |
| NFR-02 | Responsive | Mobile-first, hoạt động tốt từ 360px |
| NFR-03 | Chế độ tối | Chuyển ban ngày/ban đêm, ghi nhớ lựa chọn |
| NFR-04 | Typography | Playfair Display cho chữ, Lora cho số |
| NFR-05 | Trải nghiệm | Chuyển động mượt, tôn trọng `prefers-reduced-motion` |
| NFR-06 | Truy cập | Nhãn ARIA cho nút biểu tượng, lỗi form gắn với ô nhập |
| NFR-07 | Chất lượng | Mọi logic có test; strict TypeScript |
| NFR-08 | Bảo mật | Mật khẩu băm ở BE, API quản trị yêu cầu vai trò ADMIN (Spring Security) |
| NFR-09 | Khả năng bảo trì | Cấu trúc feature-based, tài liệu `docs/` luôn cập nhật |

## 4. Ràng buộc & ngoài phạm vi

- Công nghệ: React + TypeScript (FE); Java 21, Spring Boot, PostgreSQL (BE).
- **Ngoài phạm vi** (chỉ nghiên cứu nếu còn thời gian): thanh toán trực tuyến thật, gợi ý quà tặng, quản lý tồn kho nâng cao.

## 5. Kết quả mong đợi
Website có các luồng cơ bản (xem sản phẩm, tạo hộp quà, đặt hàng, quản lý đơn); tài liệu phân tích, use case, thiết kế CSDL, hướng dẫn sử dụng; hiểu quy trình phát triển web từ phân tích đến kiểm thử.
