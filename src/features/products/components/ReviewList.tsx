import { ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Review } from '@/features/orders/types'
import { formatDateTime } from '@/lib/format'
import { RatingStars } from './RatingStars'
import { ReviewImages } from './ReviewImages'

interface ReviewListProps {
  page?: import('@/features/orders/types').PageResponse<Review>
  items?: Review[]
  total?: number
  isLoading: boolean
  error: string | null
  hasMore?: boolean
  isExpanded?: boolean
  selectedRating: number | null
  onRatingChange: (rating: number | null) => void
  onLoadMore?: () => void
  onCollapse?: () => void
  onPageChange?: (page: number) => void
  onRetry: () => void
}

/** Đánh giá theo mức sao; "Xem thêm" nạp trang kế (cộng dồn), "Thu gọn" về trang đầu. */
export function ReviewList({
  page,
  items: suppliedItems,
  total: suppliedTotal,
  isLoading,
  error,
  hasMore: suppliedHasMore,
  isExpanded: suppliedIsExpanded,
  selectedRating,
  onRatingChange,
  onLoadMore,
  onCollapse,
  onPageChange,
  onRetry,
}: ReviewListProps) {
  const items = suppliedItems ?? page?.content ?? []
  const total = suppliedTotal ?? page?.totalElements ?? 0
  const hasMore = suppliedHasMore ?? (!!page && !page.last)
  const isExpanded = suppliedIsExpanded ?? (!!page && page.page > 0)
  const filters: Array<number | null> = [null, 5, 4, 3, 2, 1]
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Lọc đánh giá theo số sao" className="flex flex-wrap gap-2">
        {filters.map((rating) => (
          <Button
            key={rating ?? 'all'}
            size="sm"
            variant={selectedRating === rating ? 'primary' : 'outline'}
            aria-pressed={selectedRating === rating}
            aria-label={rating === null ? 'Tất cả' : `${rating} sao`}
            onClick={() => onRatingChange(rating)}
          >
            {rating === null ? 'Tất cả' : `${rating} sao`}
          </Button>
        ))}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/40 p-4">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" onClick={onRetry}>Thử tải lại</Button>
        </div>
      )}

      {!error && items.length === 0 && (
        <p role={isLoading ? 'status' : undefined} aria-busy={isLoading} className="text-sm text-muted-foreground">
          {isLoading ? 'Đang tải đánh giá…' : selectedRating === null ? 'Chưa có đánh giá nào.' : `Chưa có đánh giá ${selectedRating} sao.`}
        </p>
      )}

      {items.length > 0 && (
        <ul className="grid gap-4 lg:grid-cols-2">
          {items.map((review) => (
            <li key={review.id} className="flex flex-col gap-3 rounded-tl-2xl rounded-br-2xl rounded-tr-md rounded-bl-md border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{review.userName}</span>
                <time className="text-xs text-muted-foreground" dateTime={review.createdAt}>{formatDateTime(review.createdAt)}</time>
              </div>
              <RatingStars value={review.rating} />
              {review.title && <p className="font-semibold">{review.title}</p>}
              {review.comment && <p className="whitespace-pre-line break-words text-sm">{review.comment}</p>}
              <ReviewImages urls={review.imageUrls ?? []} author={review.userName} />
            </li>
          ))}
        </ul>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="text-sm text-muted-foreground">Đang hiện {items.length} / {total} đánh giá</span>
          {page && onPageChange && (
            <>
              <Button variant="outline" disabled={page.first} onClick={() => onPageChange(page.page - 1)}>Trang trước</Button>
              <span className="text-sm text-muted-foreground">Trang {page.page + 1} / {page.totalPages} · {page.totalElements} đánh giá</span>
              <Button variant="outline" disabled={page.last} onClick={() => onPageChange(page.page + 1)}>Trang sau</Button>
            </>
          )}
          {hasMore && onLoadMore && (
            <Button variant="outline" disabled={isLoading} onClick={onLoadMore}>
              <ChevronDown /> {isLoading ? 'Đang tải…' : 'Xem thêm'}
            </Button>
          )}
          {isExpanded && (
            <Button variant="ghost" onClick={onCollapse}>
              <ChevronUp /> Thu gọn
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
