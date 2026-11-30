import type { Category, CustomComponentType, Dimensions, DimensionUnit, Product, ProductImage, ProductVariant, Weight, WeightUnit } from '@/features/products/types'

/** DTO sản phẩm của BE (xem API_DOCUMENTATION 5.2). Mọi trường đều được đọc phòng thủ vì admin API trả entity thô. */
export interface BeImage {
  id: string
  imageUrl?: string
  secureUrl?: string
  publicId?: string
  isPrimary?: boolean
  displayOrder?: number
}
export interface BeVariant {
  id: string
  sku: string
  price: number
  costPrice?: number | null
  /** Giá cuối = giá gốc + điều chỉnh của các giá trị tuỳ chọn (BE v1.6); danh sách có thể chưa trả. */
  finalPrice?: number | null
  stockQuantity: number
  status: ProductVariantStatus
  length?: number | null
  width?: number | null
  height?: number | null
  dimensionUnit?: string | null
  weight?: number | null
  weightUnit?: string | null
  images?: BeImage[]
  /** BE v1.2: giá trị tuỳ chọn (màu/kích cỡ) gắn với biến thể. Tên trường id chưa được tài liệu hoá nên đọc phòng thủ. */
  optionValues?: BeVariantOptionValue[]
}
export interface BeVariantOptionValue {
  id?: string
  optionValueId?: string
  valueId?: string
}
type ProductVariantStatus = ProductVariant['status']
export interface BeProduct {
  id: string
  name: string
  description?: string | null
  productType: Product['productType']
  customComponentType?: CustomComponentType | null
  status: Product['status']
  isCustomBoxEligible?: boolean
  category?: Category | null
  categoryId?: string
  images?: BeImage[]
  variants?: BeVariant[]
  averageRating?: number | null
  reviewCount?: number
}

const toImage = (image: BeImage, productVariantId: string | null): ProductImage => ({
  id: image.id,
  imageUrl: image.imageUrl ?? image.secureUrl ?? '',
  secureUrl: image.secureUrl ?? image.imageUrl ?? '',
  publicId: image.publicId ?? '',
  isThumbnail: image.isPrimary === true,
  productVariantId,
})

const byOrder = (a: BeImage, b: BeImage): number => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)

export function toDimensionUnit(unit: string | null | undefined): DimensionUnit | null {
  switch (unit?.toUpperCase()) {
    case 'MM':
      return 'MM'
    case 'CM':
      return 'CM'
    case 'M':
      return 'M'
    case 'INCH':
      return 'INCH'
    default:
      return null
  }
}

export function toWeightUnit(unit: string | null | undefined): WeightUnit | null {
  switch (unit?.toUpperCase()) {
    case 'G':
      return 'G'
    case 'KG':
      return 'KG'
    default:
      return null
  }
}

const mapDimensions = (variant: BeVariant): Dimensions | null => {
  const unit = toDimensionUnit(variant.dimensionUnit)
  const values = [variant.length, variant.width, variant.height]
  if (!unit || values.some((value) => typeof value !== 'number' || !Number.isFinite(value))) return null
  const [length, width, height] = values
  if (length === null || length === undefined || width === null || width === undefined || height === null || height === undefined) return null
  return { length, width, height, unit }
}

const mapWeight = (variant: BeVariant): Weight | null => {
  const unit = toWeightUnit(variant.weightUnit)
  return unit && typeof variant.weight === 'number' && Number.isFinite(variant.weight)
    ? { value: variant.weight, unit }
    : null
}

/**
 * `images` của sản phẩm là ảnh chung (BE v1.2). Options của sản phẩm lấy ở `enrichDetail` (`GET /products/{id}/options`).
 * Dữ liệu variant tuỳ chọn được map khi BE trả về; chính sách, bundle và chi tiết hộp được bổ sung qua API riêng.
 */
export function mapProduct(raw: BeProduct): Product {
  const variants = raw.variants ?? []
  return {
    id: raw.id,
    categoryId: raw.category?.id ?? raw.categoryId ?? '',
    name: raw.name,
    description: raw.description ?? null,
    productType: raw.productType,
    customComponentType: raw.customComponentType ?? null,
    status: raw.status,
    isCustomBoxEligible: raw.isCustomBoxEligible ?? false,
    images: [
      ...[...(raw.images ?? [])].sort(byOrder).map((image) => toImage(image, null)),
      ...variants.flatMap((variant) => (variant.images ?? []).map((image) => toImage(image, variant.id))),
    ],
    options: [],
    variants: variants.map((variant) => ({
      id: variant.id,
      productId: raw.id,
      sku: variant.sku,
      price: variant.finalPrice ?? variant.price,
      basePrice: variant.price,
      costPrice: variant.costPrice ?? null,
      stockQuantity: variant.stockQuantity,
      status: variant.status,
      dimensions: mapDimensions(variant),
      weight: mapWeight(variant),
      optionValueIds: (variant.optionValues ?? []).flatMap((value) => {
        const id = value.optionValueId ?? value.valueId ?? value.id
        return id ? [id] : []
      }),
      policy: null,
      giftBoxDetail: null,
      bundle: null,
    })),
    ratingAverage: raw.averageRating ?? null,
    reviewCount: raw.reviewCount ?? 0,
  }
}
