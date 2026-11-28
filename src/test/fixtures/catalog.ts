import { getVariantLabel } from '@/features/products/productRules'
import type { Product, ProductVariant } from '@/features/products/types'
import { seedProducts, seedReviews } from './seedData'

export interface VariantRef {
  product: Product
  variant: ProductVariant
}

export function findVariantRef(products: readonly Product[], variantId: unknown): VariantRef | undefined {
  for (const product of products) {
    const variant = product.variants.find((candidate) => candidate.id === variantId)
    if (variant) return { product, variant }
  }
  return undefined
}

/** "Tên sản phẩm (Hồng phấn · M)" dùng trong thông báo lỗi. */
export function describeVariant({ product, variant }: VariantRef): string {
  const label = getVariantLabel(product, variant)
  return label ? `${product.name} (${label})` : product.name
}

/**
 * Sản phẩm mẫu dùng trong test: điền tên/giá/tồn kho cho thành phần và tuỳ chọn của set (suy ra từ biến thể gốc,
 * nên luôn khớp tồn kho hiện tại) và điểm đánh giá trung bình gộp mọi biến thể.
 */
export function resolveProducts(): Product[] {
  const db = { products: structuredClone(seedProducts), reviews: structuredClone(seedReviews) }
  const label = (ref: VariantRef) => getVariantLabel(ref.product, ref.variant)

  return db.products.map((product) => {
    const reviews = db.reviews.filter((review) => review.productId === product.id)
    const ratingAverage = reviews.length === 0 ? null : Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10

    const variants = product.variants.map((variant) => {
      if (!variant.bundle) return variant
      const components = variant.bundle.components.flatMap((component) => {
        const ref = findVariantRef(db.products, component.variantId)
        return ref ? [{ ...component, productId: ref.product.id, productName: ref.product.name, optionLabel: label(ref), policy: ref.variant.policy }] : []
      })
      const optionGroups = variant.bundle.optionGroups.map((group) => ({
        ...group,
        options: group.options.flatMap((option) => {
          const ref = findVariantRef(db.products, option.variantId)
          if (!ref) return []
          const price = option.pricingMode === 'FREE' ? 0 : option.pricingMode === 'FIXED_PRICE' ? (option.fixedPrice ?? 0) : ref.variant.price
          return [{
            ...option, productId: ref.product.id, productName: ref.product.name, optionLabel: label(ref),
            productType: ref.product.productType, price, stockQuantity: ref.variant.stockQuantity, policy: ref.variant.policy,
          }]
        }),
      }))
      return { ...variant, bundle: { components, optionGroups } }
    })
    return { ...product, variants, ratingAverage, reviewCount: reviews.length }
  })
}
