# Use Cases — Giftly

> Trạng thái: **bản nháp v0.2**. Mã `FR-xx` tham chiếu `SRS.md`.

## Sơ đồ tổng quát

```mermaid
flowchart LR
  Guest([Khách vãng lai])
  Customer([Khách hàng])
  Admin([Quản trị viên])

  Guest --> UC1[UC-01 Xem & tìm kiếm sản phẩm]
  Guest --> UC3[UC-03 Đăng ký / đăng nhập]
  Customer --> UC2[UC-02 Quản lý giỏ hàng]
  Customer --> UC4[UC-04 Đặt hàng]
  Customer --> UC5[UC-05 Tạo hộp quà tùy chỉnh]
  Customer --> UC6[UC-06 Theo dõi đơn hàng]
  Customer --> UC10[UC-10 Chọn biến thể & set quà]
  Customer --> UC11[UC-11 Đánh giá sản phẩm]
  Customer --> UC12[UC-12 Quản lý hồ sơ và đổi mật khẩu]
  Admin --> UC7[UC-07 Quản lý sản phẩm]
  Admin --> UC8[UC-08 Quản lý đơn hàng]
  Admin --> UC9[UC-09 Xem thống kê]
  UC4 -.include.-> UC2
```

## UC-01 — Xem & tìm kiếm sản phẩm (FR-02, FR-03)
- **Tác nhân**: khách vãng lai, khách hàng
- **Luồng chính**: mở “Cửa hàng” → hệ thống hiển thị sản phẩm đang bán (giá “Từ …” nếu nhiều biến thể, điểm đánh giá) → người dùng gõ từ khoá (đợi 300ms) và/hoặc chọn danh mục, loại sản phẩm → danh sách cập nhật. Tab “Liên hệ” trên desktop đưa nhanh về thông tin liên hệ ở trang chủ; trên mobile, nút Zalo nổi mở kênh liên hệ của cửa hàng.
- **Ngoại lệ**: không có kết quả → hiện trạng thái rỗng; lỗi mạng → hiện thông báo và nút “Thử lại”.

## UC-02 — Quản lý giỏ hàng (FR-04)
- **Tác nhân**: khách hàng đã đăng nhập
- **Tiền điều kiện**: đã đăng nhập. Khách vãng lai bấm “+” → chuyển tới `/signin` kèm lý do; sau khi đăng nhập quay lại đúng trang.
- **Luồng chính**: bấm “+” trên thẻ sản phẩm một biến thể (hoặc “Thêm vào giỏ” ở trang chi tiết) → server thêm vào giỏ của người dùng → vào `/cart` để tăng/giảm/xoá. Mỗi dòng hiện biến thể, lựa chọn đã chọn, chính sách (không đổi trả, đặt cọc).
- **Quy tắc**: số lượng ∈ [1, tồn kho của biến thể]; cùng biến thể + cùng lựa chọn thì cộng dồn; giảm về 0 thì xoá dòng; sản phẩm hết hàng không thêm được; giỏ lưu trên server theo tài khoản (đăng xuất/đổi tài khoản không lộ giỏ của người trước); hộp tùy chỉnh luôn số lượng 1.

## UC-03 — Đăng ký / đăng nhập / đăng xuất (FR-01)
- **Luồng chính**: `/register` (họ tên, email, mật khẩu ≥ 8 ký tự, SĐT tuỳ chọn) hoặc `/signin` → server trả access token + thông tin người dùng (refresh token nằm trong cookie HttpOnly) → lưu phiên **trong bộ nhớ** → về trang đã yêu cầu (hoặc `/`; quản trị viên về `/admin`). “Đăng xuất” ở menu tài khoản (storefront) hoặc thanh trên (admin).
- **Ngoại lệ**: sai số điện thoại/mật khẩu; tài khoản tạm khoá / không còn hoạt động; số điện thoại đã đăng ký; access token hết hạn (401) → tự refresh rồi chạy lại yêu cầu; refresh thất bại → đăng xuất. Tải lại trang vẫn giữ đăng nhập nhờ cookie refresh token.
- **Bảo vệ route**: `/cart`, `/checkout`, `/orders` cần đăng nhập; `/admin/*` cần `ROLE_ADMIN` (khách thường thấy trang 403).

## UC-12 — Quản lý hồ sơ và đổi mật khẩu (FR-01a)
- **Tác nhân**: khách hàng đã đăng nhập.
- **Tiền điều kiện**: đã đăng nhập; mở `/profile` từ menu tài khoản.
- **Luồng cập nhật hồ sơ**: hệ thống tải thông tin từ `GET /users/me`; khách sửa tên, email và/hoặc số điện thoại rồi lưu. Chỉ field thay đổi được gửi tới `PUT /users/me`; thành công cập nhật ngay thông tin trong phiên đăng nhập. Email sai định dạng, email đã được dùng, lỗi mạng hoặc lỗi BE được hiển thị để khách xử lý.
- **Luồng đổi mật khẩu**: khách nhập mật khẩu hiện tại, mật khẩu mới dài 8–72 ký tự và nhập lại → yêu cầu mã xác nhận → BE gửi mã tới email đăng ký nhưng chưa đổi mật khẩu → khách nhập mã 6 số trong 10 phút → xác nhận thành công thì mật khẩu mới được lưu.
- **Ngoại lệ**: mật khẩu hiện tại sai, mật khẩu mới trùng mật khẩu hiện tại, mã sai/hết hạn hoặc cooldown gửi lại → hiển thị lỗi BE; mã sai quá 5 lần làm hủy challenge, khách cần yêu cầu mã mới.
- **Quy tắc**: không đổi mật khẩu qua cập nhật hồ sơ; chặn gửi lặp trong khi request đang xử lý. Email mới cập nhật ngay, không cần xác minh. Challenge đang chờ có thể mất khi BE khởi động lại; triển khai nhiều instance cần lưu challenge dùng chung.

## UC-04 — Đặt hàng (FR-05, FR-06, FR-07)
- **Tiền điều kiện**: đã đăng nhập; giỏ hàng có ít nhất một dòng.
- **Luồng chính**
  1. Người dùng chọn **địa chỉ giao hàng** (mặc định được chọn sẵn) hoặc thêm địa chỉ mới (form kiểm tra hợp lệ), và chọn phương thức thanh toán.
  2. Bấm “Xem lại đơn hàng” → hộp thoại **Xác nhận đơn hàng** hiện người nhận, địa chỉ, thanh toán, số món, phí ship, tổng tiền; nếu có đặt cọc: số tiền **đặt cọc ngay** và **phần còn lại**.
  3. “Xác nhận đặt hàng” → `POST /orders { addressId, paymentMethod }` (server dùng giỏ hàng của người dùng).
  4. Server trả đơn (`orderNumber`) → FE tải lại giỏ (đã rỗng) → màn hình thành công.
- **Luồng thay thế**
  - 1a. Chưa có địa chỉ → hiện form thêm địa chỉ; chưa lưu thì không xem lại đơn được.
  - 2a. “Quay lại chỉnh sửa” → đóng hộp thoại, giữ lựa chọn.
  - 1b. Giỏ có hàng yêu cầu đặt cọc → COD bị khoá, tự chọn chuyển khoản.
  - 3a. Server từ chối (hết hàng…) → hiện lỗi trong hộp thoại, giữ giỏ hàng.
- **Quy tắc**: không gửi lặp khi đang xử lý; hộp thoại không đóng được khi đang gửi.

## UC-05 — Tạo hộp quà tùy chỉnh (FR-10 → FR-14)
- **Tác nhân**: khách hàng đã đăng nhập
- **Luồng chính**: `/builder` — 4 bước: **Chọn hộp** → **Chọn món** (+/− số lượng, hiển thị phần trăm ước tính độ đầy do BE trả) → **Trang trí** (phụ kiện đóng gói, thiệp — tuỳ chọn — lời chúc và viết tay/in) → **Hoàn tất** (xem lại, tổng giá, chính sách, chọn/thêm địa chỉ). Độ đầy chỉ là ước tính tổng thể tích, không mô phỏng cách xếp; FE không tự tính khi backend báo thiếu dữ liệu. Nếu vượt 100%, khách thấy nút liên hệ cửa hàng qua Zalo để được tư vấn. Catalog có tìm kiếm theo tên/SKU và lọc danh mục; ưu tiên các món vừa hộp đã chọn, còn món vượt giới hạn kích thước/tải trọng vẫn hiển thị ở cuối danh sách kèm lý do không thể thêm. Hộp, món, phụ kiện và thiệp phân trang, ảnh theo SKU được hiển thị khi có. Từ trang chi tiết sản phẩm đủ điều kiện, khách thêm món/hộp vào bản nháp và vẫn ở lại trang; tóm tắt hộp custom có ảnh nhưng không chứa nút mở builder. Liên kết “Hộp đang gom” trên header chỉ hiện khi đăng nhập và mở màn kiểm tra bản nháp (hộp, món, số lượng, giá) trước; khách chủ động bấm tiếp tục rồi mới chọn hộp hoặc tiếp tục thiết kế. Tại màn này, khách xóa được món `REGULAR`, phụ kiện và thiệp; nút “Đổi hộp” đưa khách về bước chọn hộp, các món đang gom vẫn được giữ. Hộp chứa không bị xóa riêng. Bấm “Đặt mua hộp quà” → `POST /gift-boxes` rồi `POST /gift-boxes/{id}/purchase { addressId, quantity: 1 }`; khi thành công, xóa nháp local và mã cấu hình đã lưu rồi sang `/orders`; giỏ không thay đổi.
- **Luồng thay thế**:
  - Chưa đăng nhập truy cập `/builder` → chuyển `/signin`, ghi nhớ trang đích; chỉ vào builder sau khi đăng nhập.
  - Món hết tồn, không vừa kích thước hộp, vượt tải trọng hoặc vượt giới hạn 30 món → nút “+” bị khoá và hiển thị lý do; tổng thể tích vượt 100% vẫn được hiển thị theo ước tính backend kèm liên hệ Zalo.
  - Đổi sang hộp nhỏ hơn mà quá đầy → báo ở bước Hoàn tất.
  - Thiếu hộp/món hoặc chưa có địa chỉ → không thể đặt mua.
  - Server từ chối (hết hàng, cấu hình không hợp lệ…) → lỗi hiện ở bước Hoàn tất, giữ bản nháp và config đã lưu để thử lại.
  - Xóa món không thành công (ví dụ cấu hình không còn hợp lệ hoặc lỗi mạng) → thông báo lỗi, giữ món trong bản nháp.
- **Quy tắc nghiệp vụ**:
  - FE hiển thị `capacityEstimate` do BE trả; không tự tính phần trăm thay thế khi estimate thiếu. BE tính giá và tồn kho.
  - Hộp chứa là biến thể `READY_MADE_GIFT_BOX`; món gồm `REGULAR` có `is_custom_box_eligible`, phụ kiện, thiệp; **không** có set quà. Chỉ biến thể đang bán và còn hàng.
  - Chỉ cần ít nhất **1 món không phải phụ kiện/thiệp**; BE kiểm tra quyền sở hữu, trạng thái, eligibility, tồn kho, trọng lượng và kích thước hộp.
  - Chính sách tổng hợp: có món không đổi trả → cả hộp không đổi trả; đặt cọc theo tỷ lệ cao nhất.
  - Mua hộp custom độc lập; không đọc, thêm hoặc xóa cart item.

## UC-07 — Quản lý sản phẩm (FR-20)
- **Tác nhân**: quản trị viên
- **Luồng chính**: vào “Sản phẩm” → danh sách **sản phẩm cha** (hàng xen kẽ màu, giá in đậm; bấm hàng để mở bảng biến thể đầy đủ SKU/thuộc tính/giá/tồn/kích thước/khối lượng/chính sách/trạng thái) → Thêm / Sửa (hộp thoại 4 thẻ) / Xoá (hộp thoại xác nhận) → bảng tự tải lại, hiện thông báo kết quả. Thẻ có lỗi hiện chấm đỏ; bấm Lưu khi còn lỗi sẽ chuyển tới thẻ đầu tiên có lỗi.
  - **Thông tin**: tên, mô tả, danh mục, loại, loại thành phần custom (với phụ kiện đóng gói), trạng thái, cờ cho phép vào hộp tùy chỉnh (chỉ với sản phẩm lẻ).
  - **Ảnh**: thêm bằng **URL** hoặc **tải từ thiết bị**, chọn ảnh đại diện, gắn ảnh chung hoặc ảnh riêng của một biến thể đã lưu.
  - **Tuỳ chọn**: các trục như Màu (kèm mã màu), Kích cỡ và giá trị của chúng; xoá giá trị/tuỳ chọn sẽ bỏ lựa chọn tương ứng ở các biến thể.
  - **Biến thể**: SKU, giá, tồn kho, trạng thái, giá trị tuỳ chọn, kích thước, khối lượng, chính sách (dễ hỏng, đổi trả, đặt cọc %, hạn dùng); với **hộp quà**: lòng hộp và tải trọng; với **set quà**: thành phần cố định (vai trò, sản phẩm, số lượng, bắt buộc) và nhóm tuỳ chọn (thiệp / phụ kiện / khác, chọn một hoặc nhiều, tối thiểu/tối đa, bắt buộc, từng lựa chọn miễn phí / theo giá bán / giá cố định). Danh sách chọn sản phẩm chỉ hiện đúng loại theo vai trò hoặc loại nhóm và loại trừ set quà.
- **Quy tắc**: mỗi sản phẩm có ≥ 1 biến thể; SKU không rỗng và không trùng; giá ≥ 1.000₫ (số nguyên); tồn kho ≥ 0 (số nguyên); kích thước nhập đủ dài/rộng/cao; hàng dễ hỏng phải không đổi trả và đặt cọc ≥ 50%; mỗi biến thể chọn đúng một giá trị cho mỗi tuỳ chọn và không trùng tổ hợp; sản phẩm “Ngừng bán” không hiện ở cửa hàng. Không xoá được biến thể/sản phẩm đã có trong đơn hoặc là thành phần của set khác (409) — chuyển sang “Ngừng bán”.

## UC-08 — Quản lý đơn hàng (FR-22, FR-23)
- **Luồng chính**: vào “Đơn hàng” → xem danh sách → mở modal cập nhật trạng thái hoặc mở chi tiết đơn. Modal chỉ hiển thị các trạng thái kế tiếp hợp lệ. Trong chi tiết, admin xem ảnh đại diện của sản phẩm và có thể mở trang sản phẩm; nút “Quay lại đơn hàng” đưa về đúng danh sách và mở lại đơn vừa xem.
- **Quy tắc**: xem `SRS.md` mục 2.4 về chuyển trạng thái. Không cho chọn trạng thái hiện tại hoặc lùi trạng thái. Chi tiết đơn hiện thành phần, chính sách snapshot và từng khoản thanh toán. Xác nhận đơn ghi nhận khoản cọc/trả trước; giao hàng ghi nhận phần còn lại; huỷ/hoàn trả hoàn tiền và hoàn kho. Không cho yêu cầu trả hàng nếu mọi dòng không đổi trả.

## UC-06 — Theo dõi đơn hàng (FR-08)
- Trang `/orders` (cần đăng nhập) liệt kê đơn của mình theo cursor; tìm kiếm theo nội dung đơn, lọc ngày/tổng tiền, tải thêm trang tiếp theo và thu gọn/mở chi tiết từng đơn. Khi thu gọn, mã đơn, trạng thái và tổng tiền vẫn hiển thị. Chi tiết gồm các dòng hàng từ snapshot (biến thể; set/hộp kèm thành phần, phụ kiện miễn phí, lời chúc), chính sách (không đổi trả, hàng dễ hỏng, đặt cọc), phí ship và từng khoản thanh toán (cọc / phần còn lại).

## UC-10 — Chọn biến thể & set quà (FR-02, FR-04, FR-09c)
- **Luồng chính**: `/products/:id` → chọn từng tuỳ chọn (màu, cỡ…; giá trị không còn hàng bị khoá) → đầy đủ thông tin SKU (giá, tồn kho, trạng thái, thuộc tính, kích thước, khối lượng, chính sách và thông tin hộp nếu có) cập nhật theo biến thể; nếu chỉ có một SKU thì thông tin hiển thị mặc định → với set quà: xem thành phần cố định và chọn nhóm tuỳ chọn (thiệp, giấy gói) → thiệp có ô lời chúc + viết tay/in → “Thêm vào giỏ”.
- **Quy tắc**: nhóm bắt buộc phải chọn; phụ phí theo `pricing_mode` (miễn phí / giá sản phẩm / giá cố định); tổng = giá set + phụ phí; chưa đăng nhập → chuyển `/signin`.

## UC-11 — Đánh giá sản phẩm (FR-09b)
- **Tiền điều kiện**: đơn `DELIVERED`/`COMPLETED` của chính mình.
- **Luồng chính**: `/orders` → “Đánh giá” ở dòng sản phẩm (hoặc từng món trong set/hộp) → chọn 1–5 sao, tiêu đề, nhận xét, tối đa 3 ảnh → gửi → dòng chuyển thành “Đã đánh giá”; trang chi tiết lọc theo sao, phân trang và hiển thị ảnh đánh giá cùng điểm trung bình.
- **Ngoại lệ**: đã đánh giá nguồn này (409); đơn chưa giao (không có nút); lỗi server hiện trong hộp thoại.

## UC-09 — Dashboard, Analytics và quản lý thực thể khác (FR-21, FR-24, FR-25, FR-27)
- **Dashboard** (`/admin/dashboard`, mặc định khi vào admin): KPI, doanh thu theo ngày, đơn theo trạng thái, cảnh báo (đơn chờ, hộp chờ duyệt, tồn kho thấp).
- **Analytics** (`/admin/analytics`): chọn ngày bắt đầu/kết thúc; xem doanh thu, giá trị đơn trung bình, số đơn thanh toán và doanh thu theo ngày từ API BE.
- **Danh mục / Khách hàng / Đánh giá / Yêu cầu hộp quà**: danh sách yêu cầu hộp quà có lọc trạng thái và phân trang; admin tạo thay khách, sửa/xóa cấu hình, duyệt, yêu cầu chỉnh sửa hoặc từ chối kèm lý do. Danh mục lưu một ảnh Cloudinary; review giữ phân trang BE và hiển thị ảnh khách đính kèm.
