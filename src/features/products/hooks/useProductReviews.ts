import { useCallback, useEffect, useState } from 'react'
import { reviewsApi } from '@/features/orders/api/reviewsApi'
import type { Review } from '@/features/orders/types'

/** Đánh giá của sản phẩm, cộng dồn theo trang: "Xem thêm" nạp trang kế, "Thu gọn" quay về trang đầu. */
export function useProductReviews(productId: string, pageSize = 6) {
  const [rating, setRatingState] = useState<number | null>(null)
  const [pages, setPages] = useState<Review[][]>([])
  const [meta, setMeta] = useState({ page: 0, totalPages: 0, totalElements: 0 })
  const [target, setTarget] = useState(0)
  const [status, setStatus] = useState<{ isLoading: boolean; error: string | null }>({ isLoading: true, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setStatus({ isLoading: true, error: null })
    reviewsApi
      .listForProduct(productId, { page: target, size: pageSize, ...(rating !== null && { rating }) })
      .then((result) => {
        if (cancelled) return
        setPages((previous) => (target === 0 ? [result.content] : [...previous.slice(0, target), result.content]))
        setMeta({ page: result.page, totalPages: result.totalPages, totalElements: result.totalElements })
        setStatus({ isLoading: false, error: null })
      })
      .catch((err: unknown) => {
        if (!cancelled) setStatus({ isLoading: false, error: err instanceof Error ? err.message : 'Đã có lỗi xảy ra' })
      })
    return () => {
      cancelled = true
    }
  }, [productId, pageSize, rating, target, version])

  const setRating = useCallback((next: number | null) => {
    setPages([])
    setTarget(0)
    setRatingState(next)
  }, [])

  return {
    items: pages.flat(),
    total: meta.totalElements,
    hasMore: meta.page + 1 < meta.totalPages,
    isExpanded: target > 0,
    rating,
    setRating,
    loadMore: () => setTarget(meta.page + 1),
    collapse: () => {
      setPages((previous) => previous.slice(0, 1))
      setTarget(0)
    },
    reload: () => setVersion((value) => value + 1),
    ...status,
  }
}
