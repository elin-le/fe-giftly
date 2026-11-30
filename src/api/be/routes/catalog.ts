import type { Category, Product, ProductInput, ProductQuery } from '@/features/products/types'
import type { CategoryInput } from '@/features/admin/management/types'
import { clearCatalogCache, loadCatalog } from '../catalogIndex'
import { fetchAllCursor, type Ctx } from '../http'
import { enrichDetail, enrichGiftBoxes } from '../enrich'
import { mapProduct, type BeProduct } from '../productMapper'
import { createProduct, updateProduct } from '../productSync'
import type { Route } from './types'

async function list(ctx: Ctx): Promise<Product[]> {
  const { search, categoryId, productType, customComponentType, customOnly } = ctx.params as ProductQuery
  const raw = await fetchAllCursor<BeProduct>(ctx, '/products', 'products', {
    keyword: search || undefined,
    categoryId: categoryId || undefined,
    type: customOnly ? 'CUSTOM' : productType,
    customComponentType,
  })
  const products = raw.map(mapProduct)
  const filtered = products.filter(
    (product) =>
      (!productType || product.productType === productType) &&
      (!customOnly || product.isCustomBoxEligible) &&
      (!customComponentType || product.customComponentType === customComponentType),
  )
  return enrichGiftBoxes(ctx, filtered)
}

/** BE chưa có "bán chạy": tạm xếp theo số đánh giá rồi điểm trung bình. */
async function featured(ctx: Ctx): Promise<Product[]> {
  const limit = Number(ctx.params.limit ?? 8)
  const products = await loadCatalog(ctx)
  return [...products]
    .filter((product) => product.status === 'AVAILABLE')
    .sort((a, b) => b.reviewCount - a.reviewCount || (b.ratingAverage ?? 0) - (a.ratingAverage ?? 0))
    .slice(0, limit)
}

/** `GET /products/{id}` (BE v1.7), rồi bổ sung tuỳ chọn, chính sách, bundle và chi tiết hộp từ các API còn lại. */
async function loadDetail(ctx: Ctx, id: string): Promise<Product> {
  const raw = await ctx.call<BeProduct>({ method: 'get', url: `/products/${id}` })
  return enrichDetail(ctx, mapProduct(raw), await loadCatalog(ctx))
}

const detail = (ctx: Ctx, match: RegExpMatchArray): Promise<Product> => loadDetail(ctx, match[1] as string)

const createProductRoute = async (ctx: Ctx): Promise<Product> => {
  clearCatalogCache()
  const created = await createProduct(ctx, ctx.body as ProductInput)
  clearCatalogCache()
  return loadDetail(ctx, created.id)
}

const updateProductRoute = async (ctx: Ctx, match: RegExpMatchArray): Promise<Product> => {
  const id = match[1] as string
  clearCatalogCache()
  const existing = await loadDetail(ctx, id)
  await updateProduct(ctx, id, ctx.body as ProductInput, existing)
  clearCatalogCache()
  return loadDetail(ctx, id)
}

const mutateCategory = (method: 'post' | 'put') => (ctx: Ctx, match: RegExpMatchArray): Promise<Category> =>
  ctx.call<Category>({ method, url: method === 'put' ? `/admin/categories/${match[1]}` : '/admin/categories', data: ctx.body as CategoryInput })

export const catalogRoutes: Route[] = [
  { method: 'get', pattern: /^\/categories$/, handler: (ctx) => ctx.call({ method: 'get', url: '/categories' }) },
  { method: 'get', pattern: /^\/products$/, handler: list },
  { method: 'get', pattern: /^\/products\/featured$/, handler: featured },
  { method: 'get', pattern: /^\/products\/([^/]+)$/, handler: detail },
  {
    method: 'post',
    pattern: /^\/products\/([^/]+)\/views$/,
    handler: async (ctx, match) => {
      await ctx.call({ method: 'post', url: `/products/${match[1]}/views`, data: ctx.body })
      return null
    },
  },
  { method: 'post', pattern: /^\/products$/, handler: createProductRoute },
  { method: 'put', pattern: /^\/products\/([^/]+)$/, handler: updateProductRoute },
  {
    method: 'delete',
    pattern: /^\/products\/([^/]+)$/,
    handler: async (ctx, match) => {
      await ctx.call({ method: 'delete', url: `/admin/products/${match[1]}` })
      clearCatalogCache()
      return {}
    },
  },
  { method: 'post', pattern: /^\/categories$/, handler: mutateCategory('post') },
  { method: 'put', pattern: /^\/categories\/([^/]+)$/, handler: mutateCategory('put') },
  { method: 'delete', pattern: /^\/categories\/([^/]+)$/, handler: (ctx, match) => ctx.call({ method: 'delete', url: `/admin/categories/${match[1]}` }).then(() => ({})) },
]
