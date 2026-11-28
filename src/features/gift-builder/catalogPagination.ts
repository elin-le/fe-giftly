export const BUILDER_CATALOG_PAGE_SIZE = 12

export const getCatalogPageCount = (totalItems: number): number =>
  Math.ceil(totalItems / BUILDER_CATALOG_PAGE_SIZE)

export function getCatalogPage<T>(items: readonly T[], page: number): T[] {
  const pageCount = getCatalogPageCount(items.length)
  const safePage = Math.min(Math.max(0, page), Math.max(0, pageCount - 1))
  const start = safePage * BUILDER_CATALOG_PAGE_SIZE
  return items.slice(start, start + BUILDER_CATALOG_PAGE_SIZE)
}
