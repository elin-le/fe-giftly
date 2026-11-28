import { AnimatePresence, motion } from 'motion/react'
import { formatCurrency } from '@/lib/format'
import { calcGiftBoxTotal, countItems } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { FitMeter } from './FitMeter'

/** Tóm tắt trực quan hộp đang thiết kế: ảnh hộp, ảnh từng món (kèm số lượng) và độ đầy. */
export function BoxPreview({ draft }: { draft: GiftBoxDraft }) {
  const { box } = draft
  if (!box) {
    return (
      <div className="grid gap-1 rounded-card border border-dashed border-border bg-surface px-5 py-10 text-center text-muted-foreground shadow-soft">
        <p className="font-semibold text-foreground">Hộp của bạn</p>
        <p className="text-sm">Chọn một chiếc hộp để bắt đầu.</p>
      </div>
    )
  }

  const count = countItems(draft.items)

  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-card border border-border bg-surface p-5 shadow-soft">
      <div role="img" aria-label={`${box.productName}, ${count} món`} className="overflow-hidden rounded-3xl border border-border bg-surface-raised">
        {box.imageUrl ? (
          <motion.img key={box.variantId} initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }} src={box.imageUrl} alt="" className="h-32 w-full object-cover" />
        ) : (
          <div className="h-3 bg-accent" />
        )}
        <div className="flex flex-wrap gap-2 p-3">
          {draft.items.length === 0 && <span className="text-sm text-muted-foreground">Hộp đang trống</span>}
          <AnimatePresence initial={false}>
            {draft.items.map((item) => (
              <motion.span
                key={item.variantId}
                layout
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                className="relative"
                title={`${item.productName} × ${item.quantity}`}
              >
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt="" className="size-12 rounded-xl border border-border object-cover" />
                ) : (
                  <span className="grid size-12 place-items-center rounded-xl bg-primary px-1 text-center text-[10px] font-semibold leading-tight text-primary-foreground">{item.productName.slice(0, 12)}</span>
                )}
                {item.quantity > 1 && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-foreground">×{item.quantity}</span>}
              </motion.span>
            ))}
          </AnimatePresence>
        </div>
      </div>
      <FitMeter draft={draft} />
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold">{box.productName}</p>
          <p className="text-sm text-muted-foreground">{count} món</p>
        </div>
        <motion.p key={calcGiftBoxTotal(draft)} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }} className="shrink-0 text-xl font-bold">
          {formatCurrency(calcGiftBoxTotal(draft))}
        </motion.p>
      </div>
    </div>
  )
}
