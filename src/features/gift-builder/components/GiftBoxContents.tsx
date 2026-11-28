import type { ReactNode } from 'react'
import { COMPONENT_ROLE_LABELS, MESSAGE_RENDERING_LABELS, type ComponentRole, type MessageRenderingMethod } from '@/features/products/types'
import { formatCurrency } from '@/lib/format'

export interface ContentLine {
  id: string
  role: ComponentRole | null
  name: string
  quantity: number
  isComplimentary?: boolean
  messageText?: string | null
  messageRenderingMethod?: MessageRenderingMethod | null
  details?: string[]
  unitPrice?: number
  /** Nút hành động (vd. Đánh giá) hiển thị cuối dòng. */
  action?: ReactNode
}

/** Danh sách thành phần của một hộp quà tùy chỉnh hoặc set quà, kèm lời chúc của từng thiệp. */
export function GiftBoxContents({ lines }: { lines: ContentLine[] }) {
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {lines.map((line) => (
        <li key={line.id} className="flex flex-wrap items-start justify-between gap-x-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <span>
                {line.role && <span className="text-muted-foreground">{COMPONENT_ROLE_LABELS[line.role]}: </span>}
                {line.name}
                {line.quantity > 1 && <span className="text-muted-foreground"> × {line.quantity}</span>}
                {line.isComplimentary && line.role !== 'BOX' && <span className="text-muted-foreground"> · miễn phí</span>}
              </span>
              {line.unitPrice !== undefined && <span className="shrink-0 text-muted-foreground">{formatCurrency(line.unitPrice)}</span>}
            </div>
            {line.details && line.details.length > 0 && <p className="mt-0.5 text-xs text-muted-foreground">{line.details.join(' · ')}</p>}
            {line.messageText && (
              <p className="mt-0.5 italic">
                “{line.messageText}”
                {line.messageRenderingMethod && <span className="not-italic text-muted-foreground"> ({MESSAGE_RENDERING_LABELS[line.messageRenderingMethod]})</span>}
              </p>
            )}
          </div>
          {line.action}
        </li>
      ))}
    </ul>
  )
}
