import { apiClient } from '@/api/client'
import { ensureArray } from '@/api/ensureArray'
import { ensureObject } from '@/api/ensureObject'
import type { PageResponse, ProductReviewQuery, Review, ReviewPayload } from '../types'

export const reviewsApi = {
  /** Đánh giá công khai của một sản phẩm (gộp mọi biến thể). */
  listForProduct: (productId: string, query: ProductReviewQuery) =>
    apiClient
      .get<unknown>(`/products/${productId}/reviews`, {
        params: {
          page: query.page,
          size: query.size,
          sort: 'createdAt,desc',
          ...(query.rating !== undefined && { rating: query.rating }),
        },
      })
      .then((res) =>
        ensureObject<PageResponse<Review>>(res.data, ['content', 'page', 'size', 'totalElements', 'totalPages', 'first', 'last']),
      ),

  mine: () => apiClient.get<unknown>('/reviews/mine').then((res) => ensureArray<Review>(res.data)),

  create: (payload: ReviewPayload) =>
    apiClient.post<unknown>('/reviews', payload).then((res) => ensureObject<Review>(res.data, ['id', 'rating'])),
}
