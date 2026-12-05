import { useState } from 'react'
import { QuantityStepper } from '@/components/ui/quantity-stepper'
import type { Category } from '@/features/products/types'
import { formatCurrency } from '@/lib/format'
import type { VariantEntry } from '../catalog'
import { filterCatalogEntries } from '../catalogFiltering'
import { getCatalogPage } from '../catalogPagination'
import { getItemQuantity, getMaxItemQuantity } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { BuilderEntryCard } from './BuilderEntryCard'
import { CatalogFilters } from './CatalogFilters'
import { CatalogPagination } from './CatalogPagination'
import { FitMeter } from './FitMeter'

interface ItemsStepProps {
  items: VariantEntry[]
  categories: Category[]
  draft: GiftBoxDraft
  onQuantityChange: (entry: VariantEntry, quantity: number) => void
}

export function ItemsStep({ items, categories, draft, onQuantityChange }: ItemsStepProps) {
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>()
  const filteredItems = filterCatalogEntries(items, search, categoryId)
  const prioritizedItems = filteredItems
    .map((entry, originalIndex) => ({
      entry,
      originalIndex,
      quantity: getItemQuantity(draft, entry.variant.id),
      maxQuantity: getMaxItemQuantity(draft, entry),
    }))
    .sort((left, right) =>
      Number(right.maxQuantity > 0) - Number(left.maxQuantity > 0)
      || left.originalIndex - right.originalIndex,
    )
  const visibleItems = getCatalogPage(prioritizedItems, page)

  return (
    <div className="flex flex-col gap-5">
      <FitMeter />
      <CatalogFilters
        entries={items}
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

      {items.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">Hiện chưa có món nào để thêm vào hộp.</p>
      ) : filteredItems.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">Không tìm thấy món phù hợp.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
          {visibleItems.map(({ entry, quantity, maxQuantity }) => {
            const { product, variant, label } = entry
            const isCapacityLimited = maxQuantity < variant.stockQuantity && quantity >= maxQuantity
            const name = label ? `${product.name} (${label})` : product.name

            return (
              <BuilderEntryCard
                key={variant.id}
                entry={entry}
                isSelected={quantity > 0}
                action={
                  <>
                    <span className="text-sm font-bold md:text-base">{formatCurrency(variant.price)}</span>
                    <QuantityStepper value={quantity} max={maxQuantity} label={name} onChange={(next) => onQuantityChange(entry, next)} />
                  </>
                }
              >
                {variant.policy?.returnPolicy === 'NO_RETURN' && <span className="text-xs text-danger">Không đổi trả</span>}
                {(variant.policy?.advancePaymentPercent ?? 0) > 0 && <span className="text-xs text-warning">Đặt cọc {variant.policy?.advancePaymentPercent}%</span>}
                {isCapacityLimited && (
                  <span role="status" className="text-xs text-warning">
                    {quantity === 0 ? 'Món này vượt sức chứa cho phép của hộp đã chọn.' : 'Không thể tăng thêm vì món này sẽ vượt giới hạn sức chứa của hộp.'}
                  </span>
                )}
              </BuilderEntryCard>
            )
          })}
        </ul>
      )}
      <CatalogPagination label="món quà" totalItems={filteredItems.length} page={page} onPageChange={setPage} />
    </div>
  )
}
