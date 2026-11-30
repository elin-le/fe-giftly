import type { Bundle, GiftBoxDetail, VariantPolicy } from '@/features/products/types'
import type { VariantEntry } from './catalogIndex'
import { toDimensionUnit, toWeightUnit } from './productMapper'

/** DTO của `/bundles/variants/{id}/...` (API_DOCUMENTATION 5.12). */
export interface BePolicy {
  isPerishable: boolean
  isBulky?: boolean
  shelfLifeHours: number | null
  returnPolicy: VariantPolicy['returnPolicy']
  advancePaymentPercent: number | null
}
export interface BeBoxDetail {
  innerLength: number
  innerWidth: number
  innerHeight: number
  maxWeight: number | null
  /** BE trả chữ thường ("cm", "kg"). */
  dimensionUnit: string
  weightUnit: string
}
export interface BeComponent {
  id: string
  componentVariantId: string
  componentRole: 'BOX' | 'PRODUCT' | 'ACCESSORY' | 'GREETING_CARD'
  quantity: number
  isRequired: boolean
}
export interface BeOptionGroup {
  id: string
  name: string
  groupType: 'GREETING_CARD' | 'PACKAGING_ACCESSORY' | 'OTHER'
  selectionType: 'SINGLE' | 'MULTIPLE'
  minSelections: number | null
  maxSelections: number | null
  isRequired: boolean
  displayOrder: number | null
  options: Array<{ id: string; productVariantId: string; pricingMode: 'FREE' | 'PRODUCT_PRICE' | 'FIXED_PRICE'; fixedPrice: number | null }>
}

export const mapPolicy = (raw: BePolicy): VariantPolicy => ({
  isPerishable: raw.isPerishable,
  isBulky: raw.isBulky ?? false,
  shelfLifeHours: raw.shelfLifeHours,
  returnPolicy: raw.returnPolicy,
  advancePaymentPercent: raw.advancePaymentPercent,
})

export const mapBoxDetail = (raw: BeBoxDetail): GiftBoxDetail => {
  const dimensionUnit = toDimensionUnit(raw.dimensionUnit)
  const weightUnit = toWeightUnit(raw.weightUnit)
  return {
    inner: dimensionUnit
      ? { length: raw.innerLength, width: raw.innerWidth, height: raw.innerHeight, unit: dimensionUnit }
      : null,
    maxWeight: raw.maxWeight === null || !weightUnit ? null : { value: raw.maxWeight, unit: weightUnit },
  }
}

const label = (entry: VariantEntry | undefined) => ({ productId: entry?.product.id ?? '', productName: entry?.product.name ?? '', optionLabel: null })

export function mapBundle(components: BeComponent[], groups: BeOptionGroup[], index: Map<string, VariantEntry>, policies: Map<string, VariantPolicy>): Bundle {
  return {
    components: components.map((c) => ({
      id: c.id, variantId: c.componentVariantId, ...label(index.get(c.componentVariantId)),
      componentRole: c.componentRole, quantity: c.quantity, isRequired: c.isRequired, policy: policies.get(c.componentVariantId) ?? null,
    })),
    optionGroups: groups.map((g) => ({
      id: g.id, name: g.name, displayOrder: g.displayOrder, groupType: g.groupType, selectionType: g.selectionType,
      minSelections: g.minSelections, maxSelections: g.maxSelections, isRequired: g.isRequired,
      options: g.options.map((o) => {
        const entry = index.get(o.productVariantId)
        const price = o.pricingMode === 'FREE' ? 0 : o.pricingMode === 'FIXED_PRICE' ? (o.fixedPrice ?? 0) : (entry?.variant.price ?? 0)
        return {
          id: o.id, variantId: o.productVariantId, ...label(entry), productType: entry?.product.productType ?? 'REGULAR',
          pricingMode: o.pricingMode, fixedPrice: o.fixedPrice, price, stockQuantity: entry?.variant.stockQuantity ?? 0,
          policy: policies.get(o.productVariantId) ?? null,
        }
      }),
    })),
  }
}

