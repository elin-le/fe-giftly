import { useState } from 'react'
import { QuantityStepper } from '@/components/ui/quantity-stepper'
import { ProductImage } from '@/features/products/components/ProductImage'
import type { Category } from '@/features/products/types'
import { formatCurrency } from '@/lib/format'
import type { VariantEntry } from '../catalog'
import { filterCatalogEntries } from '../catalogFiltering'
import { getCatalogPage } from '../catalogPagination'
import { getItemQuantity, getMaxItemQuantity } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { CatalogFilters } from './CatalogFilters'
import { FitMeter } from './FitMeter'
import { CatalogPagination } from './CatalogPagination'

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
  const visibleItems = getCatalogPage(filteredItems, page)

  return (
    <div className="flex flex-col gap-5">
      <FitMeter draft={draft} />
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
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleItems.map((entry) => {
            const { product, variant, label } = entry
            const quantity = getItemQuantity(draft, variant.id)
            const maxQuantity = getMaxItemQuantity(draft, entry)
            const isCapacityLimited = maxQuantity < variant.stockQuantity && quantity >= maxQuantity
            const name = label ? `${product.name} (${label})` : product.name

            return (
              <li key={variant.id} className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-surface p-3">
                <div aria-hidden="true" className="w-16 shrink-0 overflow-hidden rounded-2xl">
                  <ProductImage product={product} variantId={variant.id} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate font-semibold">{product.name}</span>
                  {label && <span className="truncate text-sm text-muted-foreground">{label}</span>}
                  <span className="text-sm text-muted-foreground">{formatCurrency(variant.price)}</span>
                  {variant.policy?.returnPolicy === 'NO_RETURN' && <span className="text-xs text-danger">Không đổi trả</span>}
                  {(variant.policy?.advancePaymentPercent ?? 0) > 0 && (
                    <span className="text-xs text-warning">Đặt cọc {variant.policy?.advancePaymentPercent}%</span>
                  )}
                  {isCapacityLimited && (
                    <span role="status" className="text-xs text-warning">
                      {quantity === 0
                        ? 'Món này vượt sức chứa cho phép của hộp đã chọn.'
                        : 'Không thể tăng thêm vì món này sẽ vượt giới hạn sức chứa của hộp.'}
                    </span>
                  )}
                </div>
                <QuantityStepper value={quantity} max={maxQuantity} label={name} onChange={(next) => onQuantityChange(entry, next)} />
              </li>
            )
          })}
        </ul>
      )}
      <CatalogPagination label="món quà" totalItems={filteredItems.length} page={page} onPageChange={setPage} />
    </div>
  )
}
