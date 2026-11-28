import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import type { PageResponse, Review } from '@/features/orders/types'
import { RatingStars } from './RatingStars'

interface ReviewListProps {
  page: PageResponse<Review> | undefined
  isLoading: boolean
  error: string | null
  selectedRating: number | null
  onRatingChange: (rating: number | null) => void
  onPageChange: (page: number) => void
  onRetry: () => void
}

/** Đánh giá sản phẩm theo trang và mức sao (gộp mọi biến thể). */
export function ReviewList({ page, isLoading, error, selectedRating, onRatingChange, onPageChange, onRetry }: ReviewListProps) {
  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">Lọc đánh giá theo số sao</legend>
        <div className="flex flex-wrap gap-2">
          <Button variant={selectedRating === null ? 'primary' : 'outline'} aria-pressed={selectedRating === null} onClick={() => onRatingChange(null)}>
            Tất cả
          </Button>
          {[5, 4, 3, 2, 1].map((rating) => (
            <Button
              key={rating}
              variant={selectedRating === rating ? 'primary' : 'outline'}
              aria-pressed={selectedRating === rating}
              aria-label={`${rating} sao`}
              onClick={() => onRatingChange(rating)}
            >
              {rating} sao
            </Button>
          ))}
        </div>
      </fieldset>

      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-danger/40 p-4">
          <p className="text-sm text-danger">{error}</p>
          <Button variant="outline" onClick={onRetry}>Thử tải lại</Button>
        </div>
      ) : isLoading ? (
        <p role="status" aria-busy="true" className="text-sm text-muted-foreground">Đang tải đánh giá…</p>
      ) : !page || page.content.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {selectedRating === null ? 'Chưa có đánh giá nào.' : `Chưa có đánh giá ${selectedRating} sao.`}
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {page.content.map((review) => (
              <li key={review.id} className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{review.userName}</span>
                  <time className="text-xs text-muted-foreground" dateTime={review.createdAt}>
                    {formatDateTime(review.createdAt)}
                  </time>
                </div>
                <RatingStars value={review.rating} />
                {review.title && <p className="font-semibold">{review.title}</p>}
                {review.comment && <p className="text-sm">{review.comment}</p>}
                {review.imageUrls.length > 0 && (
                  <ul aria-label="Ảnh trong đánh giá" className="flex flex-wrap gap-3">
                    {review.imageUrls.map((imageUrl, index) => (
                      <li key={`${review.id}-${imageUrl}`}>
                        <a href={imageUrl} target="_blank" rel="noreferrer" aria-label={`Mở ảnh ${index + 1} của đánh giá từ ${review.userName}`}>
                          <img
                            src={imageUrl}
                            alt={`Ảnh ${index + 1} trong đánh giá từ ${review.userName}`}
                            loading="lazy"
                            className="size-20 rounded-xl object-cover sm:size-24"
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>

          {page.totalPages > 1 && (
            <nav aria-label="Phân trang đánh giá" className="flex flex-wrap items-center justify-center gap-3">
              <Button variant="outline" disabled={page.first} onClick={() => onPageChange(page.page - 1)}>
                Trang trước
              </Button>
              <span className="text-sm text-muted-foreground">
                Trang {page.page + 1} / {page.totalPages} · {page.totalElements} đánh giá
              </span>
              <Button variant="outline" disabled={page.last} onClick={() => onPageChange(page.page + 1)}>
                Trang sau
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
