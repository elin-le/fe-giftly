import { Badge } from '@/components/ui/badge'
import type { GiftBoxReviewStatus, GiftBoxView } from '../types'

const LABELS: Record<GiftBoxReviewStatus, { text: string; tone: 'accent' | 'success' | 'danger' }> = {
  PENDING: { text: 'Chờ Giftly duyệt', tone: 'accent' },
  APPROVED: { text: 'Đã duyệt', tone: 'success' },
  REVISION_REQUIRED: { text: 'Cần chỉnh lại', tone: 'danger' },
  REJECTED: { text: 'Không được duyệt', tone: 'danger' },
}

/** Trạng thái xét duyệt; chỉ hiện với hộp vượt kích thước (hộp vừa vặn không cần duyệt). */
export function ReviewStatusBadge({ view }: { view: Pick<GiftBoxView, 'reviewStatus' | 'requiresReview'> }) {
  if (!view.requiresReview) return null
  const { text, tone } = LABELS[view.reviewStatus]
  return <Badge tone={tone}>{text}</Badge>
}
