import { motion } from 'motion/react'
import { cn } from '@/lib/cn'
import { MAX_CONTENT_ITEMS } from '../constants'
import { formatVolume, formatWeight } from '../fit'
import { getDraftFitStatus, getDraftNotice, getFill } from '../giftBox'
import type { GiftBoxDraft } from '../types'

/** Thanh độ đầy của hộp (khối lượng / thể tích / số món — lấy chỉ số chặt nhất). */
export function FitMeter({ draft }: { draft: GiftBoxDraft }) {
  const fill = getFill(draft)
  const status = getDraftFitStatus(draft)
  const notice = getDraftNotice(draft)
  const percent = Math.min(Math.round(fill.ratio * 100), 100)
  const isOverLimit = status === 'OVER_LIMIT'
  const needsReview = status === 'OVER_REVIEW'
  const statusLabel = isOverLimit ? 'Vượt sức chứa' : needsReview ? 'Cần xem xét' : `${percent}%`
  const innerVolumeMm3 = fill.innerVolumeMm3
  const hasCompleteVolume = draft.items.length > 0
    && draft.items.every((item) => item.dimensions !== null)
    && innerVolumeMm3 !== null

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Độ đầy của hộp</span>
        <span
          className={cn('font-semibold', isOverLimit && 'text-danger', needsReview && 'text-warning')}
          aria-live="polite"
        >
          {statusLabel}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Độ đầy của hộp"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={statusLabel}
        className="h-2 overflow-hidden rounded-full bg-surface-raised"
      >
        <motion.div
          className={cn('h-full rounded-full', isOverLimit ? 'bg-danger' : needsReview ? 'bg-warning' : 'bg-accent')}
          initial={false}
          animate={{ width: `${percent}%` }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {fill.count}/{MAX_CONTENT_ITEMS} món
        {fill.maxWeightG !== null && ` · ${formatWeight({ value: fill.weightUsedG, unit: 'G' })} / ${formatWeight({ value: fill.maxWeightG, unit: 'G' })}`}
        {hasCompleteVolume && innerVolumeMm3 !== null && ` · ${formatVolume(fill.volumeUsedMm3)} cm³ / ${formatVolume(innerVolumeMm3)} cm³`}
      </p>
      {notice && <FitNotice {...notice} />}
    </div>
  )
}

function FitNotice({ tone, text }: { tone: 'info' | 'warning'; text: string }) {
  return (
    <p
      role="status"
      className={cn('rounded-2xl p-3 text-xs font-medium', tone === 'warning' ? 'bg-accent-soft text-accent-foreground' : 'bg-lilac-soft text-foreground')}
    >
      {text}
    </p>
  )
}
