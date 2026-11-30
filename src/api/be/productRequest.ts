import type { BundleComponentInput, BundleOptionGroupInput, ImageInput, OptionInput, ProductInput, VariantInput } from '@/features/products/types'

const lower = (unit: string): string => unit.toLowerCase()

const imageBodies = (images: ImageInput[]) =>
  images.map(({ imageUrl, secureUrl, publicId, isThumbnail }, displayOrder) => ({ imageUrl, secureUrl, publicId, isPrimary: isThumbnail, displayOrder }))

function variantBody(variant: VariantInput, images: ImageInput[]) {
  const { dimensions: d, weight: w, policy: p, giftBoxDetail: box } = variant
  return {
    sku: variant.sku,
    price: variant.price,
    ...(variant.costPrice !== undefined && { costPrice: variant.costPrice }),
    stockQuantity: variant.stockQuantity,
    status: variant.status,
    length: d?.length ?? null,
    width: d?.width ?? null,
    height: d?.height ?? null,
    dimensionUnit: d ? lower(d.unit) : null,
    weight: w?.value ?? null,
    weightUnit: w ? lower(w.unit) : null,
    optionValueIds: variant.optionValueIds,
    giftBoxDetail: box
      ? {
          innerLength: box.inner?.length ?? null, innerWidth: box.inner?.width ?? null, innerHeight: box.inner?.height ?? null,
          dimensionUnit: box.inner ? lower(box.inner.unit) : null,
          maxWeight: box.maxWeight?.value ?? null, weightUnit: box.maxWeight ? lower(box.maxWeight.unit) : null,
        }
      : null,
    variantPolicy: p ? { isPerishable: p.isPerishable, isBulky: p.isBulky, shelfLifeHours: p.shelfLifeHours, returnPolicy: p.returnPolicy, advancePaymentPercent: p.advancePaymentPercent } : null,
    images: imageBodies(images),
  }
}

const variantImages = (variant: VariantInput, images: ImageInput[]) =>
  images.filter((image) => variant.id !== undefined && image.productVariantId === variant.id)

/**
 * Body `POST` / `PUT /admin/products`: thông tin chung + biến thể + ảnh chung (`commonImages`).
 * Giá trị tuỳ chọn chưa tồn tại lúc này (tạo sau, xem productSync) nên không gửi `optionValueIds`;
 * biến thể đã có gửi kèm `id` để BE cập nhật, biến thể mới không có `id` để BE tạo.
 */
export function toProductBody(input: ProductInput) {
  const shared = input.images.filter((image) => image.productVariantId === null)
  return {
    categoryId: input.categoryId, name: input.name, description: input.description, productType: input.productType,
    customComponentType: input.customComponentType,
    status: input.status, isCustomBoxEligible: input.isCustomBoxEligible,
    commonImages: imageBodies(shared),
    variants: input.variants.map((variant) => {
      const { optionValueIds: _omit, ...body } = variantBody(variant, variantImages(variant, input.images))
      return variant.id ? { id: variant.id, ...body } : body
    }),
  }
}

/** Body tạo/sửa một nhóm tuỳ chọn; `displayOrder` là vị trí trong form. */
export const toOptionBody = (option: OptionInput, displayOrder: number) => ({
  name: option.name,
  displayOrder,
  values: option.values.map((value) => ({ value: value.value, colorHex: value.colorHex, priceAdjustment: value.priceAdjustment })),
})

export const toComponentBody = (bundleVariantId: string, component: BundleComponentInput) => ({
  bundleVariantId,
  componentVariantId: component.componentVariantId,
  componentRole: component.componentRole,
  quantity: component.quantity,
  isRequired: component.isRequired,
})

export const toOptionGroupBody = (bundleVariantId: string, group: BundleOptionGroupInput, displayOrder: number) => ({
  bundleVariantId,
  name: group.name,
  groupType: group.groupType,
  selectionType: group.selectionType,
  minSelections: group.minSelections,
  maxSelections: group.maxSelections,
  isRequired: group.isRequired,
  displayOrder,
  options: group.options.map(({ productVariantId, pricingMode, fixedPrice }) => ({ productVariantId, pricingMode, fixedPrice })),
})
