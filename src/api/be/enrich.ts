import type { Product, ProductOption, ProductVariant, VariantPolicy } from '@/features/products/types'
import { indexVariants } from './catalogIndex'
import type { Ctx } from './http'
import { mapBoxDetail, mapBundle, mapPolicy, type BeBoxDetail, type BeComponent, type BeOptionGroup, type BePolicy } from './bundleMapper'

const soft = <T>(promise: Promise<T>): Promise<T | null> => promise.catch(() => null)
const get = <T>(ctx: Ctx, variantId: string, path: string) => soft(ctx.call<T>({ method: 'get', url: `/bundles/variants/${variantId}/${path}` }))

/** Chi tiết hộp (lòng hộp, tải trọng) cho biến thể READY_MADE_GIFT_BOX — cần cho Gift Box Builder. Lỗi từng biến thể được bỏ qua. */
export async function enrichGiftBoxes(ctx: Ctx, products: Product[]): Promise<Product[]> {
  return Promise.all(
    products.map(async (product) => {
      if (product.productType !== 'READY_MADE_GIFT_BOX') return product
      const variants = await Promise.all(
        product.variants.map(async (variant): Promise<ProductVariant> => {
          const detail = await get<BeBoxDetail>(ctx, variant.id, 'gift-box-detail')
          return detail ? { ...variant, giftBoxDetail: mapBoxDetail(detail) } : variant
        }),
      )
      return { ...product, variants }
    }),
  )
}

/** Trang chi tiết: thêm chính sách từng biến thể, bundle của set quà và chi tiết hộp. */
export async function enrichDetail(ctx: Ctx, product: Product, all: Product[]): Promise<Product> {
  const index = indexVariants(all)
  const policies = new Map<string, VariantPolicy>()
  const fetchPolicy = async (variantId: string) => {
    const raw = await get<BePolicy>(ctx, variantId, 'policy')
    if (raw) policies.set(variantId, mapPolicy(raw))
  }
  const options = await soft(ctx.call<ProductOption[]>({ method: 'get', url: `/products/${product.id}/options` }))
  const variants = await Promise.all(
    product.variants.map(async (variant): Promise<ProductVariant> => {
      const [components, groups, box] = await Promise.all([
        product.productType === 'READY_MADE_GIFT_SET' ? get<BeComponent[]>(ctx, variant.id, 'components') : null,
        product.productType === 'READY_MADE_GIFT_SET' ? get<BeOptionGroup[]>(ctx, variant.id, 'option-groups') : null,
        product.productType === 'READY_MADE_GIFT_BOX' ? get<BeBoxDetail>(ctx, variant.id, 'gift-box-detail') : null,
        fetchPolicy(variant.id),
      ])
      for (const c of components ?? []) await fetchPolicy(c.componentVariantId)
      for (const o of (groups ?? []).flatMap((g) => g.options)) await fetchPolicy(o.productVariantId)
      return {
        ...variant,
        policy: policies.get(variant.id) ?? null,
        giftBoxDetail: box ? mapBoxDetail(box) : null,
        bundle: components || groups ? mapBundle(components ?? [], groups ?? [], index, policies) : null,
      }
    }),
  )
  return { ...product, options: (options ?? []).map((option) => ({ ...option, displayOrder: option.displayOrder ?? null, values: option.values.map((value) => ({ ...value, colorHex: value.colorHex ?? null, priceAdjustment: value.priceAdjustment ?? 0 })) })), variants }
}
