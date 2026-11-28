import { fireEvent, render, screen } from '@testing-library/react'
import type { PageResponse, Review } from '@/features/orders/types'
import { ReviewList } from './ReviewList'

const review: Review = {
  id: 'r1',
  userId: 'u1',
  userName: 'An',
  productId: 'p1',
  productVariantId: 'v1',
  orderItemId: null,
  orderItemComponentId: null,
  rating: 5,
  title: 'Rất đẹp',
  comment: 'Đóng gói cẩn thận.',
  imageUrls: ['https://cdn.example/review.jpg'],
  createdAt: '2026-01-01T00:00:00.000Z',
}

const page: PageResponse<Review> = {
  content: [review],
  page: 0,
  size: 1,
  totalElements: 2,
  totalPages: 2,
  first: true,
  last: false,
}

describe('ReviewList', () => {
  it('hiển thị ảnh và phân trang review từ response', () => {
    const onPageChange = vi.fn()
    render(
      <ReviewList
        page={page}
        isLoading={false}
        error={null}
        selectedRating={null}
        onRatingChange={vi.fn()}
        onPageChange={onPageChange}
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByRole('img', { name: 'Ảnh 1 trong đánh giá từ An' })).toHaveAttribute('src', review.imageUrls[0])
    expect(screen.getByText('Trang 1 / 2 · 2 đánh giá')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it('hiển thị lỗi và cho phép thử tải lại', () => {
    const onRetry = vi.fn()
    render(
      <ReviewList
        page={undefined}
        isLoading={false}
        error="Mất kết nối"
        selectedRating={null}
        onRatingChange={vi.fn()}
        onPageChange={vi.fn()}
        onRetry={onRetry}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Mất kết nối')
    fireEvent.click(screen.getByRole('button', { name: 'Thử tải lại' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
