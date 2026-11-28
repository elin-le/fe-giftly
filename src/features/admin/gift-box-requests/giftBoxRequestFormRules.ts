import type { Product } from '@/features/products/types'
import { getVariantLabel } from '@/features/products/productRules'
import type { GiftBoxVariantOption } from './GiftBoxVariantRow'

export interface ProductVariantOption extends GiftBoxVariantOption {
  productType: Product['productType']
}

export function getRequestVariantOptions(products: Product[]): ProductVariantOption[] {
  return products.flatMap((product) => product.variants.map((variant) => ({
    id: variant.id,
    productType: product.productType,
    label: `${product.name} · ${getVariantLabel(product, variant) ?? variant.sku}`,
  })))
}
