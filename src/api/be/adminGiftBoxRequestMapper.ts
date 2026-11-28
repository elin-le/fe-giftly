import type { GiftBoxRequest } from '@/features/gift-builder/types'
import type { BeGiftBox } from './giftBoxMapper'
import { mapGiftBox } from './giftBoxMapper'
import type { VariantEntry } from './catalogIndex'

export interface BeAdminGiftBoxRequest {
  id: string
  customerId: string
  customerEmail: string
  customerName?: string | null
  customerPhone?: string | null
  reviewStatus: GiftBoxRequest['view']['reviewStatus']
  reviewNote: string | null
  createdAt: string
  updatedAt: string
  orderId?: string | null
  orderNumber?: string | null
  configuration: BeGiftBox
}

export function mapAdminGiftBoxRequest(raw: BeAdminGiftBoxRequest, variants: Map<string, VariantEntry>): GiftBoxRequest {
  const view = mapGiftBox(raw.configuration, variants)
  view.reviewStatus = raw.reviewStatus
  view.reviewNote = raw.reviewNote
  view.requiresReview = raw.reviewStatus === 'PENDING'

  return {
    id: raw.id,
    customer: {
      id: raw.customerId,
      fullName: raw.customerName ?? raw.customerEmail.split('@')[0] ?? raw.customerEmail,
      email: raw.customerEmail,
      phone: raw.customerPhone ?? null,
    },
    view,
    inner: view.box.giftBoxDetail?.inner ?? null,
    maxWeight: view.box.giftBoxDetail?.maxWeight ?? null,
    orderId: raw.orderId ?? null,
    orderNumber: raw.orderNumber ?? null,
    updatedAt: raw.updatedAt || raw.createdAt,
  }
}
