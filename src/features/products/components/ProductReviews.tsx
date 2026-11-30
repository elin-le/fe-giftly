import { RatingStars } from './RatingStars'
import { ReviewList } from './ReviewList'
import { useProductReviews } from '../hooks/useProductReviews'

interface ProductReviewsProps {
  productId: string
  ratingAverage: number | null
  reviewCount: number
}

/** Mục "Đánh giá": điểm trung bình bên trái, danh sách bên phải. */
export function ProductReviews({ productId, ratingAverage, reviewCount }: ProductReviewsProps) {
  const reviews = useProductReviews(productId)
  return (
    <section aria-labelledby="reviews-heading" className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-2 lg:sticky lg:top-24 lg:self-start">
        <h2 id="reviews-heading" className="text-2xl font-bold">Đánh giá</h2>
        <p className="text-5xl font-bold">{(reviewCount === 0 || ratingAverage === null ? 0 : ratingAverage).toFixed(1)}</p>
        <RatingStars value={ratingAverage} count={reviewCount} />
      </div>
      <ReviewList
        items={reviews.items}
        total={reviews.total}
        isLoading={reviews.isLoading}
        error={reviews.error}
        hasMore={reviews.hasMore}
        isExpanded={reviews.isExpanded}
        selectedRating={reviews.rating}
        onRatingChange={reviews.setRating}
        onLoadMore={reviews.loadMore}
        onCollapse={reviews.collapse}
        onRetry={reviews.reload}
      />
    </section>
  )
}
