import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from '@/components/ui/toaster'
import type { PageResponse } from '@/features/orders/types'
import { adminApi } from '../api/adminApi'
import type { AdminCustomer, AdminReview } from './types'
import { CustomersPage } from './CustomersPage'
import { ReviewsPage } from './ReviewsPage'

vi.mock('../api/adminApi', () => ({
  adminApi: { customers: vi.fn(), setCustomerStatus: vi.fn(), reviews: vi.fn(), deleteReview: vi.fn() },
}))

const customer: AdminCustomer = { id: 'u1', fullName: 'Lan Anh', email: 'lan@giftly.vn', phone: null, status: 'ACTIVE', orderCount: 2, totalSpent: 500000, lastOrderAt: null }
const review = (id: string): AdminReview => ({
  id, userId: 'u1', userName: 'lan', productId: 'p1', productName: 'Nến thơm', productVariantId: null, orderItemId: null,
  orderItemComponentId: null, rating: 5, title: 'Tốt', comment: 'Rất thơm', imageUrls: [], createdAt: '2026-01-01T00:00:00',
})

describe('trang quản trị Khách hàng & Đánh giá', () => {
  beforeEach(() => {
    vi.mocked(adminApi.customers).mockResolvedValue([customer])
    vi.mocked(adminApi.setCustomerStatus).mockResolvedValue({ ...customer, status: 'INACTIVE' })
    vi.mocked(adminApi.reviews).mockResolvedValue({
      content: [review('r1'), review('r2')],
      page: 0,
      size: 20,
      totalElements: 22,
      totalPages: 2,
      first: true,
      last: false,
    } satisfies PageResponse<AdminReview>)
    vi.mocked(adminApi.deleteReview).mockResolvedValue(undefined)
  })

  it('khách hàng: tìm kiếm và khoá tài khoản', async () => {
    const user = userEvent.setup()
    render(<><Toaster /><CustomersPage /></>)
    const table = await screen.findByRole('table', { name: 'Danh sách khách hàng' })
    expect(await within(table).findByText('lan@giftly.vn')).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Tìm theo/), 'khongcoai')
    expect(await screen.findByText('Chưa có dữ liệu.')).toBeInTheDocument()
    await user.clear(screen.getByLabelText(/Tìm theo/))
    vi.mocked(adminApi.customers).mockResolvedValue([{ ...customer, status: 'INACTIVE' }])
    await user.click(await screen.findByRole('button', { name: /^Khoá / }))
    expect(adminApi.setCustomerStatus).toHaveBeenCalledWith('u1', 'INACTIVE')
    expect(await screen.findByText('Đã khoá tài khoản')).toBeInTheDocument()
    expect((await screen.findAllByRole('button', { name: /^Mở khoá / })).length).toBeGreaterThan(0)
  })

  it('đánh giá: xoá cần xác nhận rồi gọi API', async () => {
    const user = userEvent.setup()
    render(<><Toaster /><ReviewsPage /></>)
    const table = await screen.findByRole('table', { name: 'Danh sách đánh giá' })
    await user.click((await within(table).findAllByRole('button', { name: /^Xoá đánh giá/ }))[0]!)
    expect(adminApi.deleteReview).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Xoá' }))
    expect(adminApi.deleteReview).toHaveBeenCalledWith('r1')
    expect(await screen.findByText('Đã xoá đánh giá')).toBeInTheDocument()
  })

  it('đánh giá: tải trang tiếp theo từ BE và hiển thị ảnh review', async () => {
    const user = userEvent.setup()
    vi.mocked(adminApi.reviews).mockResolvedValue({
      content: [{ ...review('r1'), imageUrls: ['https://cdn.example/review.jpg'] }],
      page: 0,
      size: 20,
      totalElements: 21,
      totalPages: 2,
      first: true,
      last: false,
    })
    render(<><Toaster /><ReviewsPage /></>)

    expect(await screen.findByRole('img', { name: 'Ảnh 1 trong đánh giá của lan' })).toHaveAttribute('src', 'https://cdn.example/review.jpg')
    await user.click(screen.getByRole('button', { name: 'Go to next page' }))
    expect(adminApi.reviews).toHaveBeenLastCalledWith({ page: 1, size: 20 })
  })

  it('hiện lỗi khi BE trả lỗi', async () => {
    vi.mocked(adminApi.customers).mockRejectedValue(new Error('Máy chủ lỗi'))
    render(<><Toaster /><CustomersPage /></>)
    expect(await screen.findByText(/Máy chủ lỗi/)).toBeInTheDocument()
  })
})
