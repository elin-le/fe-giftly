import type { Product, ProductImage, ProductVariant } from './types'

/** Biến thể mua được: đang bán và còn hàng. */
export const isVariantPurchasable = (variant: Pick<ProductVariant, 'status' | 'stockQuantity'>): boolean =>
  variant.status === 'AVAILABLE' && variant.stockQuantity > 0

/** Sản phẩm mua được khi đang bán và có ít nhất một biến thể mua được. */
export const isPurchasable = (product: Pick<Product, 'status' | 'variants'>): boolean =>
  product.status === 'AVAILABLE' && product.variants.some(isVariantPurchasable)

/** Cửa hàng ẩn sản phẩm đã ngừng bán; hết hàng vẫn hiển thị (nhưng không mua được). */
export const isVisibleInStore = (product: Pick<Product, 'status'>): boolean => product.status !== 'DISCONTINUED'

/** Khoảng giá của các biến thể còn bán (nếu không còn biến thể nào thì tính trên tất cả); null khi chưa có biến thể. */
export function getPriceRange(product: Pick<Product, 'variants'>): { min: number; max: number } | null {
  const active = product.variants.filter((variant) => variant.status !== 'DISCONTINUED')
  const pool = active.length > 0 ? active : product.variants
  if (pool.length === 0) return null
  const prices = pool.map((variant) => variant.price)
  return { min: Math.min(...prices), max: Math.max(...prices) }
}

export const getTotalStock = (product: Pick<Product, 'variants'>): number =>
  product.variants.reduce((sum, variant) => sum + (variant.status === 'AVAILABLE' ? variant.stockQuantity : 0), 0)

const sortedOptions = (product: Pick<Product, 'options'>) =>
  [...product.options].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))

/** "Hồng phấn · M": giá trị tùy chọn của biến thể theo thứ tự hiển thị; null nếu sản phẩm không có tuỳ chọn. */
export function getVariantLabel(product: Pick<Product, 'options'>, variant: Pick<ProductVariant, 'optionValueIds'>): string | null {
  const labels = sortedOptions(product).flatMap((option) => {
    const value = option.values.find((candidate) => variant.optionValueIds.includes(candidate.id))
    return value ? [value.value] : []
  })
  return labels.length > 0 ? labels.join(' · ') : null
}

/** Map tên tùy chọn → giá trị, dùng làm snapshot (`variant_snapshot`). */
export function getVariantAttributes(product: Pick<Product, 'options'>, variant: Pick<ProductVariant, 'optionValueIds'>): Record<string, string> {
  const attributes: Record<string, string> = {}
  for (const option of sortedOptions(product)) {
    const value = option.values.find((candidate) => variant.optionValueIds.includes(candidate.id))
    if (value) attributes[option.name] = value.value
  }
  return attributes
}

/** Biến thể chọn sẵn khi mở trang chi tiết: biến thể mua được đầu tiên (nếu không có thì biến thể đầu tiên). */
export const getDefaultVariant = (product: Pick<Product, 'variants'>): ProductVariant | undefined =>
  product.variants.find(isVariantPurchasable) ?? product.variants[0]

/** Hết hàng hoàn toàn: không có biến thể nào mua được (hoặc sản phẩm không còn bán). */
export const isSoldOut = (product: Pick<Product, 'status' | 'variants'>): boolean => !isPurchasable(product)

/** Thêm thẳng vào giỏ từ thẻ sản phẩm được khi chỉ có một biến thể và không có nhóm tuỳ chọn bundle. */
export function isSimpleProduct(product: Pick<Product, 'variants'>): boolean {
  const [only] = product.variants
  return product.variants.length === 1 && !!only && (only.bundle?.optionGroups.length ?? 0) === 0
}

/** URL ảnh đại diện: ảnh đánh dấu thumbnail, nếu không có thì ảnh đầu tiên. */
export function getThumbnailUrl(product: Pick<Product, 'images'>, variantId?: string): string | undefined {
  const variantImages = variantId ? product.images.filter((image) => image.productVariantId === variantId) : []
  const commonImages = product.images.filter((image) => image.productVariantId === null)
  const images = variantImages.length > 0 ? variantImages : commonImages.length > 0 ? commonImages : product.images
  const image = images.find((candidate) => candidate.isThumbnail) ?? images[0]
  return image ? image.secureUrl || image.imageUrl : undefined
}

const imageUrlOf = (image: ProductImage): string => image.secureUrl || image.imageUrl

/** Toàn bộ ảnh để xem: ảnh đại diện trước, rồi ảnh chung, rồi ảnh riêng từng biến thể; bỏ ảnh trùng URL và ảnh rỗng. */
export function getGalleryImages(product: Pick<Product, 'images'>): ProductImage[] {
  const rank = (image: ProductImage) => (image.isThumbnail ? 0 : image.productVariantId === null ? 1 : 2)
  const seen = new Set<string>()
  return [...product.images]
    .sort((a, b) => rank(a) - rank(b))
    .filter((image) => {
      const url = imageUrlOf(image)
      if (!url || seen.has(url)) return false
      seen.add(url)
      return true
    })
}
