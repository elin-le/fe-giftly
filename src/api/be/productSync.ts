import type { Bundle, BundleInput, OptionInput, Product, ProductInput, ProductOption } from '@/features/products/types'
import { ApiError, toApiError } from '../errors'
import type { Ctx } from './http'
import type { BeProduct } from './productMapper'
import { toComponentBody, toOptionBody, toOptionGroupBody, toProductBody } from './productRequest'

/**
 * Lưu sản phẩm gồm nhiều API của BE (không có API "lưu tất cả"):
 * sản phẩm + biến thể + ảnh → tuỳ chọn → gắn giá trị tuỳ chọn vào biến thể → bundle của set quà.
 * Mỗi bước gắn nhãn vào lỗi để admin biết lưu dở ở đâu (bước trước đó đã được lưu).
 */

async function step<T>(label: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    const apiError = toApiError(error)
    // 401 giữ nguyên để interceptor làm mới token và gọi lại.
    if (apiError.status === 401) throw error
    throw new ApiError(`Lỗi ở bước "${label}": ${apiError.message}`, apiError.status, apiError.fieldErrors)
  }
}

const norm = (text: string): string => text.trim().toLowerCase()

const optionSignature = (option: Pick<OptionInput, 'name' | 'values'>, order: number): string =>
  JSON.stringify([order, option.name, option.values.map((v) => [v.value, v.colorHex ?? null, v.priceAdjustment])])

const bundleSignature = (bundle: BundleInput | Bundle | null): string => {
  if (!bundle) return ''
  const components = bundle.components.map((c) => ['componentVariantId' in c ? c.componentVariantId : c.variantId, c.componentRole, c.quantity, c.isRequired])
  const groups = bundle.optionGroups.map((g) => [
    g.name, g.groupType, g.selectionType, g.minSelections, g.maxSelections, g.isRequired,
    g.options.map((o) => [('productVariantId' in o ? o.productVariantId : o.variantId), o.pricingMode, o.fixedPrice]),
  ])
  return JSON.stringify([components, groups])
}

/** Đồng bộ nhóm tuỳ chọn rồi trả map id giá trị (id trong form) → id giá trị thật ở BE, ghép theo (tên tuỳ chọn, tên giá trị). */
async function syncOptions(ctx: Ctx, productId: string, input: OptionInput[], existing: ProductOption[]): Promise<Map<string, string>> {
  const byId = new Map(existing.map((option) => [option.id, option]))
  const keptIds = new Set<string>()
  for (const [order, option] of input.entries()) {
    const current = byId.get(option.id)
    if (current) {
      keptIds.add(current.id)
      const same = optionSignature(option, order) === optionSignature(current, current.displayOrder ?? order)
      if (!same) await step(`sửa tuỳ chọn "${option.name}"`, () => ctx.call({ method: 'put', url: `/admin/products/${productId}/options/${current.id}`, data: toOptionBody(option, order) }))
    } else {
      await step(`tạo tuỳ chọn "${option.name}"`, () => ctx.call({ method: 'post', url: `/admin/products/${productId}/options`, data: toOptionBody(option, order) }))
    }
  }
  for (const option of existing.filter((candidate) => !keptIds.has(candidate.id))) {
    await step(`xoá tuỳ chọn "${option.name}"`, () => ctx.call({ method: 'delete', url: `/admin/products/${productId}/options/${option.id}` }))
  }
  if (input.length === 0) return new Map()

  const real = await step('đọc lại tuỳ chọn', () => ctx.call<ProductOption[]>({ method: 'get', url: `/products/${productId}/options` }))
  const map = new Map<string, string>()
  for (const option of input) {
    const target = real.find((candidate) => norm(candidate.name) === norm(option.name))
    for (const value of option.values) {
      const realValue = target?.values.find((candidate) => norm(candidate.value) === norm(value.value))
      if (realValue) map.set(value.id, realValue.id)
    }
  }
  return map
}

async function linkOptionValues(ctx: Ctx, input: ProductInput, realIdBySku: Map<string, string>, valueMap: Map<string, string>, hadOptions: boolean): Promise<void> {
  if (input.options.length === 0 && !hadOptions) return
  for (const variant of input.variants) {
    const variantId = realIdBySku.get(variant.sku)
    if (!variantId) continue
    const optionValueIds = variant.optionValueIds.flatMap((id) => valueMap.get(id) ?? [])
    await step(`gắn tuỳ chọn cho biến thể ${variant.sku}`, () => ctx.call({ method: 'put', url: `/admin/variants/${variantId}`, data: { optionValueIds } }))
  }
}

const componentKey = (c: { componentVariantId: string; isRequired: boolean }) => `${c.componentVariantId}|${c.isRequired}`

/** Thành phần đã có: đổi vai trò/số lượng thì `PUT`; đổi sản phẩm thành phần hoặc `isRequired` (PUT không nhận) thì xoá rồi tạo lại. */
async function syncComponents(ctx: Ctx, variantId: string, input: BundleInput['components'], current: Bundle['components']): Promise<void> {
  const byId = new Map(current.map((component) => [component.id, component]))
  const kept = new Set<string>()
  for (const component of input) {
    const old = component.id ? byId.get(component.id) : undefined
    const body = toComponentBody(variantId, component)
    if (!old) {
      await step('thêm thành phần của set', () => ctx.call({ method: 'post', url: '/admin/bundle/components', data: body }))
    } else if (componentKey({ componentVariantId: old.variantId, isRequired: old.isRequired }) !== componentKey(component)) {
      await step(`thay thành phần "${old.productName}"`, async () => {
        await ctx.call({ method: 'delete', url: `/admin/bundle/components/${old.id}` })
        await ctx.call({ method: 'post', url: '/admin/bundle/components', data: body })
      })
    } else {
      kept.add(old.id)
      if (old.componentRole !== component.componentRole || old.quantity !== component.quantity) {
        await step(`sửa thành phần "${old.productName}"`, () => ctx.call({ method: 'put', url: `/admin/bundle/components/${old.id}`, data: { role: component.componentRole, quantity: component.quantity } }))
      }
    }
    if (old) kept.add(old.id)
  }
  for (const old of current.filter((component) => !kept.has(component.id) && !input.some((c) => c.id === component.id))) {
    await step(`xoá thành phần "${old.productName}"`, () => ctx.call({ method: 'delete', url: `/admin/bundle/components/${old.id}` }))
  }
}

/** Nhóm lựa chọn đã có thì `PUT` cả nhóm (kèm danh sách lựa chọn) khi có thay đổi; nhóm mới thì `POST`; nhóm bị bỏ thì `DELETE`. */
async function syncGroups(ctx: Ctx, variantId: string, input: BundleInput['optionGroups'], current: Bundle['optionGroups']): Promise<void> {
  const byId = new Map(current.map((group) => [group.id, group]))
  for (const [order, group] of input.entries()) {
    const old = group.id ? byId.get(group.id) : undefined
    const { bundleVariantId: _omit, ...putBody } = toOptionGroupBody(variantId, group, order)
    if (!old) {
      await step(`thêm nhóm lựa chọn "${group.name}"`, () => ctx.call({ method: 'post', url: '/admin/bundle/option-groups', data: toOptionGroupBody(variantId, group, order) }))
    } else if (bundleSignature({ components: [], optionGroups: [group] }) !== bundleSignature({ components: [], optionGroups: [old] }) || (old.displayOrder ?? order) !== order) {
      await step(`sửa nhóm lựa chọn "${group.name}"`, () => ctx.call({ method: 'put', url: `/admin/bundle/option-groups/${old.id}`, data: putBody }))
    }
  }
  const keptIds = new Set(input.flatMap((group) => (group.id ? [group.id] : [])))
  for (const old of current.filter((group) => !keptIds.has(group.id))) {
    await step(`xoá nhóm lựa chọn "${old.name}"`, () => ctx.call({ method: 'delete', url: `/admin/bundle/option-groups/${old.id}` }))
  }
}

/** Bundle của set quà: sửa từng mục giữ nguyên id (BE v1.2/v1.7) thay vì xoá và tạo lại cả bundle. */
async function syncBundles(ctx: Ctx, input: ProductInput, realIdBySku: Map<string, string>, existing?: Product): Promise<void> {
  const before = new Map((existing?.variants ?? []).map((variant) => [variant.id, variant.bundle]))
  for (const variant of input.variants) {
    const variantId = realIdBySku.get(variant.sku)
    if (!variantId || !variant.bundle) continue
    const current = before.get(variant.id ?? variantId) ?? null
    if (bundleSignature(variant.bundle) === bundleSignature(current)) continue
    await syncComponents(ctx, variantId, variant.bundle.components, current?.components ?? [])
    await syncGroups(ctx, variantId, variant.bundle.optionGroups, current?.optionGroups ?? [])
  }
}

const skuToId = (raw: BeProduct): Map<string, string> => new Map((raw.variants ?? []).map((variant) => [variant.sku, variant.id]))

export async function createProduct(ctx: Ctx, input: ProductInput): Promise<BeProduct> {
  const created = await step('tạo sản phẩm', () => ctx.call<BeProduct>({ method: 'post', url: '/admin/products', data: toProductBody(input) }))
  const realIdBySku = skuToId(created)
  const valueMap = await syncOptions(ctx, created.id, input.options, [])
  await linkOptionValues(ctx, input, realIdBySku, valueMap, false)
  await syncBundles(ctx, input, realIdBySku)
  return created
}

/** `existing` phải là bản chi tiết đầy đủ (có tuỳ chọn và bundle) để so sánh với form. */
export async function updateProduct(ctx: Ctx, productId: string, input: ProductInput, existing: Product): Promise<BeProduct> {
  const keptIds = new Set(input.variants.flatMap((variant) => (variant.id ? [variant.id] : [])))
  for (const variant of existing.variants.filter((candidate) => !keptIds.has(candidate.id))) {
    await step(`xoá biến thể ${variant.sku}`, () => ctx.call({ method: 'delete', url: `/admin/products/${productId}/variants/${variant.id}` }))
  }
  const updated = await step('lưu sản phẩm', () => ctx.call<BeProduct>({ method: 'put', url: `/admin/products/${productId}`, data: toProductBody(input) }))
  const realIdBySku = skuToId(updated)
  const valueMap = await syncOptions(ctx, productId, input.options, existing.options)
  await linkOptionValues(ctx, input, realIdBySku, valueMap, existing.options.length > 0)
  await syncBundles(ctx, input, realIdBySku, existing)
  return updated
}
