import type { AdminReview } from '@/features/admin/management/types'
import type { Review } from '@/features/orders/types'

export interface BeReview {
  id: string
  userId?: string
  userEmail?: string
  product?: { id: string; name: string; thumbnailUrl?: string | null } | null
  productId?: string
  productVariantId?: string | null
  rating: number
  title?: string | null
  comment?: string | null
  imageUrls?: string[] | null
  images?: Array<{ secureUrl?: string | null }> | null
  createdAt: string
}

/** BE chỉ trả email, không có tên: hiển thị phần trước `@` để không lộ email đầy đủ ra trang công khai. */
const displayName = (email: string | undefined): string => email?.split('@')[0] || 'Khách hàng'

export const mapReview = (raw: BeReview, fallbackProductId?: string): Review => ({
  id: raw.id,
  userId: raw.userId ?? null,
  userName: displayName(raw.userEmail),
  productId: raw.product?.id ?? raw.productId ?? fallbackProductId ?? '',
  productVariantId: raw.productVariantId ?? null,
  // BE chưa trả review gắn với dòng đơn / thành phần.
  orderItemId: null,
  orderItemComponentId: null,
  rating: raw.rating,
  title: raw.title ?? null,
  comment: raw.comment ?? null,
  imageUrls: raw.imageUrls ?? raw.images?.flatMap((image) => (image.secureUrl ? [image.secureUrl] : [])) ?? [],
  createdAt: raw.createdAt,
})

export const mapAdminReview = (raw: BeReview): AdminReview => ({ ...mapReview(raw), productName: raw.product?.name ?? 'Sản phẩm' })
