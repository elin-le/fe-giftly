import type { Cart, CartItem } from '@/features/cart/types'
import type { VariantEntry } from './catalogIndex'

export interface BeCartItem {
  id: string
  productVariantId: string
  productName: string
  price: number
  thumbnailUrl?: string | null
  quantity: number
}
export interface BeCart {
  id: string
  items?: BeCartItem[]
  subtotal: number
  totalItems?: number
}

/** Khi chưa tra được biến thể (danh mục chưa tải), không giới hạn số lượng ở FE; BE vẫn kiểm tra tồn kho. */
const UNKNOWN_STOCK = 9_999

function toItem(raw: BeCartItem, entry: VariantEntry | undefined): CartItem {
  return {
    id: raw.id,
    quantity: raw.quantity,
    unitPrice: raw.price,
    subtotal: raw.price * raw.quantity,
    // BE chưa có chính sách đổi trả / đặt cọc cho dòng giỏ.
    returnPolicy: 'NO_RETURN',
    advancePaymentPercent: 0,
    advanceAmount: 0,
    variant: {
      id: raw.productVariantId,
      productId: entry?.product.id ?? '',
      productName: raw.productName,
      sku: entry?.variant.sku ?? '',
      optionLabel: null,
      imageUrl: raw.thumbnailUrl ?? null,
      stockQuantity: entry?.variant.stockQuantity ?? UNKNOWN_STOCK,
      isGiftSet: entry?.product.productType === 'READY_MADE_GIFT_SET',
      productType: entry?.product.productType ?? 'REGULAR',
    },
    selections: [],
  }
}

/** Giỏ BE không có phí ship/đặt cọc: `shippingFee` = 0 (phí thật chỉ có sau khi tạo đơn). */
export function mapCart(raw: BeCart, index: Map<string, VariantEntry>): Cart {
  return {
    id: raw.id,
    updatedAt: null,
    items: (raw.items ?? []).map((item) => toItem(item, index.get(item.productVariantId))),
    subtotal: raw.subtotal,
    shippingFee: 0,
    totalAmount: raw.subtotal,
    requiredAdvanceAmount: 0,
  }
}
