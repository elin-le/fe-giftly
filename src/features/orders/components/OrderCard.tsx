import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { formatAddress } from '@/features/addresses/formatAddress'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { canReviewOrder } from '../orderRules'
import type { Order, Review } from '../types'
import { OrderItemList } from './OrderItemList'
import { OrderStatusBadge } from './OrderStatusBadge'
import { PaymentList } from './PaymentList'
import type { ReviewTarget } from './ReviewDialog'

interface OrderCardProps {
  order: Order
  reviews?: Review[]
  onReview?: (target: ReviewTarget) => void
}

export function OrderCard({ order, reviews = [], onReview }: OrderCardProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const detailsId = useId()

  return (
    <article className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-soft">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{order.orderNumber}</h2>
          <p className="text-sm text-muted-foreground">{formatDateTime(order.orderedAt)}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <OrderStatusBadge status={order.status} />
          <strong className="text-sm">{formatCurrency(order.totalAmount)}</strong>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-expanded={isExpanded}
            aria-controls={detailsId}
            aria-label={`${isExpanded ? 'Thu gọn đơn' : 'Xem chi tiết đơn'} ${order.orderNumber}`}
            onClick={() => setIsExpanded((expanded) => !expanded)}
            className="min-h-11"
          >
            {isExpanded ? 'Thu gọn' : 'Chi tiết'}
            <ChevronDown className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} aria-hidden />
          </Button>
        </div>
      </header>

      <div id={detailsId} hidden={!isExpanded} className="flex flex-col gap-4">
        <section className="rounded-card bg-surface-raised p-3 text-sm" aria-label="Thông tin nhận hàng">
          <p className="font-semibold">{order.address.recipientName} · {order.address.phone}</p>
          <p className="mt-1 text-muted-foreground">{formatAddress(order.address)}</p>
        </section>

        <OrderItemList items={order.items} review={onReview && canReviewOrder(order) ? { reviews, onReview } : undefined} />

        <footer className="flex flex-col gap-2 border-t border-border pt-3 text-sm">
          <div className="flex justify-between gap-3 text-muted-foreground">
            <span>Tạm tính</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between gap-3 text-muted-foreground">
            <span>Phí vận chuyển</span>
            <span>{order.shippingFee === 0 ? 'Miễn phí' : formatCurrency(order.shippingFee)}</span>
          </div>
          {order.requiredAdvanceAmount !== null && order.requiredAdvanceAmount > 0 && (
            <div className="flex justify-between gap-3 text-muted-foreground">
              <span>Số tiền đặt cọc</span>
              <span>{formatCurrency(order.requiredAdvanceAmount)}</span>
            </div>
          )}
          <PaymentList payments={order.payments} />
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Tổng cộng</span>
            <strong className="text-lg">{formatCurrency(order.totalAmount)}</strong>
          </div>
        </footer>
      </div>
    </article>
  )
}
