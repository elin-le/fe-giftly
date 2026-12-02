import type { Product } from '@/features/products/types'
import { getVariantLabel } from '@/features/products/productRules'
import type { GiftBoxVariantOption } from './GiftBoxVariantRow'
import { getImage } from './productMedia'

export interface ProductVariantOption extends GiftBoxVariantOption {
  productType: Product['productType']
}

export function getRequestVariantOptions(products: Product[]): ProductVariantOption[] {
  return products.flatMap((product) => product.variants.map((variant) => {
    const variantLabel = getVariantLabel(product, variant)
    return {
      id: variant.id,
      productType: product.productType,
      label: `${product.name} · ${variantLabel ?? variant.sku}`,
      // tìm được cả theo tên sản phẩm, nhãn biến thể lẫn SKU
      searchText: [product.name, variantLabel, variant.sku].filter(Boolean).join(' '),
      imageUrl: getImage(variant) ?? getImage(product),
    }
  }))
}