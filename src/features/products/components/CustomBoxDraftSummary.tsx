import { PackagePlus } from 'lucide-react'
import { calcGiftBoxTotal, countItems, getItemPrice } from '@/features/gift-builder/giftBox'
import type { GiftBoxDraft } from '@/features/gift-builder/types'
import { formatCurrency } from '@/lib/format'

interface CustomBoxDraftSummaryProps {
  draft: GiftBoxDraft
}

export function CustomBoxDraftSummary({ draft }: CustomBoxDraftSummaryProps) {
  const itemCount = countItems(draft.items)

  return (
    <section aria-labelledby="custom-box-draft-heading" className="flex flex-col gap-4 rounded-card border border-primary/30 bg-surface-raised p-5 shadow-soft">
      <div className="flex items-start gap-3">
        <PackagePlus className="mt-1 size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <h2 id="custom-box-draft-heading" className="font-bold">Hộp custom đang gom</h2>
          <p className="text-sm text-muted-foreground">
            {draft.box ? `Hộp: ${draft.box.productName}` : 'Chưa chọn hộp — bạn có thể gom món trước rồi chọn hộp sau.'}
            {' · '}{itemCount} món
          </p>
        </div>
        {draft.box?.imageUrl && <img src={draft.box.imageUrl} alt={`Ảnh ${draft.box.productName}`} className="size-14 shrink-0 rounded-xl object-cover" />}
      </div>

      {draft.items.length > 0 ? (
        <ul aria-label="Món trong hộp custom" className="flex flex-col gap-2">
          {draft.items.map((item) => (
            <li key={item.variantId} className="flex min-w-0 items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                {item.imageUrl && <img src={item.imageUrl} alt={`Ảnh ${item.productName}`} className="size-10 shrink-0 rounded-lg object-cover" />}
                <span className="min-w-0 truncate">
                  {item.productName}{item.optionLabel && ` (${item.optionLabel})`} × {item.quantity}
                </span>
              </span>
              <span className="shrink-0 text-muted-foreground">
                {getItemPrice(item) === 0 ? 'Miễn phí' : formatCurrency(getItemPrice(item) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Chưa có món nào trong hộp.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <p className="text-sm text-muted-foreground">
          Tạm tính <span className="font-bold text-foreground">{formatCurrency(calcGiftBoxTotal(draft))}</span>
        </p>
      </div>
    </section>
  )
}
