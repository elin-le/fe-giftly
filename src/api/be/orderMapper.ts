import type { Address } from '@/features/addresses/types'
import type { Order, OrderItem, OrderItemComponent } from '@/features/orders/types'
import { mapPayment, type BePayment } from './paymentMapper'

export interface BeAddress {
  id: string
  recipientName: string
  phone: string
  addressLine: string
  ward?: string | null
  district?: string | null
  city?: string | null
  isDefault?: boolean
  provinceCode?: string | null
  provinceName?: string | null
  communeCode?: string | null
  communeName?: string | null
}
export interface BeOrderItem {
  id: string
  productVariantId?: string | null
  productId?: string | null
  giftBoxConfigId?: string | null
  productName?: string | null
  itemName?: string
  itemNameSnapshot?: string
  sku?: string | null
  skuSnapshot?: string | null
  variantSnapshot?: Record<string, string> | null
  unitPrice: number
  quantity: number
  subtotal: number
  returnPolicySnapshot?: OrderItem['returnPolicySnapshot']
  advancePaymentPercentSnapshot?: number | null
  isPerishableSnapshot?: boolean | null
  shelfLifeHoursSnapshot?: number | null
  requiredAdvanceAmount?: number | null
  components?: Array<Partial<OrderItemComponent> & {
    id: string
    productName?: string | null
    productNameSnapshot?: string | null
    sku?: string | null
    itemName?: string | null
  }>
}
export interface BeOrder {
  id: string
  orderNumber: string
  userId?: string
  userEmail?: string
  userFullName?: string
  subtotal: number
  shippingFee: number
  totalAmount: number
  requiredAdvanceAmount?: number | null
  status: Order['status']
  orderedAt: string
  address: BeAddress
  items?: BeOrderItem[]
  payments?: BePayment[]
}

export const mapAddress = (raw: BeAddress): Address => ({
  id: raw.id,
  recipientName: raw.recipientName,
  phone: raw.phone,
  addressLine: raw.addressLine,
  ward: raw.ward ?? null,
  district: raw.district ?? null,
  city: raw.city ?? null,
  isDefault: raw.isDefault ?? false,
  provinceCode: raw.provinceCode ?? null,
  provinceName: raw.provinceName ?? null,
  communeCode: raw.communeCode ?? null,
  communeName: raw.communeName ?? null,
})

const snapshotName = (...values: Array<string | null | undefined>): string =>
  values.find((value) => typeof value === 'string' && value.trim().length > 0) ?? 'Sản phẩm'

const mapComponent = (raw: NonNullable<BeOrderItem['components']>[number]): OrderItemComponent => ({
  id: raw.id,
  productVariantId: raw.productVariantId ?? null,
  productId: raw.productId ?? null,
  componentRole: raw.componentRole ?? null,
  productNameSnapshot: snapshotName(raw.productNameSnapshot, raw.productName, raw.itemName),
  skuSnapshot: raw.skuSnapshot ?? raw.sku ?? null,
  variantSnapshot: raw.variantSnapshot ?? null,
  quantity: raw.quantity ?? 1,
  unitPrice: raw.unitPrice ?? 0,
  isComplimentary: raw.isComplimentary ?? false,
  messageText: raw.messageText ?? null,
  messageRenderingMethod: raw.messageRenderingMethod ?? null,
  returnPolicySnapshot: raw.returnPolicySnapshot ?? null,
  advancePaymentPercentSnapshot: raw.advancePaymentPercentSnapshot ?? null,
  isPerishableSnapshot: raw.isPerishableSnapshot ?? null,
  shelfLifeHoursSnapshot: raw.shelfLifeHoursSnapshot ?? null,
})

const mapItem = (raw: BeOrderItem): OrderItem => ({
  id: raw.id,
  productVariantId: raw.productVariantId ?? null,
  productId: raw.productId ?? null,
  giftBoxConfigId: raw.giftBoxConfigId ?? null,
  itemNameSnapshot: snapshotName(raw.itemNameSnapshot, raw.itemName, raw.productName),
  skuSnapshot: raw.skuSnapshot ?? raw.sku ?? null,
  variantSnapshot: raw.variantSnapshot ?? null,
  unitPrice: raw.unitPrice,
  quantity: raw.quantity,
  subtotal: raw.subtotal,
  returnPolicySnapshot: raw.returnPolicySnapshot ?? null,
  advancePaymentPercentSnapshot: raw.advancePaymentPercentSnapshot ?? null,
  isPerishableSnapshot: raw.isPerishableSnapshot ?? null,
  shelfLifeHoursSnapshot: raw.shelfLifeHoursSnapshot ?? null,
  requiredAdvanceAmount: raw.requiredAdvanceAmount ?? null,
  components: (raw.components ?? []).map(mapComponent),
})

/**
 * `owner` điền thông tin khách cho API "đơn của tôi" (BE chỉ trả userId/email ở API admin).
 * Dữ liệu thanh toán có thể đi kèm order response; customer endpoint vẫn bổ sung qua `/payments/order/:id`.
 */
export function mapOrder(raw: BeOrder, owner?: { id: string; fullName: string; email: string }): Order {
  return {
    id: raw.id,
    userId: raw.userId ?? owner?.id ?? '',
    customer: {
      id: raw.userId ?? owner?.id ?? '',
      fullName: raw.userFullName ?? owner?.fullName ?? '',
      email: raw.userEmail ?? owner?.email ?? '',
    },
    address: mapAddress(raw.address),
    orderNumber: raw.orderNumber,
    subtotal: raw.subtotal,
    shippingFee: raw.shippingFee,
    totalAmount: raw.totalAmount,
    requiredAdvanceAmount: raw.requiredAdvanceAmount ?? null,
    status: raw.status,
    orderedAt: raw.orderedAt,
    items: (raw.items ?? []).map(mapItem),
    payments: (raw.payments ?? []).map(mapPayment),
  }
}
