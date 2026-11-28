import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { reviewsApi } from '../api/reviewsApi'
import type { Review } from '../types'
import { ReviewDialog } from './ReviewDialog'
import { uploadsApi } from '@/features/products/api/uploadsApi'

const createdReview: Review = {
  id: 'r1',
  userId: 'u1',
  userName: 'An',
  productId: 'p1',
  productVariantId: 'v1',
  orderItemId: 'i1',
  orderItemComponentId: null,
  rating: 5,
  title: null,
  comment: null,
  imageUrls: ['https://cdn.example/review-1.jpg'],
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('ReviewDialog', () => {
  beforeEach(() => {
    vi.spyOn(uploadsApi, 'reviewImage').mockImplementation(async (file) => ({
      imageUrl: `https://cdn.example/${file.name}`,
      secureUrl: `https://cdn.example/${file.name}`,
      publicId: `giftly/reviews/${file.name}`,
    }))
    vi.spyOn(reviewsApi, 'create').mockResolvedValue(createdReview)
  })

  afterEach(() => vi.restoreAllMocks())

  it('upload tối đa ba ảnh lên Cloudinary và gửi metadata cùng review JSON', async () => {
    const user = userEvent.setup()
    const onCreated = vi.fn()
    const onClose = vi.fn()
    render(<ReviewDialog target={{ name: 'Nến thơm', source: { orderItemId: 'i1' } }} onClose={onClose} onCreated={onCreated} />)

    await user.click(screen.getByRole('radio', { name: '5 sao' }))
    await user.upload(
      screen.getByLabelText(/Ảnh đánh giá/),
      [
        new File(['one'], 'one.png', { type: 'image/png' }),
        new File(['two'], 'two.png', { type: 'image/png' }),
        new File(['three'], 'three.png', { type: 'image/png' }),
        new File(['four'], 'four.png', { type: 'image/png' }),
      ],
    )

    await waitFor(() => expect(uploadsApi.reviewImage).toHaveBeenCalledTimes(3))
    expect(await screen.findAllByRole('img', { name: /Ảnh đánh giá/ })).toHaveLength(3)
    expect(screen.getByRole('alert')).toHaveTextContent('tối đa 3 ảnh')

    await user.click(screen.getByRole('button', { name: 'Gửi đánh giá' }))
    await waitFor(() =>
      expect(reviewsApi.create).toHaveBeenCalledWith({
        orderItemId: 'i1',
        rating: 5,
        images: [
          { publicId: 'giftly/reviews/one.png', secureUrl: 'https://cdn.example/one.png' },
          { publicId: 'giftly/reviews/two.png', secureUrl: 'https://cdn.example/two.png' },
          { publicId: 'giftly/reviews/three.png', secureUrl: 'https://cdn.example/three.png' },
        ],
      }),
    )
    expect(onCreated).toHaveBeenCalledWith(createdReview)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('từ chối tệp không phải ảnh mà không gọi Cloudinary', async () => {
    render(<ReviewDialog target={{ name: 'Nến thơm', source: { orderItemId: 'i1' } }} onClose={vi.fn()} onCreated={vi.fn()} />)
    const file = new File(['text'], 'note.txt', { type: 'text/plain' })
    fireEvent.change(screen.getByLabelText(/Ảnh đánh giá/), { target: { files: [file] } })

    expect(await screen.findByRole('alert')).toHaveTextContent('Chỉ nhận ảnh')
    expect(uploadsApi.reviewImage).not.toHaveBeenCalled()
  })
})
