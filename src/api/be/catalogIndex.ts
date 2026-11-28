import type { Product, ProductVariant } from '@/features/products/types'
import { fetchAllCursor, type Ctx } from './http'
import { mapProduct, type BeProduct } from './productMapper'

const TTL_MS = 30_000
let cache: { at: number; products: Product[] } | null = null

/** Gọi sau khi admin sửa sản phẩm để lần đọc kế tiếp lấy dữ liệu mới. */
export function clearCatalogCache(): void {
  cache = null
}

/** BE không có `GET /products/{id}` nên mọi thứ cần tra cứu theo id đều đi qua danh sách đầy đủ (cache ngắn). */
export async function loadCatalog(ctx: Ctx): Promise<Product[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.products
  const products = (await fetchAllCursor<BeProduct>(ctx, '/products', 'products')).map(mapProduct)
  cache = { at: Date.now(), products }
  return products
}

export interface VariantEntry {
  product: Product
  variant: ProductVariant
}

/** Tra cứu biến thể → sản phẩm: giỏ hàng/hộp quà của BE chỉ trả `productVariantId`. */
export function indexVariants(products: Product[]): Map<string, VariantEntry> {
  const index = new Map<string, VariantEntry>()
  for (const product of products) for (const variant of product.variants) index.set(variant.id, { product, variant })
  return index
}
