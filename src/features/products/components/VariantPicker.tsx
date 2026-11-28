import { cn } from '@/lib/cn'
import { formatCurrency } from '@/lib/format'
import { getVariantLabel, isVariantPurchasable } from '../productRules'
import type { Product } from '../types'

interface VariantPickerProps {
  product: Pick<Product, 'options' | 'variants'>
  selectedId: string | undefined
  onSelect: (variantId: string) => void
}

/** Liệt kê mọi biến thể (SKU) để khách chọn; biến thể hết hàng vẫn xem được nhưng được làm mờ. */
export function VariantPicker({ product, selectedId, onSelect }: VariantPickerProps) {
  return (
    <div role="radiogroup" aria-label="Chọn biến thể" className="flex flex-col gap-2">
      <span className="text-sm font-semibold">Chọn biến thể ({product.variants.length})</span>
      <div className="grid gap-2 sm:grid-cols-2">
        {product.variants.map((variant) => {
          const isSelected = variant.id === selectedId
          const label = getVariantLabel(product, variant) ?? variant.sku
          return (
            <button
              key={variant.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(variant.id)}
              className={cn(
                'flex min-h-14 flex-col items-start gap-0.5 rounded-2xl border px-4 py-2.5 text-left transition-colors',
                isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-surface hover:bg-surface-raised',
                !isVariantPurchasable(variant) && !isSelected && 'opacity-60',
              )}
            >
              <span className="text-sm font-semibold">{label}</span>
              <span className="text-xs opacity-80">
                {formatCurrency(variant.price)} · {isVariantPurchasable(variant) ? `Còn ${variant.stockQuantity}` : 'Hết hàng'}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
