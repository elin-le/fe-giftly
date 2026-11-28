import type { GiftBoxRequest, GiftBoxReviewStatus } from '@/features/gift-builder/types'

export const REVIEW_STATUS_LABELS: Record<GiftBoxReviewStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REVISION_REQUIRED: 'Cần khách chỉnh lại',
  REJECTED: 'Đã từ chối',
}

export const REVIEW_STATUS_COLORS: Record<GiftBoxReviewStatus, 'info' | 'warning' | 'success' | 'error'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REVISION_REQUIRED: 'info',
  REJECTED: 'error',
}

/** "+15%" khi vượt sức chứa, "—" khi không vượt. */
export const formatOverflow = (overflowPercent: number): string => (overflowPercent > 0 ? `+${overflowPercent}%` : '—')

/** "72,5%" hoặc "—" khi hộp thiếu số đo lòng hộp. */
export const formatVolumeUsed = (capacityRatio: number | null): string => (capacityRatio === null ? '—' : `${capacityRatio.toLocaleString('vi-VN')}%`)

export const countPending = (requests: readonly GiftBoxRequest[]): number => requests.filter((r) => r.view.reviewStatus === 'PENDING').length

/** Link Zalo theo số điện thoại khách (bỏ ký tự không phải số); null nếu không có số. */
export function getZaloLink(phone: string | null): string | null {
  const digits = phone?.replace(/\D/g, '') ?? ''
  return digits.length >= 9 ? `https://zalo.me/${digits}` : null
}
