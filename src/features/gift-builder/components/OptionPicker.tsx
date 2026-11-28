import { Check } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { formatCurrency } from '@/lib/format'
import { ProductImage } from '@/features/products/components/ProductImage'
import type { Category } from '@/features/products/types'
import { entryName, type VariantEntry } from '../catalog'
import { filterCatalogEntries } from '../catalogFiltering'
import { getCatalogPage } from '../catalogPagination'
import { CatalogFilters } from './CatalogFilters'
import { CatalogPagination } from './CatalogPagination'

interface OptionPickerProps {
  label: string
  hint?: string
  entries: VariantEntry[]
  categories: Category[]
  selectedIds: ReadonlySet<string>
  /** Giá hiển thị cho khách (0 → "Miễn phí"). */
  getPrice: (entry: VariantEntry) => number
  getDisabledReason?: (entry: VariantEntry) => string | null
  onToggle: (entry: VariantEntry) => void
}

/** Bật/tắt các biến thể (phụ kiện, thiệp); mỗi lựa chọn có số lượng 1. */
export function OptionPicker({ label, hint, entries, categories, selectedIds, getPrice, getDisabledReason, onToggle }: OptionPickerProps) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>()
  const filteredEntries = filterCatalogEntries(entries, search, categoryId)
  const visibleEntries = getCatalogPage(filteredEntries, page)

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-1 font-semibold">
        {label} <span className="text-sm font-normal text-muted-foreground">{hint ?? '(tuỳ chọn)'}</span>
      </legend>
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Hiện chưa có lựa chọn nào.</p>
      ) : (
        <>
          <CatalogFilters
            entries={entries}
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
          {filteredEntries.length === 0 ? (
            <p className="py-4 text-sm text-center text-muted-foreground">Không tìm thấy lựa chọn phù hợp.</p>
          ) : (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {visibleEntries.map((entry) => {
                const isSelected = selectedIds.has(entry.variant.id)
                const price = getPrice(entry)
                const disabledReason = isSelected ? null : getDisabledReason?.(entry) ?? null
                return (
                  <li key={entry.variant.id}>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        disabled={!!disabledReason}
                        onClick={() => onToggle(entry)}
                        className={cn(
                          'flex min-h-16 min-w-0 items-center gap-3 rounded-2xl border p-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                          isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface hover:bg-surface-raised',
                        )}
                      >
                        <span aria-hidden="true">
                          <ProductImage product={entry.product} variantId={entry.variant.id} className="size-12 shrink-0 rounded-xl" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="truncate font-semibold">{entryName(entry)}</span>
                          <span className={isSelected ? 'opacity-80' : 'text-muted-foreground'}>{price === 0 ? 'Miễn phí' : formatCurrency(price)}</span>
                        </span>
                        {isSelected && <Check className="size-4 shrink-0" />}
                      </button>
                      {disabledReason && <span role="status" className="px-2 text-xs text-warning">{disabledReason}</span>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      <CatalogPagination label={label.toLocaleLowerCase('vi-VN')} totalItems={filteredEntries.length} page={page} onPageChange={setPage} />
    </fieldset>
  )
}
