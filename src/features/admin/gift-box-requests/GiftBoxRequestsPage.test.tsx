import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { giftBoxApi } from '@/features/gift-builder/api/giftBoxApi'
import type { GiftBoxLine, GiftBoxRequest, GiftBoxReviewDecision, GiftBoxReviewStatus } from '@/features/gift-builder/types'
import { GiftBoxRequestsPage } from './GiftBoxRequestsPage'

vi.mock('@/features/gift-builder/api/giftBoxApi', () => ({ giftBoxApi: { listRequests: vi.fn(), decide: vi.fn() } }))

const line = (name: string, role: GiftBoxLine['role']): GiftBoxLine => ({
  variantId: name, productId: name, productName: name, optionLabel: null, productType: role === 'BOX' ? 'READY_MADE_GIFT_BOX' : 'REGULAR',
  role, listPrice: 50000, unitPrice: 50000, isComplimentary: false, quantity: 1, messageText: null, messageRenderingMethod: null,
})

const makeRequest = (reviewStatus: GiftBoxReviewStatus): GiftBoxRequest => ({
  id: 'g1',
  customer: { id: 'u1', fullName: 'Lan Anh', email: 'user@giftly.vn', phone: '0901234567' },
  view: {
    id: 'g1', box: line('Hộp S', 'BOX'), items: [line('Bánh quy', 'PRODUCT')], price: 100000, returnPolicy: 'NO_RETURN', advancePaymentPercent: 0,
    reviewStatus, reviewNote: null, capacityRatio: 110, requiresReview: true, overflowPercent: 10, capacityEstimate: null,
  },
  inner: null, maxWeight: null, orderId: null, orderNumber: null, updatedAt: '2026-01-01T00:00:00',
})

const STATUS_OF: Record<GiftBoxReviewDecision['decision'], GiftBoxReviewStatus> = { APPROVED: 'APPROVED', REJECTED: 'REJECTED', REVISION_REQUIRED: 'REVISION_REQUIRED' }
const requestPage = (content: GiftBoxRequest[]) => ({
  content, page: 0, size: 20, totalElements: content.length, totalPages: 1, first: true, last: true,
})

describe('GiftBoxRequestsPage', () => {
  beforeEach(() => {
    let current = makeRequest('PENDING')
    vi.mocked(giftBoxApi.listRequests).mockImplementation(async () => requestPage([current]))
    vi.mocked(giftBoxApi.decide).mockImplementation(async (_id, decision) => {
      current = makeRequest(STATUS_OF[decision.decision])
      return current
    })
  })

  it('hiện yêu cầu chờ duyệt, mở chi tiết thấy cách liên hệ khách', async () => {
    const user = userEvent.setup()
    render(<GiftBoxRequestsPage />)
    expect(await screen.findByText('Chờ duyệt')).toBeInTheDocument()
    expect(screen.getByText(/1 yêu cầu · 1 đang chờ trên trang này/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Xem chi tiết' }))
    expect(await screen.findByText(/user@giftly.vn/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Duyệt' })).toBeInTheDocument()
  })

  it('duyệt xong thì đổi trạng thái và hết cần xem xét', async () => {
    const user = userEvent.setup()
    render(<GiftBoxRequestsPage />)
    await user.click(await screen.findByRole('button', { name: 'Xem chi tiết' }))
    await user.click(await screen.findByRole('button', { name: 'Duyệt' }))
    expect(await screen.findByText('Đã duyệt')).toBeInTheDocument()
    expect(screen.getByText(/0 đang chờ trên trang này/)).toBeInTheDocument()
  })

  it('từ chối bắt buộc có lý do', async () => {
    const user = userEvent.setup()
    render(<GiftBoxRequestsPage />)
    await user.click(await screen.findByRole('button', { name: 'Xem chi tiết' }))
    await user.click(await screen.findByRole('button', { name: 'Từ chối…' }))
    const submit = screen.getByRole('button', { name: 'Từ chối' })
    expect(submit).toBeDisabled()
    await user.type(screen.getByLabelText(/Lý do/), 'Hộp hơi chật, bạn đổi sang hộp M nhé')
    await user.click(submit)
    expect(await screen.findByText('Đã từ chối')).toBeInTheDocument()
  })

  it('hiện lỗi API thay vì thông báo danh sách rỗng khi không tải được yêu cầu', async () => {
    vi.mocked(giftBoxApi.listRequests).mockRejectedValueOnce(new Error('Không tải được yêu cầu'))
    render(<GiftBoxRequestsPage />)
    expect(await screen.findByText('Không tải được yêu cầu')).toBeInTheDocument()
    expect(screen.queryByText('Chưa có yêu cầu hộp quà nào.')).not.toBeInTheDocument()
  })

  it('lọc theo trạng thái và tải trang được chọn từ BE', async () => {
    vi.mocked(giftBoxApi.listRequests).mockImplementation(async ({ page, size, status }) => ({
      content: [makeRequest(status ?? 'PENDING')],
      page,
      size,
      totalElements: 21,
      totalPages: 2,
      first: page === 0,
      last: page === 1,
    }))
    const user = userEvent.setup()
    render(<GiftBoxRequestsPage />)
    await waitFor(() => expect(giftBoxApi.listRequests).toHaveBeenCalledWith({ page: 0, size: 20 }))

    await user.click(screen.getByRole('combobox', { name: 'Trạng thái' }))
    await user.click(screen.getByRole('option', { name: 'Đã duyệt' }))
    await waitFor(() => expect(giftBoxApi.listRequests).toHaveBeenLastCalledWith({ page: 0, size: 20, status: 'APPROVED' }))

    await user.click(screen.getByRole('button', { name: 'Go to page 2' }))
    await waitFor(() => expect(giftBoxApi.listRequests).toHaveBeenLastCalledWith({ page: 1, size: 20, status: 'APPROVED' }))
  })

  it('yêu cầu chỉnh sửa cũng bắt buộc có lý do và đổi trạng thái sang cần chỉnh lại', async () => {
    const user = userEvent.setup()
    render(<GiftBoxRequestsPage />)
    await user.click(await screen.findByRole('button', { name: 'Xem chi tiết' }))
    await user.click(await screen.findByRole('button', { name: 'Yêu cầu chỉnh sửa…' }))
    const submit = screen.getByRole('button', { name: 'Gửi yêu cầu chỉnh sửa' })
    expect(submit).toBeDisabled()
    await user.type(screen.getByLabelText(/Lý do/), 'Bớt 1 món hoặc đổi hộp lớn hơn')
    await user.click(submit)
    expect(await screen.findByText('Cần khách chỉnh lại')).toBeInTheDocument()
  })
})
