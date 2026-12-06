# Đặc tả API — Giftly (hợp đồng FE ↔ BE)

> Hợp đồng nội bộ giữa feature code và gateway (`src/api/be`); gateway dịch sang API thật của BE (xem `backend-integration.md`). Base URL: `VITE_API_BASE_URL` (mặc định `/api`).
> Lược đồ dữ liệu bám `docs/architecture/database-design.md` (cột `snake_case` ↔ trường `camelCase`).

## 1. Quy ước

- Định dạng JSON. Khoá chính là **UUID** (chuỗi). Tiền là số nguyên VND (cột `NUMERIC(19,2)` được trả về dạng số).
- Thời gian: ISO-8601. Lỗi: `{ "message": "<tiếng Việt thân thiện>" }` kèm mã HTTP; FE chuẩn hóa thành `ApiError`.
- Xác thực: `Authorization: Bearer <accessToken>` (JWT ngắn hạn, 5–15 phút). Thiếu/hết hạn → `401`; thiếu vai trò → `403`. **Refresh token chỉ nằm trong cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth` do backend set** — FE không đọc/lưu nó. FE phải gọi API với `withCredentials: true`; CORS cần `Access-Control-Allow-Credentials: true` và `Allow-Origin` cụ thể (không dùng `*`).
- Chỉ tài khoản `ACTIVE` đăng nhập được.

| Mã | Ý nghĩa |
|---|---|
| 400 | Dữ liệu không hợp lệ |
| 401 | Chưa đăng nhập: "Vui lòng đăng nhập để tiếp tục" |
| 403 | Không đủ quyền: "Bạn không có quyền thực hiện thao tác này" |
| 404 | Không tìm thấy |
| 409 | Xung đột (hết hàng, trùng số điện thoại, sai luồng trạng thái…) |

## 2. Kiểu dữ liệu

```ts
type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
type RoleName = 'ROLE_USER' | 'ROLE_ADMIN'
interface User { id; email: string; fullName; phone: string | null; status: UserStatus; roles: RoleName[] }
interface AuthSession { accessToken: string; user: User }   // refresh token KHÔNG nằm trong body

interface Category { id; name; description: string | null }

// ── Danh mục: product → option → variant ─────────────────────────────
type ProductType = 'REGULAR' | 'READY_MADE_GIFT_SET' | 'READY_MADE_GIFT_BOX' | 'PACKAGING_ACCESSORY' | 'GREETING_CARD'
type CustomComponentType = 'BOX' | 'WRAPPING' | 'RIBBON' | 'FILLER' | 'GREETING_CARD' | 'ACCESSORY'
type ProductStatus = 'AVAILABLE' | 'OUT_OF_STOCK' | 'DISCONTINUED'        // dùng cho cả product và product_variant
type ComponentRole = 'BOX' | 'PRODUCT' | 'ACCESSORY' | 'GREETING_CARD'
type ReturnPolicy = 'RETURNABLE' | 'NO_RETURN'
type MessageRenderingMethod = 'HANDWRITTEN' | 'PRINTED'
interface Dimensions { length; width; height; unit: 'MM' | 'CM' | 'M' | 'INCH' }
interface Weight { value; unit: 'G' | 'KG' }

interface Product {
  id; categoryId; name; description: string | null; productType: ProductType; customComponentType: CustomComponentType | null; status: ProductStatus
  isCustomBoxEligible: boolean                       // REGULAR chỉ vào hộp tùy chỉnh khi true (admin quyết định)
  images: { id; imageUrl; secureUrl; publicId; isThumbnail; productVariantId: string | null }[]  // null = ảnh chung
  options: { id; name; displayOrder: number | null; values: { id; value; colorHex: string | null; priceAdjustment: number /* cộng vào giá biến thể */ }[] }[]
  variants: ProductVariant[]
  ratingAverage: number | null; reviewCount: number  // gộp mọi biến thể theo product_id
}
interface ProductVariant {                           // đơn vị bán thật: giá, tồn kho, SKU nằm ở đây
  id; productId; sku; price /* giá khách trả = finalPrice */; basePrice?: number /* giá gốc, admin sửa */; stockQuantity; status: ProductStatus
  dimensions: Dimensions | null; weight: Weight | null
  optionValueIds: string[]                           // product_variant_option_value
  policy: { isPerishable; shelfLifeHours: number | null; returnPolicy: ReturnPolicy | null; advancePaymentPercent: number | null } | null
  giftBoxDetail: { inner: Dimensions | null; maxWeight: Weight | null } | null     // chỉ READY_MADE_GIFT_BOX
  bundle: Bundle | null                              // chỉ READY_MADE_GIFT_SET
}
interface Bundle {
  components: { id; variantId; productId; productName; optionLabel; componentRole: ComponentRole; quantity; isRequired }[]  // cố định, đã nằm trong giá set
  optionGroups: {
    id; name; groupType: 'GREETING_CARD' | 'PACKAGING_ACCESSORY' | 'OTHER'; selectionType: 'SINGLE' | 'MULTIPLE'
    minSelections: number | null; maxSelections: number | null; isRequired: boolean; displayOrder: number | null
    options: { id; variantId; productId; productName; optionLabel; productType; pricingMode: 'FREE' | 'PRODUCT_PRICE' | 'FIXED_PRICE'
               fixedPrice: number | null; price: number /* phụ phí server tính */; stockQuantity }[]
  }[]
}

interface Address {
  id; recipientName; phone; addressLine; ward: string|null; district: string|null; city: string|null; isDefault
  provinceCode: string|null; provinceName: string|null; communeCode: string|null; communeName: string|null
}
interface Province { code; name; fullName; type; communeCount }
interface Commune { code; name; type; provinceCode; provinceName; postalCode: string | null }

// ── Hộp quà tùy chỉnh ────────────────────────────────────────────────
interface GiftBoxLine {
  id?: string /* ID dòng trên server; dùng để xóa món REGULAR, không phải variantId */
  componentType?: CustomComponentType /* loại component dùng khi xóa phụ kiện/thiệp */
  variantId; productId; productName; optionLabel: string | null; productType; role: ComponentRole
  listPrice; unitPrice /* 0 nếu miễn phí */; isComplimentary; quantity
  messageText: string | null; messageRenderingMethod: MessageRenderingMethod | null   // chỉ thiệp
}
interface GiftBoxView {                              // gift_box_config + gift_box_config_item, giá do server tính
  id; box: GiftBoxLine; items: GiftBoxLine[]; price: number
  returnPolicy: ReturnPolicy; advancePaymentPercent: number         // chính sách tổng hợp
  reviewStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED'  // gift_box_config.review_status, mặc định PENDING
  reviewNote: string | null                          // gift_box_config.review_note: lý do tự sinh hoặc phản hồi của admin
  capacityRatio: number | null                       // trường tương thích cho luồng duyệt cũ; không dùng làm độ đầy Gift Builder
  requiresReview: boolean                            // SUY RA (không lưu): vượt sức chứa trong dung sai → cần admin duyệt
  overflowPercent: number                            // SUY RA (không lưu): % vượt sức chứa chặt nhất, 0 nếu không vượt
  capacityEstimate: { occupiedVolumeCm3: number | null; capacityVolumeCm3: number | null; fillPercentage: number | null; complete: boolean } | null
                                                     // ước tính tổng thể tích do BE tính; fillPercentage có thể > 100
}

// ── Giỏ hàng ─────────────────────────────────────────────────────────
interface Cart {
  id; updatedAt: string | null; items: CartItem[]; subtotal; shippingFee; totalAmount
  requiredAdvanceAmount: number                      // Σ tiền cọc các dòng; 0 nếu không cần cọc
}
// cart_item chỉ tham chiếu product_variant; hộp custom mua độc lập, không thuộc cart
interface CartItem {
  id; quantity; unitPrice /* gồm phụ phí lựa chọn */; subtotal
  returnPolicy: ReturnPolicy; advancePaymentPercent: number; advanceAmount: number
  variant: { id; productId; productName; sku; optionLabel: string | null; imageUrl: string | null; stockQuantity; isGiftSet: boolean; productType: ProductType }
  selections: { bundleOptionId; productName; optionLabel; pricingMode; quantity; unitPrice; messageText: string | null; messageRenderingMethod: MessageRenderingMethod | null }[]
}

// ── Đơn hàng: chỉ đọc snapshot ───────────────────────────────────────
type OrderStatus = 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'PROCESSING' | 'PACKAGING' | 'READY_TO_SHIP' | 'SHIPPING'
  | 'DELIVERED' | 'COMPLETED' | 'CANCELLED' | 'RETURN_REQUESTED' | 'RETURNED' | 'FAILED'
type PaymentMethod = 'COD' | 'ZALOPAY'
type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
type PaymentStage = 'FULL_PAYMENT' | 'ADVANCE_PAYMENT' | 'REMAINING_PAYMENT'
interface Order {
  id; userId; customer: { id; fullName; email }; address: Address     // snapshot tại lúc đặt
  orderNumber: string                                                  // vd. "GFT-0007", duy nhất
  subtotal; shippingFee; totalAmount; requiredAdvanceAmount: number | null; status: OrderStatus; orderedAt
  items: OrderItem[]
  payments: { id; paymentMethod; paymentStatus; paymentStage; amount; paidAt: string | null }[]   // 1 (toàn bộ) hoặc 2 (cọc + còn lại)
}
interface OrderItem {                                                  // order_item: đúng MỘT trong productVariantId / giftBoxConfigId
  id; productVariantId: string | null; productId: string | null; giftBoxConfigId: string | null
  itemNameSnapshot; skuSnapshot: string | null; variantSnapshot: Record<string, string> | null   // {"Màu": "Hồng"}
  unitPrice; quantity; subtotal
  returnPolicySnapshot; advancePaymentPercentSnapshot; isPerishableSnapshot; shelfLifeHoursSnapshot; requiredAdvanceAmount
  components: {                                                        // order_item_component (set quà / hộp tùy chỉnh)
    id; productVariantId; productId; componentRole; productNameSnapshot; skuSnapshot; variantSnapshot
    quantity; unitPrice; isComplimentary; messageText; messageRenderingMethod
    returnPolicySnapshot; advancePaymentPercentSnapshot; isPerishableSnapshot; shelfLifeHoursSnapshot
  }[]
}

interface Review {                                                     // không có trạng thái duyệt: hợp lệ là hiển thị
  id; userId; userName; productId; productVariantId: string | null
  orderItemId: string | null; orderItemComponentId: string | null     // đúng một nguồn mua
  rating: number /* 1–5 */; title: string | null; comment: string | null
  imageUrls: string[]; createdAt
}

interface PageResponse<T> {
  content: T[]; page: number; size: number; totalElements: number; totalPages: number
  first: boolean; last: boolean
}
```

## 3. Xác thực

### `POST /auth/login` — công khai
Body `{ phone, password }` → `200 AuthSession` + `Set-Cookie` refresh token.
`401` "Số điện thoại hoặc mật khẩu không đúng" · `403` khi `SUSPENDED` ("tạm khoá") hoặc `INACTIVE` ("không còn hoạt động").

### `POST /auth/register` — công khai
Body `{ fullName, phone, password, email? }` → `201 AuthSession` + `Set-Cookie` refresh token (đăng nhập luôn, vai trò `ROLE_USER`).
`400` thiếu tên / số điện thoại không hợp lệ / mật khẩu < 8 ký tự · `409` số điện thoại đã được đăng ký.

### `POST /auth/refresh` — công khai (cần cookie refresh token)
Không body → `200 AuthSession` (access token mới). **Không xoay vòng refresh token**: cookie giữ nguyên, không `Set-Cookie` mới. `401` khi thiếu cookie, refresh token hết hạn/đã thu hồi (đăng xuất), hoặc tài khoản không còn `ACTIVE`.

### `POST /auth/logout` — công khai
Thu hồi refresh token hiện tại và xoá cookie (`Max-Age=0`) → `204`. Idempotent: không có cookie vẫn `204`.

**Luồng ở FE:** `accessToken` chỉ nằm trong bộ nhớ (`authStore`, không persist). Mở/tải lại trang → `restoreSession()` gọi `/auth/refresh`; trong lúc chờ, route bảo vệ hiện trạng thái chờ thay vì đá về `/signin`. Request nhận `401` khi đang đăng nhập → gọi `/auth/refresh` **một lần dùng chung** cho mọi request đồng thời rồi gửi lại request; refresh thất bại hoặc vẫn `401` → đăng xuất. Các endpoint `/auth/*` không kích hoạt refresh.

### Hồ sơ khách hàng — cần đăng nhập

| Endpoint | Request | Response |
|---|---|---|
| `GET /users/me` | Không body | `200 User` — thông tin tài khoản hiện tại |
| `PUT /users/me` | JSON có thể chứa từng field `fullName`, `email`, `phone` | `200 User` — thông tin sau cập nhật |
| `POST /users/me/password-change/verification-code` | `{ currentPassword, newPassword }` | `200 null` — gửi mã tới email đăng ký; mật khẩu chưa đổi |
| `POST /users/me/password-change/confirm` | `{ code }` | `200 null` — đổi mật khẩu khi mã hợp lệ |

`PUT /users/me` chỉ cập nhật field được gửi; field không gửi hoặc `null` giữ nguyên. `fullName` tối đa 255 ký tự, `email` hợp lệ và tối đa 255 ký tự, `phone` tối đa 50 ký tự. Tên và điện thoại cho phép chuỗi rỗng; email rỗng bị từ chối nếu gửi để thay đổi. Email trùng tài khoản khác trả `409`; cập nhật email có hiệu lực ngay. Endpoint này không đổi mật khẩu.

Yêu cầu mã xác nhận cần `currentPassword` không rỗng; `newPassword` dài 8–72 ký tự và khác mật khẩu hiện tại. Mã xác nhận phải gồm đúng 6 chữ số, có hiệu lực 10 phút, chỉ dùng một lần; sai quá 5 lần sẽ hủy challenge. Các mã sai/hết hạn/đã dùng, cooldown gửi lại (ít nhất 60 giây khi challenge còn hiệu lực), mật khẩu hiện tại sai, mật khẩu mới trùng mật khẩu cũ hoặc dữ liệu không hợp lệ trả `400`. Lỗi SMTP trả `500`.

Challenge hiện lưu trong bộ nhớ từng instance; khởi động lại sẽ làm mất challenge đang chờ. Triển khai nhiều instance cần kho challenge dùng chung. SMTP cần `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `SPRING_MAIL_SMTP_AUTH`, `SPRING_MAIL_SMTP_STARTTLS_ENABLE`; email gửi đi lấy từ `GIFTLY_ORDER_EMAIL_FROM`.

## 4. Danh mục & sản phẩm

| Endpoint | Quyền | Mô tả |
|---|---|---|
| `GET /categories` | công khai | `200 Category[]` |
| `GET /products?search=&categoryId=&productType=&customComponentType=&customOnly=` | công khai | `200 Product[]` (kèm `variants`, `options`, `bundle`, điểm đánh giá). `customOnly=true` lấy `isCustomBoxEligible`; `customComponentType` lọc loại component custom |
| `GET /products/featured?limit=8` | công khai | `200 Product[]` — bán chạy 30 ngày gần nhất (theo số lượng ở đơn chưa huỷ), bổ sung theo đánh giá; không gồm `DISCONTINUED`. Dùng cho trang chủ |
| `GET /products/:id` | công khai | `200 Product`; `404` nếu không có |
| `GET /products/:id/reviews?page=0&size=20&sort=createdAt,desc&rating=5` | công khai | `200 PageResponse<Review>` mới nhất trước (mọi biến thể của sản phẩm); `rating` tùy chọn, từ 1–5 |
| `POST /products` | ADMIN | Body `ProductInput` → `201 Product` |
| `PUT /products/:id` | ADMIN | Body `ProductInput` (thay toàn bộ ảnh, tuỳ chọn, biến thể) → `200 Product`; `404` nếu không có; `409` khi bỏ biến thể đã có trong đơn hàng hoặc đang là thành phần/lựa chọn của set khác |
| `DELETE /products/:id` | ADMIN | → `204`; `404` nếu không có; `409` nếu sản phẩm đã có trong đơn hàng hoặc là thành phần của set khác |

```ts
interface ProductInput {
  categoryId: string; name: string; description: string | null
  productType: ProductType; customComponentType: CustomComponentType | null; status: ProductStatus
  isCustomBoxEligible: boolean                 // chỉ giữ với REGULAR
  images: { imageUrl: string; isThumbnail: boolean; productVariantId: string | null }[]   // null = ảnh chung
  options: { id: string; name: string; values: { id: string; value: string; colorHex: string | null; priceAdjustment: number }[] }[]  // thứ tự = display_order; id do client sinh (UUID)
  variants: VariantInput[]                     // có id = cập nhật; không id = tạo mới; biến thể vắng mặt = xoá
}
interface VariantInput {
  id?: string; sku: string; price: number /* giá gốc */; stockQuantity: number; status: ProductStatus
  optionValueIds: string[]                     // đúng một giá trị cho mỗi tuỳ chọn
  dimensions: { length: number; width: number; height: number; unit: 'MM'|'CM'|'M'|'INCH' } | null
  weight: { value: number; unit: 'G'|'KG' } | null
  policy: { isPerishable: boolean; shelfLifeHours: number | null; returnPolicy: 'RETURNABLE'|'NO_RETURN' | null; advancePaymentPercent: number | null } | null
  giftBoxDetail: { inner: Dimensions | null; maxWeight: Weight | null } | null           // chỉ READY_MADE_GIFT_BOX
  bundle: {                                                                              // chỉ READY_MADE_GIFT_SET
    components: { componentVariantId: string; componentRole: ComponentRole; quantity: number; isRequired: boolean }[]
    optionGroups: { name: string; groupType: OptionGroupType; selectionType: 'SINGLE'|'MULTIPLE'; minSelections: number | null; maxSelections: number | null; isRequired: boolean
                    options: { productVariantId: string; pricingMode: PricingMode; fixedPrice: number | null }[] }[]
  } | null
}
```

`400` khi: tên rỗng; `categoryId` không tồn tại; enum sai; không có biến thể; SKU rỗng hoặc **trùng** (toàn hệ thống, không phân biệt hoa/thường); giá không phải số nguyên ≥ 1; tồn kho không phải số nguyên ≥ 0; ảnh sai URL, quá 10 ảnh, nhiều hơn một ảnh đại diện, ảnh riêng trỏ biến thể không thuộc sản phẩm; tuỳ chọn trống tên/giá trị, trùng, mã màu không phải `#RRGGBB`; biến thể không chọn đúng một giá trị cho mỗi tuỳ chọn hoặc trùng tổ hợp; kích thước/khối lượng thiếu chiều hoặc không dương; `advancePaymentPercent` ngoài 0–100; **hàng dễ hỏng** (`isPerishable`) không phải `NO_RETURN` hoặc cọc dưới 50%; `giftBoxDetail` ở sản phẩm không phải hộp quà, `bundle` ở sản phẩm không phải set. Với `bundle`: thành phần/lựa chọn phải tồn tại, không phải set (không lồng set), đúng loại với vai trò (`BOX`→hộp quà, `PRODUCT`→sản phẩm lẻ, `ACCESSORY`→phụ kiện, `GREETING_CARD`→thiệp) hoặc loại nhóm; không trùng; tối đa một `BOX`; `min ≤ max`; nhóm `SINGLE` chọn tối đa 1; nhóm bắt buộc `min ≥ 1`; `FIXED_PRICE` bắt buộc có `fixedPrice ≥ 0`, các chế độ khác phải `null`. `AVAILABLE` mà tồn kho 0 được chuẩn hoá thành `OUT_OF_STOCK`. Ảnh: backend thật upload Cloudinary; mock lưu thẳng URL (`secureUrl = imageUrl`).

Mua được một biến thể khi sản phẩm **và** biến thể `AVAILABLE` và `stockQuantity > 0`. Storefront (`/products`) hiển thị `REGULAR`, `READY_MADE_GIFT_SET`, `READY_MADE_GIFT_BOX`, `PACKAGING_ACCESSORY` và `GREETING_CARD` có thể lọc theo loại; hộp/phụ kiện/thiệp cũng là thành phần của Gift Box Builder.

## 5. Địa chỉ — cần đăng nhập

- `GET /addresses` → `200 Address[]` của người dùng hiện tại, địa chỉ mặc định đứng đầu.
- `POST /addresses` — Body `{ recipientName, phone, addressLine, ward, district, city, isDefault }` → `201 Address`. `400` thiếu `recipientName`/`phone`/`addressLine`. Địa chỉ đầu tiên luôn là mặc định; đặt địa chỉ mới làm mặc định thì bỏ cờ ở các địa chỉ khác.

## 6. Hộp quà tùy chỉnh — cần đăng nhập

### `POST /gift-box-configs` (gateway tới `POST /gift-boxes`)
Body:
```json
{ "boxVariantId": "…", "items": [
  { "productVariantId": "…(món quà)", "quantity": 2 },
  { "productVariantId": "…(ruy-băng)", "quantity": 1 } ] }
```
FE gửi tất cả lựa chọn trong `items`; gateway phân loại theo catalog `productType`/`customComponentType` thành BE `items` (món `REGULAR`) và `components` (phụ kiện, thiệp và thành phần custom). Giá, SKU và tồn kho do BE tra theo variant. `messageText` và `messageRenderingMethod` được gửi kèm component thiệp khi có.

### `PUT /gift-box-configs/:id` (gateway tới `PUT /gift-boxes/:id`)
Body cùng cấu trúc với FE `POST`; gateway chuyển đổi như trên. BE thay thế toàn bộ hộp, món và thành phần của cấu hình hiện tại, giữ nguyên ID. Cấu hình nháp của tài khoản được FE tự lưu lên BE sau khi thay đổi; khách chưa đăng nhập được lưu cục bộ và đồng bộ sau khi đăng nhập.

### `DELETE /gift-boxes/:giftBoxId/items/:itemId`
Xóa một món `REGULAR` khỏi hộp custom đã lưu, không có request body. `itemId` phải là `id` của dòng trong `items[]` từ response hộp (không dùng `variantId`); không dùng endpoint này để xóa phụ kiện/thiệp hoặc hộp bắt buộc. `200` trả cấu hình đã cập nhật trong `data`, không còn dòng vừa xóa và `totalPrice` được tính lại. `404` nếu không tìm thấy hộp/dòng; `400` nếu dòng không thuộc hộp, là component, hộp không thuộc tài khoản hoặc đã mua. FE lấy lại hộp để xác định dòng có đúng `variantId`, rồi gửi DELETE bằng ID dòng server trả về.

### `DELETE /gift-boxes/:giftBoxId/components/:componentType`
Xóa phụ kiện/thiệp theo loại component, không có request body. FE tải lại cấu hình sau DELETE để đồng bộ bản nháp; endpoint này không dùng cho món `REGULAR` hoặc hộp chứa. Hộp chứa vẫn bắt buộc, khách có thể đổi sang hộp khác trong bước chọn hộp.

### `POST /gift-boxes/:id/purchase`
Body `{ "addressId": "…", "quantity": 1 }` → `200 Order`. Tạo đơn trực tiếp từ cấu hình đã lưu, không đọc/xóa/thay đổi giỏ. Cần đăng nhập và cấu hình thuộc người dùng hiện tại; cấu hình phải có ít nhất 1 món quà không phải phụ kiện/thiệp. BE kiểm tra số lượng, trạng thái, tồn kho, eligibility, cân nặng và kích thước lòng hộp; order item trả snapshot của hộp và các component.

| Endpoint | Quyền | Mô tả |
|---|---|---|
| `GET /gift-box-configs/:id` | chủ sở hữu | Đọc cấu hình đã lưu |
| `PUT /gift-box-configs/:id` | chủ sở hữu | Thay toàn bộ nội dung cấu hình, giữ nguyên ID |
| `DELETE /gift-boxes/:giftBoxId/items/:itemId` | chủ sở hữu | Xóa món `REGULAR`; `itemId` là `items[].id`, không phải `variantId`; trả cấu hình đã cập nhật |
| `DELETE /gift-boxes/:giftBoxId/components/:componentType` | chủ sở hữu | Xóa phụ kiện/thiệp theo loại component; FE tải lại cấu hình |
| `GET /admin/gift-box-requests` | ADMIN | Gateway trả 501 đến khi BE cung cấp endpoint và contract phân trang |
| `PATCH /admin/gift-box-requests/:id` | ADMIN | Gateway trả 501 đến khi BE cung cấp endpoint duyệt |

## 7. Giỏ hàng — cần đăng nhập (mỗi người một giỏ, lưu trên server)

| Endpoint | Mô tả |
|---|---|
| `GET /cart` | `200 Cart`. Giỏ rỗng có `shippingFee = 0`, `requiredAdvanceAmount = 0` |
| `POST /cart/items` | `{ productVariantId, quantity, selections?: [{ bundleOptionId, quantity?, messageText?, messageRenderingMethod? }] }` → `200 Cart` |
| `PATCH /cart/items/:id` | `{ quantity }` → `200 Cart` |
| `DELETE /cart/items/:id` | → `200 Cart`; `404` nếu dòng không tồn tại |

Quy tắc:
- Số lượng nguyên ≥ 1 (`400`). Cùng biến thể + cùng `selections` (kể cả lời chúc) → cộng dồn; khác lựa chọn → dòng mới. Vượt tồn kho → `409`; biến thể không có/ngừng bán → `404`.
- `selections` chỉ hợp lệ với set quà: mỗi `bundleOptionId` phải thuộc set; mỗi nhóm tuân theo `selectionType`/min/max/`isRequired` (`400`); `quantity` của lựa chọn là 1; lời chúc ≤ 200 ký tự và chỉ cho thiệp, mặc định `HANDWRITTEN`.
- Giá dòng = giá biến thể + Σ `option.price` của lựa chọn: `FREE` → 0, `PRODUCT_PRICE` → giá biến thể của lựa chọn, `FIXED_PRICE` → `fixedPrice`.
- Chính sách dòng (server tính): `returnPolicy = NO_RETURN` nếu **bất kỳ** thành phần/lựa chọn nào `NO_RETURN`; `advancePaymentPercent` = tỷ lệ **cao nhất** trong các thành phần; `advanceAmount = round(subtotal × percent / 100)`.
- Hộp tùy chỉnh không thuộc cart; dùng `POST /gift-boxes/:id/purchase` để tạo đơn riêng.
- `shippingFee` do server tính (mock: 30.000₫ cố định).

## 8. Đơn hàng

| Endpoint | Quyền |
|---|---|
| `GET /orders/mine?cursor=&pageSize=20&keyword=&date=&fromDate=&toDate=&amount=&minAmount=&maxAmount=` | đăng nhập — đơn của mình, phân trang cursor mới nhất trước |
| `GET /orders` | ADMIN — mọi đơn |
| `POST /orders` | đăng nhập |
| `PATCH /orders/:id/status` | ADMIN |

`GET /orders/mine` trả `{ orders: Order[], nextCursor: string | null, hasMore: boolean, totalSize: number }`.
FE gửi `cursor` khi tải thêm và có thể lọc bằng `keyword`, ngày chính xác (`date`) hoặc khoảng ngày (`fromDate`/`toDate`), tổng tiền chính xác (`amount`) hoặc khoảng tiền (`minAmount`/`maxAmount`). Không kết hợp ngày chính xác với khoảng ngày, hoặc tổng tiền chính xác với khoảng tiền; ngày và tổng tiền hai đầu mút đều được tính. `totalSize` là số đơn trong trang trả về, không phải tổng số đơn phù hợp.

### `POST /orders`
Body `{ "addressId": "…", "paymentMethod": "COD" | "ZALOPAY" }` → `201 Order`. Đơn tạo **từ giỏ hàng của người dùng**. Gateway tạo đơn rồi tạo payment tương ứng; backend chỉ chấp nhận `COD` và `ZALOPAY`.

1. `400` nếu phương thức sai, địa chỉ không tồn tại/không thuộc người dùng, giỏ trống, hoặc **giỏ có đặt cọc mà chọn `COD`** (quy tắc của mock, xem mục câu hỏi mở).
2. `409` nếu nhu cầu tồn kho vượt `stockQuantity` — **gộp theo biến thể** trên toàn đơn. Biến thể set quà trừ kho của chính nó cùng các lựa chọn thêm; thành phần cố định **không** bị trừ lần hai (tồn kho set là số set đã lắp sẵn). Hộp tùy chỉnh trừ hộp và từng món (kể cả phụ kiện miễn phí).
3. Một transaction: tạo `order` (`PENDING_CONFIRMATION`, `requiredAdvanceAmount`), `order_item` + `order_item_component` với **snapshot** (tên, SKU, thuộc tính biến thể, giá, chính sách, hạn dùng, tiền cọc, lời chúc), các `payment`; trừ kho; làm rỗng giỏ.
4. Thanh toán: không cọc → một `FULL_PAYMENT`; có cọc → `ADVANCE_PAYMENT` (= tổng cọc) + `REMAINING_PAYMENT` (= tổng − cọc), đều `PENDING`.

Hộp custom không dùng endpoint này: builder yêu cầu địa chỉ rồi gọi `POST /gift-boxes/:id/purchase` trực tiếp.

Sau khi đặt, đơn chỉ đọc snapshot — sửa giá/chính sách sản phẩm không làm đổi lịch sử.

### `PATCH /orders/:id/status`
Body `{ "status": … }` → `200 Order`. `404` không có đơn · `409` "Không thể chuyển đơn hàng sang trạng thái này".
Luồng hợp lệ:

| Từ | Tới |
|---|---|
| `PENDING_CONFIRMATION` | `CONFIRMED`, `CANCELLED` |
| `CONFIRMED` | `PROCESSING`, `CANCELLED` |
| `PROCESSING` | `PACKAGING`, `CANCELLED` |
| `PACKAGING` | `READY_TO_SHIP`, `CANCELLED` |
| `READY_TO_SHIP` | `SHIPPING` |
| `SHIPPING` | `DELIVERED`, `FAILED` |
| `DELIVERED` | `COMPLETED`, `RETURN_REQUESTED` |
| `RETURN_REQUESTED` | `RETURNED`, `COMPLETED` (từ chối trả hàng) |
| `COMPLETED`, `CANCELLED`, `RETURNED`, `FAILED` | — (trạng thái cuối) |

`409` khi chuyển sang `RETURN_REQUESTED` mà **mọi** dòng đều `NO_RETURN` (dùng snapshot, kể cả thành phần).
Admin chọn trạng thái trong modal; chỉ các trạng thái trong bảng chuyển tiếp mới được hiển thị, không cho gửi trạng thái hiện tại hoặc trạng thái lùi.

Hệ quả lên thanh toán:
- `CONFIRMED`: khoản `FULL_PAYMENT`/`ADVANCE_PAYMENT` không phải COD đang chờ → `PAID` (mô phỏng cổng thanh toán đã ghi nhận).
- `DELIVERED`/`COMPLETED`: mọi khoản còn chờ (phần còn lại, COD) → `PAID`.
- `CANCELLED`/`FAILED`/`RETURNED`: `PAID → REFUNDED`, `PENDING → FAILED`, và **hoàn lại tồn kho** (một lần).

## 9. Đánh giá

| Endpoint | Quyền |
|---|---|
| `GET /reviews/mine` | đăng nhập — đánh giá của mình (để biết nguồn mua nào đã đánh giá) |
| `POST /reviews` | đăng nhập |

`POST /reviews` body `{ orderItemId? | orderItemComponentId?, rating, title?, comment?, images?: { publicId, secureUrl }[] }` → `201 Review`.
- Tối đa 3 ảnh; FE tải ảnh lên Cloudinary trước rồi gửi metadata `publicId` + `secureUrl`. Response có `imageUrls` để hiển thị.
- Dòng sản phẩm lẻ / set quà / hộp quà bán riêng → `orderItemId`; sản phẩm nằm **trong** set hoặc hộp tùy chỉnh → `orderItemComponentId`. Đúng một nguồn (`400`).
- `rating` nguyên 1–5; `title` ≤ 255 ký tự (`400`). Nguồn không thuộc người dùng / không tồn tại → `404`.
- Chỉ đơn `DELIVERED`/`COMPLETED` (`409`); mỗi nguồn một lần (`409`); dòng không gắn sản phẩm cụ thể (hộp tùy chỉnh) → đánh giá từng món bên trong.
- `productId`/`productVariantId` lấy từ snapshot nguồn mua; điểm trung bình tính theo `productId`, gộp mọi biến thể. Không có bước duyệt. `review_image` chưa có giao diện.

## 10. Quản trị — thống kê, danh mục, yêu cầu hộp quà, khách hàng, đánh giá, tải ảnh (ADMIN)

| Endpoint | Mô tả |
|---|---|
| `GET /admin/dashboard` | KPI (doanh thu, đơn, khách, chờ xử lý), doanh thu theo ngày, đơn theo trạng thái, tồn kho thấp, đơn gần đây |
| `GET /admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` | Gateway gọi `/admin/analytics/overview` và `/admin/analytics/revenue/daily`; khoảng ngày inclusive, mặc định 30 ngày gần nhất |
| `POST /categories` · `PUT /categories/:id` · `DELETE /categories/:id` | Tạo/sửa nhận `{ name, description, image? }`; `image` là `null` hoặc `{ publicId, secureUrl }`; PUT bỏ `image` để giữ, hoặc gửi `removeImage: true` để xóa |
| `GET /admin/gift-box-requests?status=&page=0&size=20` | Danh sách yêu cầu hộp quà có lọc trạng thái và phân trang |
| `GET /admin/gift-box-requests/:id` | Chi tiết yêu cầu và cấu hình hộp |
| `POST /admin/gift-box-requests` · `PUT /admin/gift-box-requests/:id` | Tạo thay khách hoặc thay toàn bộ cấu hình; POST cần thêm `customerId` |
| `PATCH /admin/gift-box-requests/:id/review` | Body `{ status, note? }`, status: `PENDING`, `APPROVED`, `REJECTED`, `REVISION_REQUIRED` |
| `DELETE /admin/gift-box-requests/:id` | Xóa yêu cầu chưa được order tham chiếu; BE từ chối nếu đã dùng |
| `GET /admin/customers` | Khách kèm số đơn, tổng chi tiêu, đơn gần nhất |
| `PATCH /admin/customers/:id/status` | Body `{ status }` — khoá/mở khoá tài khoản |
| `GET /admin/reviews?page=0&size=20&sort=createdAt,desc` | `200 PageResponse<AdminReview>`; giữ phân trang BE, kèm `imageUrls` và thông tin sản phẩm |
| `DELETE /admin/reviews/:id` | Xoá đánh giá và ảnh liên quan |
| `POST /uploads` | `multipart/form-data` field `file` (ảnh ≤ giới hạn của `imageUpload`) → `201 { imageUrl, secureUrl, publicId }`. Mock trả data URL; backend thật đẩy lên Cloudinary. `ImageInput.imageUrl` nhận `http(s)://` hoặc ảnh đã tải lên |

Body cấu hình yêu cầu hộp quà:

```json
{
  "customerId": "<customer-uuid>",
  "boxVariantId": "<box-variant-uuid>",
  "components": [{ "productVariantId": "<component-variant-uuid>" }],
  "items": [{ "productVariantId": "<item-variant-uuid>", "quantity": 2 }]
}
```

PUT gửi `boxVariantId`, `components`, `items`; gửi mảng rỗng để xóa hết dòng tương ứng. Thao tác review dùng `status` và `note`; yêu cầu đã được order sử dụng không thể xóa.
