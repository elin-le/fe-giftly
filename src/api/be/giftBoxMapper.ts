import type { CapacityEstimate, GiftBoxLine, GiftBoxPayload, GiftBoxView } from '@/features/gift-builder/types'
import type { CustomComponentType } from '@/features/products/types'
import { getThumbnailUrl, getVariantLabel } from '@/features/products/productRules'
import type { VariantEntry } from './catalogIndex'

export interface BeGiftBox {
  id: string
  boxProduct: {
    variantId: string
    name: string
    price: number
    images?: Array<{ imageUrl?: string; secureUrl?: string; isPrimary?: boolean }>
  }
  components?: Array<{
    variantId: string
    componentType: CustomComponentType
    name: string
    price: number
    messageText?: string | null
    messageRenderingMethod?: GiftBoxLine['messageRenderingMethod']
  }>
  items: Array<{
    id: string
    variantId: string
    name?: string
    productName?: string
    sku: string
    price: number
    quantity: number
    subtotal: number
    images?: Array<{ imageUrl?: string; secureUrl?: string; isPrimary?: boolean }>
  }>
  totalPrice: number
  capacityEstimate?: CapacityEstimate | null
}

/** Chia món quà và thành phần đóng gói theo productType; giá và SKU do BE tra theo variant. */
export function toBeGiftBoxBody(payload: GiftBoxPayload, variants: Map<string, VariantEntry>) {
  const items = payload.items.map((item) => {
    const entry = variants.get(item.productVariantId)
    if (!entry) throw new Error(`Không tìm thấy biến thể ${item.productVariantId} trong danh mục.`)
    return { item, productType: entry.product.productType }
  })

  return {
    boxVariantId: payload.boxVariantId,
    components: items
      .filter(({ productType }) => productType !== 'REGULAR')
      .map(({ item }) => ({
        productVariantId: item.productVariantId,
        ...(item.messageText && { messageText: item.messageText, messageRenderingMethod: item.messageRenderingMethod }),
      })),
    items: items
      .filter(({ productType }) => productType === 'REGULAR')
      .map(({ item }) => ({ productVariantId: item.productVariantId, quantity: item.quantity })),
  }
}

function line(
  variantId: string,
  productName: string,
  price: number,
  quantity: number,
  role: GiftBoxLine['role'],
  entry: VariantEntry | undefined,
  id?: string,
  images?: Array<{ imageUrl?: string; secureUrl?: string; isPrimary?: boolean }>,
  componentType?: CustomComponentType,
): GiftBoxLine {
  const image = images?.find((candidate) => candidate.isPrimary) ?? images?.[0]
  return {
    ...(id && { id }),
    ...(componentType && { componentType }),
    variantId,
    productId: entry?.product.id ?? '',
    productName,
    optionLabel: entry ? getVariantLabel(entry.product, entry.variant) : null,
    productType: entry?.product.productType ?? (role === 'BOX' ? 'READY_MADE_GIFT_BOX' : 'REGULAR'),
    role,
    listPrice: price,
    unitPrice: price,
    isComplimentary: false,
    quantity,
    messageText: null,
    messageRenderingMethod: null,
    stockQuantity: entry?.variant.stockQuantity ?? quantity,
    imageUrl: image?.secureUrl ?? image?.imageUrl ?? (entry ? getThumbnailUrl(entry.product, variantId) ?? null : null),
    dimensions: entry?.variant.dimensions ?? null,
    weight: entry?.variant.weight ?? null,
    policy: entry?.variant.policy ?? null,
    giftBoxDetail: entry?.variant.giftBoxDetail ?? null,
  }
}

/** Review remains provisional; capacity estimate is passed through from the backend without local recalculation. */
export function mapGiftBox(raw: BeGiftBox, index: Map<string, VariantEntry>): GiftBoxView {
  const { boxProduct } = raw
  const components = (raw.components ?? []).map((component) => {
    const isCard = component.componentType === 'GREETING_CARD'
    return {
      ...line(
        component.variantId,
        component.name,
        component.price,
        1,
        isCard ? 'GREETING_CARD' : 'ACCESSORY',
        index.get(component.variantId),
        undefined,
        undefined,
        component.componentType,
      ),
      messageText: component.messageText ?? null,
      messageRenderingMethod: component.messageRenderingMethod ?? null,
    }
  })
  return {
    id: raw.id,
    box: line(boxProduct.variantId, boxProduct.name, boxProduct.price, 1, 'BOX', index.get(boxProduct.variantId), undefined, boxProduct.images),
    items: [
      ...raw.items.map((item) =>
        line(item.variantId, item.productName ?? item.name ?? '', item.price, item.quantity, 'PRODUCT', index.get(item.variantId), item.id, item.images),
      ),
      ...components,
    ],
    price: raw.totalPrice,
    returnPolicy: 'NO_RETURN',
    advancePaymentPercent: 0,
    reviewStatus: 'APPROVED',
    reviewNote: null,
    capacityRatio: null,
    requiresReview: false,
    overflowPercent: 0,
    capacityEstimate: raw.capacityEstimate ?? null,
  }
}
