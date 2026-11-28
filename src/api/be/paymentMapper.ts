import type { Payment } from '@/features/orders/types'

export interface BePayment {
  id: string
  orderId: string
  paymentMethod: Payment['paymentMethod']
  paymentStatus: Payment['paymentStatus']
  paymentStage: Payment['paymentStage']
  amount: number
  paidAt: string | null
  checkoutUrl?: string | null
}

export const mapPayment = (raw: BePayment): Payment => ({
  id: raw.id,
  paymentMethod: raw.paymentMethod,
  paymentStatus: raw.paymentStatus,
  paymentStage: raw.paymentStage,
  amount: raw.amount,
  paidAt: raw.paidAt,
  checkoutUrl: raw.checkoutUrl ?? null,
})
