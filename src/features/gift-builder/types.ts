import type {
  ComponentRole,
  CustomComponentType,
  Dimensions,
  MessageRenderingMethod,
  ProductType,
  ReturnPolicy,
  VariantPolicy,
  Weight,
} from '@/features/products/types'

/** Hộp chứa được chọn (một biến thể của READY_MADE_GIFT_BOX). */
export interface BoxChoice {
  variantId: string
  productId: string
  productName: string
  optionLabel: string | null
  price: number
  stockQuantity: number
  imageUrl: string | null
  inner: Dimensions | null
  maxWeight: Weight | null
  policy: VariantPolicy | null
}

/** Một biến thể được bỏ vào hộp (`gift_box_config_item`). */
export interface BoxItem {
  /** ID của dòng do BE cấp; không có ở món chỉ lưu cục bộ. */
  id?: string
  variantId: string
  productId: string
  productName: string
  optionLabel: string | null
  productType: ProductType
  /** Giá niêm yết; phụ kiện đóng gói trong hộp tùy chỉnh được tính 0 (xem `getItemPrice`). */
  listPrice: number
  stockQuantity: number
  quantity: number
  imageUrl: string | null
  dimensions: Dimensions | null
  weight: Weight | null
  policy: VariantPolicy | null
  /** Chỉ dùng với thiệp. */
  messageText: string
  messageRenderingMethod: MessageRenderingMethod
}

/** Bản nháp đang thiết kế (chỉ giữ trong bộ nhớ). */
export interface GiftBoxDraft {
  box: BoxChoice | null
  items: BoxItem[]
}

/** Server-computed total-volume estimate; it does not simulate how items are packed. */
export interface CapacityEstimate {
  occupiedVolumeCm3: number | null
  capacityVolumeCm3: number | null
  fillPercentage: number | null
  complete: boolean
}

/** Một dòng của cấu hình đã lưu, với giá do server tính. */
export interface GiftBoxLine {
  /** ID của `gift_box_config_item` do BE cấp; chỉ có với món thường trong hộp đã lưu. */
  id?: string
  variantId: string
  productId: string
  productName: string
  optionLabel: string | null
  productType: ProductType
  role: ComponentRole
  componentType?: CustomComponentType
  listPrice: number
  /** Giá tính cho khách (0 nếu miễn phí). */
  unitPrice: number
  isComplimentary: boolean
  quantity: number
  messageText: string | null
  messageRenderingMethod: MessageRenderingMethod | null
  /** Metadata được gateway làm giàu từ catalog để phục hồi bản nháp sau tải lại. */
  stockQuantity?: number
  imageUrl?: string | null
  dimensions?: Dimensions | null
  weight?: Weight | null
  policy?: VariantPolicy | null
  giftBoxDetail?: { inner: Dimensions | null; maxWeight: Weight | null } | null
}

/** Enum `gift_box_review_status`. PENDING là mặc định; REVISION_REQUIRED: khách phải chỉnh lại; REJECTED: admin không nhận cấu hình này. */
export const GIFT_BOX_REVIEW_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'REVISION_REQUIRED'] as const
export type GiftBoxReviewStatus = (typeof GIFT_BOX_REVIEW_STATUSES)[number]

/** `gift_box_config` đã lưu kèm giá và chính sách do server tính. */
export interface GiftBoxView {
  id: string
  box: GiftBoxLine
  items: GiftBoxLine[]
  price: number
  returnPolicy: ReturnPolicy
  advancePaymentPercent: number
  reviewStatus: GiftBoxReviewStatus
  /** `review_note`: lý do cần duyệt (tự sinh) hoặc phản hồi của admin. */
  reviewNote: string | null
  /** `capacity_ratio` (0–100): % thể tích lòng hộp đã dùng, chỉ để tham khảo; null nếu hộp thiếu số đo. */
  capacityRatio: number | null
  /** Suy ra, không lưu DB: vượt sức chứa (trong dung sai) nên cần admin duyệt trước khi xác nhận đơn. */
  requiresReview: boolean
  /** Suy ra, không lưu DB: % vượt sức chứa chặt nhất (khối lượng/thể tích); 0 nếu không vượt. */
  overflowPercent: number
  /** Ước tính tổng thể tích do backend tính; null nếu API chưa trả dữ liệu. */
  capacityEstimate: CapacityEstimate | null
}

export interface GiftBoxItemInput {
  productVariantId: string
  quantity: number
  messageText?: string
  messageRenderingMethod?: MessageRenderingMethod
}

export interface GiftBoxPayload {
  boxVariantId: string
  items: GiftBoxItemInput[]
}

/** Một yêu cầu hộp quà tùy chỉnh trong trang quản trị (kèm khách và đơn liên quan để admin liên hệ). */
export interface GiftBoxRequest {
  id: string
  customer: { id: string; fullName: string; email: string; phone: string | null }
  view: GiftBoxView
  inner: Dimensions | null
  maxWeight: Weight | null
  /** Đơn đã đặt chứa hộp này (nếu có). */
  orderId: string | null
  orderNumber: string | null
  updatedAt: string
}

export interface GiftBoxReviewDecision {
  decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED'
  note?: string
}

export interface GiftBoxRequestPage {
  content: GiftBoxRequest[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface AdminGiftBoxRequestConfigInput {
  boxVariantId: string
  components: Array<{ productVariantId: string }>
  items: Array<{ productVariantId: string; quantity: number }>
}

export interface CreateAdminGiftBoxRequestInput extends AdminGiftBoxRequestConfigInput {
  customerId: string
}
