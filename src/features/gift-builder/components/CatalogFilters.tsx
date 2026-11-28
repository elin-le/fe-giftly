import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { Category } from '@/features/products/types'
import { cn } from '@/lib/cn'
import { getCatalogCategories } from '../catalogFiltering'
import type { VariantEntry } from '../catalog'

interface CatalogFiltersProps {
  entries: readonly VariantEntry[]
  categories: readonly Category[]
  search: string
  onSearchChange: (value: string) => void
  activeCategoryId: string | undefined
  onCategoryChange: (categoryId: string | undefined) => void
}

export function CatalogFilters({
  entries,
  categories,
  search,
  onSearchChange,
  activeCategoryId,
  onCategoryChange,
}: CatalogFiltersProps) {
  const availableCategories = getCatalogCategories(entries, categories)

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm theo tên hoặc SKU…"
          aria-label="Tìm trong danh sách custom"
          className="pl-11"
        />
      </div>
      {availableCategories.length > 1 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label="Lọc theo danh mục">
          {[{ id: undefined, name: 'Tất cả' }, ...availableCategories].map((category) => {
            const isActive = category.id === activeCategoryId
            return (
              <button
                key={category.id ?? 'all'}
                type="button"
                aria-pressed={isActive}
                onClick={() => onCategoryChange(category.id)}
                className={cn(
                  'min-h-10 shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors',
                  isActive ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface hover:bg-surface-raised',
                )}
              >
                {category.name}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
