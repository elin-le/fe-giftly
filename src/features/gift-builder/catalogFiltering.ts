import type { Category } from '@/features/products/types'
import type { VariantEntry } from './catalog'

const normalizeSearchText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLocaleLowerCase('vi-VN')

export function filterCatalogEntries(
  entries: readonly VariantEntry[],
  search: string,
  categoryId?: string,
): VariantEntry[] {
  const query = normalizeSearchText(search.trim())

  return entries.filter(({ product, variant, label }) => {
    if (categoryId && product.categoryId !== categoryId) return false
    if (!query) return true

    const searchableText = normalizeSearchText(`${product.name} ${label ?? ''} ${variant.sku}`)
    return searchableText.includes(query)
  })
}

export function getCatalogCategories(
  entries: readonly VariantEntry[],
  categories: readonly Category[],
): Category[] {
  const categoryIds = new Set(entries.map(({ product }) => product.categoryId))
  return categories.filter((category) => categoryIds.has(category.id))
}
