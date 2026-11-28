import { useState } from 'react'
import { cn } from '@/lib/cn'
import { formatCurrency } from '@/lib/format'
import type { Category } from '@/features/products/types'
import type { VariantEntry } from '../catalog'
import { filterCatalogEntries } from '../catalogFiltering'
import { getCatalogPage } from '../catalogPagination'
import { formatDimensions, formatWeight } from '../fit'
import type { GiftBoxDraft } from '../types'
import { BuilderEntryCard } from './BuilderEntryCard'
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
      <p className="text-muted-foreground">Chọn chiếc hộp sẽ đựng quà của bạn. Kích thước lòng hộp quyết định số món có thể xếp vào. Bấm vào hộp để xem chi tiết.</p>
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
        <ul role="radiogroup" aria-label="Chọn hộp quà" className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3">
          {visibleBoxes.map((entry) => {
            const { variant, product } = entry
            const isSelected = draft.box?.variantId === variant.id
            const detail = variant.giftBoxDetail
            return (
              <BuilderEntryCard
                key={variant.id}
                entry={entry}
                isSelected={isSelected}
                action={
                  <>
                    <span className="font-bold">{formatCurrency(variant.price)}</span>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Chọn hộp ${product.name}`}
                      onClick={() => onSelect(entry)}
                      className={cn(
                        'min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors',
                        isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface-raised hover:bg-accent-soft',
                      )}
                    >
                      {isSelected ? 'Đã chọn' : 'Chọn hộp'}
                    </button>
                  </>
                }
              >
                {detail?.inner && <p className="text-sm text-muted-foreground">Lòng hộp {formatDimensions(detail.inner)}</p>}
                {detail?.maxWeight && <p className="text-sm text-muted-foreground">Chứa tối đa {formatWeight(detail.maxWeight)}</p>}
              </BuilderEntryCard>
            )
          })}
        </ul>
      )}
      <CatalogPagination label="hộp quà" totalItems={filteredBoxes.length} page={page} onPageChange={setPage} />
    </div>
  )
}
