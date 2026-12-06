# Kết nối Backend thật (Spring Boot)

Nguồn: `API_DOCUMENTATION.md` do BE cung cấp. FE vẫn giữ hợp đồng nội bộ ở `api-specification.md`;
phần dịch sang BE nằm hoàn toàn trong `src/api/be/` ("gateway"), feature code và component không đổi.

## Cách chạy
- Chỉ cần `VITE_API_BASE_URL=http://localhost:8080/api`; `main.tsx` luôn gắn `gatewayAdapter` vào `apiClient`. Không còn mock backend hay cờ `VITE_USE_MOCK`.

## Gateway làm gì
- Bóc envelope `{success,message,data,timestamp}`; lỗi 401/403 và lỗi thường đều đọc `message`.
- Đổi endpoint/phương thức (vd. `PATCH /cart/items/:id` → `PUT`, `/orders/mine` → `GET /orders`, quản trị → `/admin/...`).
- Đơn khách hàng giữ nguyên phân trang cursor `orders/nextCursor/hasMore/totalSize`, chuyển tiếp query tìm kiếm/ngày/tổng tiền; chỉ tải trang hiện tại và bổ sung thanh toán cho các đơn trong trang.
- Snapshot thành phần đơn từ BE (`productName`, `sku`) được map sang `productNameSnapshot`, `skuSnapshot` của FE.
- Gom phân trang con trỏ (`cursor`) và offset (`page/size`) thành mảng đầy đủ khi luồng cần toàn bộ catalog; giao diện đánh giá giữ nguyên trang để khách/admin điều hướng theo trang.
- Map DTO → kiểu domain của FE (`mapProduct`, `mapCart`, `mapOrder`, `mapReview`, `mapGiftBox`, ...).
- Login/register gửi `{phone,password}` hoặc `{fullName,phone,password,email?}`; response có access token nên gateway gọi thêm `GET /users/me` để dựng phiên. Email trong profile có thể vắng mặt; vai trò lấy từ `roles` nếu BE có, nếu không thì thăm dò `GET /admin/dashboard/stats` (200 = ADMIN).
- Trang hồ sơ khách hàng dùng `GET/PUT /users/me`; gateway map `UserResponse` sang `User` và chuyển nguyên các field hồ sơ đã thay đổi. Đổi mật khẩu gọi lần lượt `POST /users/me/password-change/verification-code {currentPassword,newPassword}` và `POST /users/me/password-change/confirm {code}`; mã xác nhận và challenge do BE quản lý. Lỗi cooldown, SMTP và validation được hiển thị từ thông điệp API.
- Đặt hàng: `POST /orders {addressId}` rồi `POST /payments` (COD / ZALOPAY).
- Analytics: `GET /admin/analytics` chuyển `from`/`to` sang cả `/admin/analytics/overview` và `/admin/analytics/revenue/daily`; giao diện hiển thị đúng số liệu thanh toán BE trả.
- Yêu cầu hộp quà admin: list/chi tiết/tạo/sửa/review/xóa gọi các route `/admin/gift-box-requests`; list giữ `PageResponse` và lọc theo `status`.
- Category: ảnh đơn được gửi/nhận dưới dạng `{publicId, secureUrl}`; PUT chỉ gửi `removeImage: true` khi cần xóa.
- Hộp custom: `POST /gift-boxes` tạo cấu hình; `GET /gift-boxes/{id}` khôi phục; `PUT /gift-boxes/{id}` thay toàn bộ hộp/món/component, giữ ID; `DELETE /gift-boxes/{giftBoxId}/items/{itemId}` xóa món thường theo ID dòng `items[].id` (không phải `variantId`); `DELETE /gift-boxes/{giftBoxId}/components/{componentType}` xóa phụ kiện/thiệp theo loại; `POST /gift-boxes/{id}/purchase {addressId, quantity: 1}` tạo đơn trực tiếp, độc lập với cart. Các response có `capacityEstimate` do BE tính; FE hiển thị là ước tính, không tự tính khi dữ liệu thiếu, và gợi ý liên hệ Zalo nếu `fillPercentage > 100`.
- Catalog Gift Builder: chuyển `customOnly` thành `type=CUSTOM`, truyền `customComponentType` tới `GET /products`; admin chọn loại thành phần custom cho phụ kiện đóng gói.
- Chi tiết sản phẩm: tìm trong danh sách rồi bổ sung `/bundles/variants/{id}/policy|components|option-groups|gift-box-detail`.
- Đánh giá sản phẩm: chuyển `page`, `size`, `sort`, `rating` tới `GET /reviews/product/{id}`; admin reviews gọi `GET /admin/reviews` theo `page/size/sort`. Hai giao diện giữ phân trang từ `PageResponse` và hiển thị `imageUrls`; review mới gửi JSON kèm tối đa 3 cặp `publicId`/`secureUrl`.
- `PATCH /users/me` dành riêng cho `ADMIN`, cần `secretCode` và chỉ hỗ trợ `fullName`/`phone` (tối đa lần lượt 255/50 ký tự); email không được cập nhật. Nếu `password` có giá trị khác rỗng, BE trả `400`; thiếu đăng nhập trả `401`, thiếu role ADMIN trả `403`. FE storefront không gọi endpoint quản trị này và không gửi mật khẩu qua API sửa hồ sơ.

## Tính năng đang suy ra / tạm thời (cần BE bổ sung — xem danh sách bên dưới)
| Tính năng FE | Hiện tại |
|---|---|
| Phiên sau khi tải lại trang | gọi `POST /auth/refresh` (**chưa có trong tài liệu BE**); lỗi = coi là chưa đăng nhập |
| Vai trò người dùng | thăm dò endpoint admin |
| Chi tiết sản phẩm | quét toàn bộ danh sách (cache 30 giây) |
| Sản phẩm nổi bật | xếp theo số đánh giá / điểm trung bình |
| Dashboard | KPI từ `GET /admin/dashboard/stats`, các bảng phụ suy ra từ danh sách đơn |
| Số đơn/chi tiêu của khách | tính từ danh sách đơn admin |
| Tên người đánh giá | phần trước `@` của email |

## Chưa hỗ trợ (gateway trả lỗi 501 tiếng Việt, không lặng lẽ bỏ dữ liệu)
- Đánh giá thành phần set/hộp khi BE chưa trả `orderItemComponentId` và chưa hỗ trợ nguồn review này.

## Luồng hộp custom (BE v1.16–v1.17)
- Hộp, phụ kiện và thiệp được lọc theo `customComponentType`; món quà lẻ dùng `type=CUSTOM` (`isCustomBoxEligible=true`).
- Gift Builder phân trang phía FE danh sách hộp, món, phụ kiện và thiệp sau khi tải catalog lọc từ BE.
- FE phân loại sản phẩm thường vào `items`, còn phụ kiện/thiệp vào `components`; component thiệp gửi kèm lời chúc nếu có.
- Bản nháp khách lưu ở local storage; bản nháp tài khoản được cache theo user ID và autosave bằng `POST` lần đầu, sau đó `PUT`. Khi tải lại, FE gọi `GET /gift-boxes/{id}` rồi bổ sung thông tin biến thể từ catalog để khôi phục giao diện.
- Ở màn “Hộp đang gom”, khách có thể xóa món `REGULAR`, phụ kiện và thiệp. FE tuần tự hóa thao tác với autosave, tra `items[].id` khi xóa món thường, xóa component theo `componentType`, rồi tải lại cấu hình; hộp chứa được đổi ở bước chọn hộp, không xóa riêng.
- Review yêu cầu địa chỉ giao hàng, sau đó lưu cấu hình rồi mua trực tiếp qua `/gift-boxes/{id}/purchase`; cart không bị sửa. Nếu mua thất bại sau khi lưu config, FE giữ ID cấu hình để retry mà không tạo thêm cấu hình mới.
- Độ đầy hiển thị theo `capacityEstimate` của BE (tổng thể tích món `REGULAR` / thể tích lòng hộp, không tính phụ kiện và thiệp); nếu `complete=false`, FE báo thiếu dữ liệu thay vì tự tính. FE đánh dấu rõ đây là ước tính, không mô phỏng cách xếp món; khi vượt 100% sẽ cung cấp liên kết Zalo để được tư vấn.
- **Cần cập nhật BE**: cho phép purchase khi cấu hình có từ 1 món `REGULAR` trở lên (không tính phụ kiện/thiệp), thay vì mức tối thiểu 3 món theo contract BE hiện tại. Nếu BE chưa triển khai thay đổi này, các đơn có 1–2 món vẫn sẽ bị BE từ chối; BE tiếp tục xác minh tồn kho, eligibility, kích thước và khối lượng trước khi tạo order snapshot.

## Lưu sản phẩm (admin) — nhiều bước (BE v1.1–v1.7)
BE không có API "lưu tất cả", nên `src/api/be/productSync.ts` gọi lần lượt; lỗi được gắn nhãn bước (`Lỗi ở bước "tạo tuỳ chọn …"`), các bước trước đã được lưu.
- **Tạo**: `POST /admin/products` (biến thể + ảnh, `commonImages`) → `POST /admin/products/{id}/options` cho từng tuỳ chọn → `GET /products/{id}/options` để lấy id giá trị thật (ghép theo tên tuỳ chọn + tên giá trị) → `PUT /admin/variants/{id} {optionValueIds}` → bundle (`POST /admin/bundle/components|option-groups`).
- **Sửa**: xoá biến thể bị bỏ (`DELETE /admin/products/{id}/variants/{vid}`) → `PUT /admin/products/{id}` (biến thể có `id` thì cập nhật, không có thì tạo mới) → tuỳ chọn: chỉ `PUT/POST/DELETE` nhóm nào đổi (so tên, thứ tự, giá trị, màu, `priceAdjustment`) → gắn lại `optionValueIds` → bundle.
- **Bundle**: form giữ `id` từng thành phần/nhóm đã lưu. Thành phần đổi vai trò/số lượng → `PUT /admin/bundle/components/{id} {role, quantity}`; đổi sản phẩm thành phần hoặc `isRequired` (PUT không nhận) → xoá rồi tạo lại; nhóm đổi → `PUT /admin/bundle/option-groups/{id}` (kèm danh sách lựa chọn); mục mới → `POST`; mục bị bỏ → `DELETE`. Id được giữ nguyên với mục chỉ sửa.
- **Giá**: `variants[].price` của BE là giá gốc; `finalPrice` = giá gốc + `priceAdjustment` của các giá trị tuỳ chọn. FE hiển thị `finalPrice` (`ProductVariant.price`) và giữ giá gốc ở `ProductVariant.basePrice` để form admin sửa đúng giá gốc.

## Ảnh (Cloudinary)
FE tải ảnh thẳng lên Cloudinary (unsigned preset: `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_UPLOAD_PRESET`), không cho dán link. Khi tạo sản phẩm, ảnh nằm trong `variants[].images` với `{imageUrl, secureUrl, publicId, isPrimary, displayOrder}`. Ảnh chung của sản phẩm gửi qua `commonImages` (BE v1.2; giả định cùng dạng với ảnh biến thể).
Ảnh review dùng cùng unsigned preset, lưu trong thư mục `giftly/reviews`; FE gửi tối đa 3 cặp `{publicId, secureUrl}` trong JSON và hiển thị các URL `imageUrls` BE trả về.

## Cập nhật theo API_DOCUMENTATION mới nhất
- Danh mục địa chỉ công khai: `GET /locations/provinces`, `GET /locations/provinces/{provinceCode}/communes`; FE tạo/sửa địa chỉ gửi `provinceCode` + `communeCode`, chỉ ô số nhà/tên đường là nhập tay.
- CRUD địa chỉ: `POST/GET/PUT/DELETE /addresses`, `PUT /addresses/{id}/set-default`. Gateway bám các route này và map đầy đủ mã/tên tỉnh, xã.
- Analytics admin: gateway gom overview, doanh thu ngày, so sánh, doanh thu danh mục/thanh toán, product performance, customer summary/RFM. Trang admin hiển thị các cụm số liệu mới.
- Product view: FE tạo visitor UUID ổn định trong `localStorage`, ghi `POST /products/{id}/views` và truyền cùng `visitorId` khi đặt hàng/hộp custom để đối soát chuyển đổi.
- Admin variant nhận `costPrice` và policy `isBulky`; FE thêm ô giá vốn và cờ cồng kềnh trong form biến thể.
- `POST /auth/refresh` đã có (đọc cookie, trả `{accessToken,email,fullName}`); gateway dựng lại phiên bằng `GET /users/me`.
- Danh sách admin trả `{content,totalPages,number}` (không có `last`) → duyệt theo `totalPages`.
- Admin gift-box requests trả `PageResponse` và hỗ trợ CRUD; FE gọi `PATCH /admin/gift-box-requests/{id}/review` với `{status,note}`. Analytics dùng `from`/`to` inclusive trên overview và doanh thu ngày.
- Category response có một ảnh `image: {publicId, secureUrl} | null`; khi update, bỏ `image` để giữ hoặc gửi `removeImage: true` để xóa.
- `CreateVariantRequest`/cập nhật biến thể nhận các trường SKU, giá, tồn kho, kích thước, khối lượng, trạng thái, tuỳ chọn, chi tiết hộp, chính sách và ảnh. FE gửi kích thước/khối lượng theo tên trường phẳng (`length`, `dimensionUnit`, `weight`, `weightUnit`); `optionValueIds` được gắn ở bước `PUT /admin/variants/{id}` sau khi tạo giá trị tuỳ chọn.
- Đơn vị `dimensionUnit`/`weightUnit` gửi chữ thường; FE đọc không phân biệt hoa thường. Đơn vị kích thước gồm `mm`, `cm`, `m`, `inch`; khối lượng gồm `g`, `kg`.
- Lỗi validate có `fieldErrors` → FE hiển thị `trường: lý do` (`ApiError.fieldErrors`).
- `POST /payments` chỉ chấp nhận `COD` và `ZALOPAY`; đơn cần đặt cọc tự dùng ZaloPay thay vì chuyển khoản mô phỏng.

## API cần BE thêm / làm rõ
1. Xác nhận với BE: `POST /admin/products` trả entity có `variants[].id` + `sku` (FE ghép biến thể mới theo SKU); `GET /products/{id}` có trả sản phẩm `OUT_OF_STOCK`/`DISCONTINUED` cho admin sửa hay không.
3. Xác nhận `GET /products/{id}` trả `length`, `width`, `height`, `dimensionUnit`, `weight`, `weightUnit` của từng biến thể. Gateway đã map các trường này khi có; nếu response không trả chúng, form sửa không thể giữ lại dữ liệu đã lưu và PUT có thể ghi đè thành `null`.
4. `GET /admin/products` cùng hình dạng với `GET /products`.
5. Giỏ hàng: `selections` của set quà; `productId`, tồn kho, `sku`, phí ship, đặt cọc. Hộp custom không còn nằm trong cart (BE V22).
6. Hộp quà: `POST` tạo, `GET` khôi phục và `PUT` thay toàn bộ cấu hình đã được ánh xạ; xác nhận thêm payload lời nhắn thiệp và thao tác xóa cấu hình.
7. Đơn hàng: thành phần của set/hộp, snapshot chính sách, `requiredAdvanceAmount`; thanh toán trong `AdminOrderResponse`.
8. Review công khai đã phân trang (`page/size/sort/rating`) và nhận ảnh JSON `{publicId, secureUrl}`; admin reviews cũng giữ phân trang BE (`page/size/sort`); hai response cung cấp `imageUrls`. BE hiện chưa trả `orderItemId`/`orderItemComponentId`, gateway cũng chưa hỗ trợ tạo review thành phần hộp/set (501).
9. Thống kê admin (doanh thu theo danh mục/loại, khách mới, hộp quà), `orderCount/totalSpent` trong `GET /admin/users`.
