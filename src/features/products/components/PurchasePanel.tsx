import { ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PolicyNotes } from '@/features/gift-builder/components/PolicyNotes'
import { formatCurrency } from '@/lib/format'
import { isVariantPurchasable } from '../productRules'
import type { MergedPolicy } from '../policy'
import type { ProductVariant } from '../types'
import { ContactToOrderButton } from './ContactToOrderButton'

interface PurchasePanelProps {
  variant: ProductVariant | undefined
  unitPrice: number
  policy: MergedPolicy | null
  issues: string[]
  canBuy: boolean
  onAdd: () => void
}

/** Giá, tồn kho của biến thể đang chọn và nút mua; hết hàng thì chuyển sang liên hệ Zalo. */
export function PurchasePanel({ variant, unitPrice, policy, issues, canBuy, onAdd }: PurchasePanelProps) {
  const soldOut = !!variant && !isVariantPurchasable(variant)
  return (
    <div className="flex flex-col gap-3 rounded-card bg-primary p-5 text-primary-foreground">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm opacity-80">{variant ? (soldOut ? 'Hết hàng' : `Còn ${variant.stockQuantity} sản phẩm`) : ''}</span>
        <span className="text-2xl font-bold">{variant ? formatCurrency(unitPrice) : '—'}</span>
      </div>
      {policy && (
        <div className="text-accent-soft">
          <PolicyNotes policy={policy} subtotal={unitPrice} />
        </div>
      )}
      {issues.length > 0 && (
        <ul role="alert" className="text-sm text-accent-soft">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
      {soldOut ? (
        <ContactToOrderButton size="lg" />
      ) : (
        <Button variant="accent" size="lg" disabled={!canBuy} onClick={onAdd}>
          <ShoppingBag /> Thêm vào giỏ hàng
        </Button>
      )}
    </div>
  )
}
