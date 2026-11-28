import { Check } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { formatCurrency } from '@/lib/format'
import { ProductImage } from '@/features/products/components/ProductImage'
import type { Category } from '@/features/products/types'
import type { VariantEntry } from '../catalog'
import { filterCatalogEntries } from '../catalogFiltering'
import { getCatalogPage } from '../catalogPagination'
import { formatDimensions, formatWeight } from '../fit'
import type { GiftBoxDraft } from '../types'
import { CatalogFilters } from './CatalogFilters'
import { CatalogPagination } from './CatalogPagination'

interface BoxStepProps {
  boxes: VariantEntry[]
  categories: Category[]
  draft: GiftBoxDraft
  onSelect: (box: VariantEntry) => void
}

export function BoxStep({ boxes, categories, draft, onSelect }: BoxStepProps) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>()
  const filteredBoxes = filterCatalogEntries(boxes, search, categoryId)
  const visibleBoxes = getCatalogPage(filteredBoxes, page)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground">Chọn chiếc hộp sẽ đựng quà của bạn. Kích thước lòng hộp quyết định số món có thể xếp vào.</p>
      <CatalogFilters
        entries={boxes}
        categories={categories}
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(0)
        }}
        activeCategoryId={categoryId}
        onCategoryChange={(value) => {
          setCategoryId(value)
          setPage(0)
        }}
      />
      {filteredBoxes.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">Không tìm thấy hộp phù hợp.</p>
      ) : (
        <div role="radiogroup" aria-label="Chọn hộp quà" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleBoxes.map((entry) => {
            const { product, variant, label } = entry
            const isSelected = draft.box?.variantId === variant.id
            const detail = variant.giftBoxDetail
            return (
              <button
                key={variant.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(entry)}
                className={cn(
                  'relative flex min-w-0 items-center gap-4 rounded-card border p-4 text-left transition-all',
                  isSelected ? 'border-primary bg-surface-raised shadow-soft' : 'border-border bg-surface hover:-translate-y-0.5',
                )}
              >
                {isSelected && (
                  <span className="absolute right-4 top-4 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3.5" />
                  </span>
                )}
                <span aria-hidden="true">
                  <ProductImage product={product} variantId={variant.id} className="size-20 shrink-0 rounded-2xl" />
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-lg font-bold">
                    {product.name}
                    {label && <span className="font-normal text-muted-foreground"> · {label}</span>}
                  </span>
                  {detail?.inner && <span className="text-sm text-muted-foreground">Lòng hộp {formatDimensions(detail.inner)}</span>}
                  {detail?.maxWeight && <span className="text-sm text-muted-foreground">Chứa tối đa {formatWeight(detail.maxWeight)}</span>}
                  <span className="mt-1 font-bold">{formatCurrency(variant.price)}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}
      <CatalogPagination label="hộp quà" totalItems={filteredBoxes.length} page={page} onPageChange={setPage} />
    </div>
  )
}
