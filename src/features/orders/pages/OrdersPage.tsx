import { PackageOpen } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { useAsync } from '@/lib/useAsync'
import { OrderFilters } from '../components/OrderFilters'
import { OrderCard } from '../components/OrderCard'
import { ReviewDialog, type ReviewTarget } from '../components/ReviewDialog'
import { reviewsApi } from '../api/reviewsApi'
import { useMyOrders } from '../hooks/useMyOrders'
import type { Review } from '../types'

export function OrdersPage() {
  const orders = useMyOrders()
  const myReviews = useAsync(() => reviewsApi.mine(), [])
  const [created, setCreated] = useState<Review[]>([])
  const [target, setTarget] = useState<ReviewTarget | null>(null)
  const reviews = [...(myReviews.data ?? []), ...created]

  return (
    <section className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold md:text-4xl">Đơn hàng của tôi</h1>
        <p className="text-muted-foreground">Theo dõi trạng thái xử lý các đơn quà bạn đã đặt.</p>
      </header>

      <OrderFilters onApply={orders.applyFilters} />

      <OrdersContent
        isLoading={orders.isLoading}
        error={orders.error}
        orders={orders.orders}
        isFiltered={orders.isFiltered}
        isLoadingMore={orders.isLoadingMore}
        loadMoreError={orders.loadMoreError}
        hasMore={orders.hasMore}
        onRetry={orders.retry}
        onLoadMore={orders.loadMore}
        reviews={reviews}
        onReview={setTarget}
      />

      <ReviewDialog target={target} onClose={() => setTarget(null)} onCreated={(review) => setCreated((list) => [...list, review])} />
    </section>
  )
}

interface OrdersContentProps {
  isLoading: boolean
  error: string | null
  orders: Parameters<typeof OrderCard>[0]['order'][]
  isFiltered: boolean
  isLoadingMore: boolean
  loadMoreError: string | null
  hasMore: boolean
  reviews: Review[]
  onReview: (target: ReviewTarget) => void
  onRetry: () => void
  onLoadMore: () => void
}

function OrdersContent({
  isLoading,
  error,
  orders,
  isFiltered,
  isLoadingMore,
  loadMoreError,
  hasMore,
  reviews,
  onReview,
  onRetry,
  onLoadMore,
}: OrdersContentProps) {
  if (error) {
    return (
      <div role="alert" className="grid place-items-center gap-3 rounded-card border border-danger/40 p-10 text-center">
        <p className="text-danger">{error}</p>
        <Button variant="outline" onClick={onRetry}>
          Thử lại
        </Button>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Đang tải đơn hàng">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="h-40 animate-pulse rounded-card bg-surface-raised" />
        ))}
      </div>
    )
  }

  if (orders.length === 0) {
    return (
      <div className="grid place-items-center gap-4 py-20 text-center text-muted-foreground">
        <PackageOpen className="size-10" strokeWidth={1.25} />
        {isFiltered ? (
          <p>Không tìm thấy đơn hàng phù hợp. Hãy thử thay đổi hoặc xóa bộ lọc.</p>
        ) : (
          <>
            <p>Bạn chưa có đơn hàng nào.</p>
            <Button asChild>
              <Link to="/products">Chọn quà ngay</Link>
            </Button>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <motion.div
        className="flex flex-col gap-4"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.06 } } }}
      >
        {orders.map((order) => (
          <motion.div
            key={order.id}
            variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <OrderCard order={order} reviews={reviews} onReview={onReview} />
          </motion.div>
        ))}
      </motion.div>

      <div className="flex flex-col items-center gap-3">
        <p className="text-sm text-muted-foreground">Đang hiển thị {orders.length} đơn hàng.</p>
        {loadMoreError && (
          <div role="alert" className="flex flex-col items-center gap-2 text-center">
            <p className="text-sm text-danger">{loadMoreError}</p>
            <Button variant="outline" onClick={onLoadMore}>Thử tải lại</Button>
          </div>
        )}
        {hasMore && !loadMoreError && (
          <Button variant="outline" onClick={onLoadMore} disabled={isLoadingMore}>
            {isLoadingMore ? 'Đang tải đơn hàng…' : 'Tải thêm đơn hàng'}
          </Button>
        )}
      </div>
    </div>
  )
}
