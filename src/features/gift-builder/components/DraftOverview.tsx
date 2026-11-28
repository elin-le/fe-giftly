import { PackageOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { calcGiftBoxTotal, countItems, getItemPrice } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { formatCurrency } from '@/lib/format'

interface DraftOverviewProps {
  draft: GiftBoxDraft
  onContinue: () => void
}

export function DraftOverview({ draft, onContinue }: DraftOverviewProps) {
  const itemCount = countItems(draft.items)

  return (
    <section aria-label="Nội dung hộp đang gom" className="flex flex-col gap-5 rounded-card border border-primary/30 bg-surface-raised p-5 shadow-soft">
      <div className="flex items-center gap-3">
        <PackageOpen className="size-6 shrink-0 text-primary" aria-hidden />
        <div>
          <h2 className="font-bold">Kiểm tra bản nháp của bạn</h2>
          <p className="text-sm text-muted-foreground">{itemCount} món đã gom</p>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3">
        {draft.box?.imageUrl ? (
          <img src={draft.box.imageUrl} alt={`Ảnh ${draft.box.productName}`} className="size-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <PackageOpen className="size-10 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Hộp chứa</p>
          <p className="truncate font-semibold">{draft.box?.productName ?? 'Chưa chọn hộp'}</p>
          {draft.box?.optionLabel && <p className="text-sm text-muted-foreground">{draft.box.optionLabel}</p>}
        </div>
        {draft.box && <p className="ml-auto shrink-0 font-semibold">{formatCurrency(draft.box.price)}</p>}
      </div>

      {draft.items.length > 0 ? (
        <ul aria-label="Món trong bản nháp" className="flex flex-col gap-2">
          {draft.items.map((item) => (
            <li key={item.variantId} className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 text-sm">
              <span className="flex min-w-0 items-center gap-3">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={`Ảnh ${item.productName}`} className="size-12 shrink-0 rounded-xl object-cover" />
                ) : (
                  <PackageOpen className="size-8 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{item.productName}</span>
                  {item.optionLabel && <span className="block truncate text-muted-foreground">{item.optionLabel}</span>}
                  <span className="text-muted-foreground">Số lượng: {item.quantity}</span>
                </span>
              </span>
              <span className="shrink-0 text-muted-foreground">
                {getItemPrice(item) === 0 ? 'Miễn phí' : formatCurrency(getItemPrice(item) * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">Bạn chưa gom món nào.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-sm text-muted-foreground">
          Tạm tính <span className="font-bold text-foreground">{formatCurrency(calcGiftBoxTotal(draft))}</span>
        </p>
        <Button onClick={onContinue}>
          {draft.box ? 'Tiếp tục thiết kế' : 'Chọn hộp để tiếp tục'}
        </Button>
      </div>
    </section>
  )
}
