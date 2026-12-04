import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ApiError } from '@/api/errors'
import { addressesApi } from '@/features/addresses/api/addressesApi'
import { productsApi } from '@/features/products/api/productsApi'
import { GiftBuilderActionsProvider, type GiftBuilderActions } from '../GiftBuilderActionsContext'
import type { Order } from '@/features/orders/types'
import type { GiftBoxView } from '../types'
import { useAuthStore } from '@/stores/authStore'
import { giftBoxApi } from '../api/giftBoxApi'
import { useGiftBuilderStore } from '../giftBuilderStore'
import { makeVariant } from '@/features/products/testUtils'
import { CATEGORIES, entryOf, makeAccessory, makeBox, makeCard, makeGift } from '../testUtils'
import { GiftBuilderPage } from './GiftBuilderPage'

vi.mock('@/features/products/api/productsApi', () => ({ productsApi: { list: vi.fn(), categories: vi.fn() } }))
vi.mock('@/features/addresses/api/addressesApi', () => ({ addressesApi: { list: vi.fn(), create: vi.fn(), provinces: vi.fn().mockResolvedValue([]), communes: vi.fn().mockResolvedValue([]) } }))
vi.mock('../api/giftBoxApi', () => ({ giftBoxApi: { create: vi.fn(), purchase: vi.fn() } }))

const bigBox = makeBox({
  id: 'b2', name: 'Hộp Lớn',
  variants: [makeVariant({ id: 'bv2', productId: 'b2', sku: 'BOX-L', price: 130000, stockQuantity: 10, giftBoxDetail: { inner: { length: 30, width: 30, height: 12, unit: 'CM' }, maxWeight: { value: 5, unit: 'KG' } } })],
})

const variantImage = (id: string, productVariantId: string) => ({
  id,
  imageUrl: `http://cdn/${id}.jpg`,
  secureUrl: `https://cdn/${id}.jpg`,
  publicId: id,
  isThumbnail: true,
  productVariantId,
})

const catalog = [
  makeBox({ id: 'b1', name: 'Hộp Nhỏ', images: [variantImage('box-small', 'bv1')] }),
  bigBox,
  makeAccessory({ id: 'w1', name: 'Giấy kraft', images: [variantImage('wrap', 'w1-v')] }),
  makeCard({ id: 'k1', name: 'Thiệp viết tay', images: [variantImage('card', 'k1-v')] }),
  makeGift({ id: 'g1', name: 'Trà thảo mộc', images: [variantImage('tea', 'gv1')] }),
  makeGift({
    id: 'g2', name: 'Bánh quy bơ',
    variants: [makeVariant({ id: 'gv2', productId: 'g2', sku: 'COOKIE', price: 95000, stockQuantity: 1, dimensions: { length: 10, width: 10, height: 5, unit: 'CM' }, weight: { value: 100, unit: 'G' } })],
  }),
]

const view: GiftBoxView = {
  id: 'gb1',
  box: {
    variantId: 'bv1', productId: 'b1', productName: 'Hộp Nhỏ', optionLabel: null, productType: 'READY_MADE_GIFT_BOX',
    role: 'BOX', listPrice: 90000, unitPrice: 90000, isComplimentary: false, quantity: 1, messageText: null, messageRenderingMethod: null,
  },
  items: [],
  price: 90000,
  returnPolicy: 'RETURNABLE',
  advancePaymentPercent: 0,
  reviewStatus: 'APPROVED',
  reviewNote: null,
  capacityRatio: null,
  requiresReview: false,
  overflowPercent: 0,
  capacityEstimate: null,
}
const addresses = [{ id: 'a1', recipientName: 'Nguyễn An', phone: '0901234567', addressLine: '12 Lê Lợi', ward: null, district: 'Quận 1', city: null, isDefault: true }]
const order: Order = {
  id: 'o1', userId: 'u1', customer: { id: 'u1', fullName: 'An', email: 'an@example.com' },
  address: { ...addresses[0]!, isDefault: true }, orderNumber: 'GFT-001', subtotal: 100000, shippingFee: 0,
  totalAmount: 100000, requiredAdvanceAmount: null, status: 'PENDING_CONFIRMATION', orderedAt: '2026-11-27T00:00:00Z',
  items: [], payments: [],
}
const user = { id: 'u1', email: 'an@example.com', fullName: 'An', phone: null, status: 'ACTIVE' as const, roles: ['ROLE_USER' as const] }

const renderAt = (
  entry: string | { pathname: string; state: unknown },
  actions: GiftBuilderActions = {
    removeItem: vi.fn().mockResolvedValue(undefined),
    removingVariantId: null,
    capacityEstimate: null,
    capacityEstimateStatus: 'unavailable',
    clearAfterPurchase: vi.fn().mockResolvedValue(undefined),
  },
) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <GiftBuilderActionsProvider value={actions}>
        <Routes>
          <Route path="/builder" element={<GiftBuilderPage />} />
          <Route path="/orders" element={<p>Trang đơn hàng</p>} />
          <Route path="/signin" element={<p>Trang đăng nhập</p>} />
        </Routes>
      </GiftBuilderActionsProvider>
    </MemoryRouter>,
  )

const renderPage = (state?: unknown, actions?: GiftBuilderActions) =>
  renderAt(state === undefined ? '/builder' : { pathname: '/builder', state }, actions)

/** Chọn hộp nhỏ + 1 trà rồi tới bước hoàn tất. */
async function buildBoxAndReview(actor: ReturnType<typeof userEvent.setup>) {
  await actor.click(await screen.findByRole('radio', { name: /Hộp Nhỏ/ }))
  await actor.click(screen.getByRole('button', { name: /Tiếp tục/ }))
  await actor.click(await screen.findByRole('button', { name: 'Tăng Trà thảo mộc' }))
  await actor.click(screen.getByRole('button', { name: 'Tăng Trà thảo mộc' }))
  await actor.click(screen.getByRole('button', { name: 'Tăng Trà thảo mộc' }))
  await actor.click(screen.getByRole('button', { name: /Tiếp tục/ }))
  await actor.click(await screen.findByRole('button', { name: /Giấy kraft/ }))
  await actor.click(screen.getByRole('button', { name: /Thiệp viết tay/ }))
  await actor.type(screen.getByLabelText(/Lời chúc cho Thiệp viết tay/), '  Chúc mừng!  ')
  await actor.click(screen.getByRole('button', { name: /Tiếp tục/ }))
}

describe('GiftBuilderPage', () => {
  beforeEach(() => {
    vi.mocked(productsApi.list).mockResolvedValue(catalog)
    vi.mocked(productsApi.categories).mockResolvedValue(CATEGORIES)
    vi.mocked(giftBoxApi.create).mockReset().mockResolvedValue(view)
    vi.mocked(giftBoxApi.purchase).mockReset().mockResolvedValue(order)
    vi.mocked(addressesApi.list).mockReset().mockResolvedValue(addresses)
    useGiftBuilderStore.getState().reset()
    useAuthStore.getState().signOut()
  })

  it('chỉ cho đi tiếp sau khi chọn hộp', async () => {
    const actor = userEvent.setup()
    renderPage()
    const next = await screen.findByRole('button', { name: /Tiếp tục/ })
    expect(screen.getByAltText('Hộp Nhỏ')).toHaveAttribute('src', 'https://cdn/box-small.jpg')
    expect(next).toBeDisabled()
    await actor.click(screen.getByRole('radio', { name: /Hộp Nhỏ/ }))
    await waitFor(() => expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe('bv1'))
    await waitFor(() => expect(screen.getByRole('button', { name: /Tiếp tục/ })).toBeEnabled())
  })

  it('giữ món đã gom và vẫn bắt đầu ở bước chọn hộp', async () => {
    useGiftBuilderStore.getState().addItem(entryOf(catalog[4]!))
    renderPage()

    expect(await screen.findByRole('radio', { name: /Hộp Nhỏ/ })).toBeInTheDocument()
    expect(useGiftBuilderStore.getState().draft.box).toBeNull()
    expect(useGiftBuilderStore.getState().draft.items.map((item) => item.variantId)).toEqual(['gv1'])
  })

  it('xem lại những món đã gom trước khi yêu cầu chọn hộp từ liên kết header', async () => {
    const actor = userEvent.setup()
    useGiftBuilderStore.getState().addItem(entryOf(catalog[4]!))
    renderAt('/builder?draft=1')

    expect(await screen.findByRole('heading', { name: 'Hộp đang gom' })).toBeInTheDocument()
    expect(screen.getByText('Trà thảo mộc')).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /Hộp Nhỏ/ })).not.toBeInTheDocument()
    await actor.click(screen.getByRole('button', { name: 'Chọn hộp để tiếp tục' }))
    expect(await screen.findByRole('radio', { name: /Hộp Nhỏ/ })).toBeInTheDocument()
  })

  it('xem lại hộp đã chọn và các món trước khi tiếp tục chọn thêm món', async () => {
    const actor = userEvent.setup()
    useGiftBuilderStore.getState().chooseBox(entryOf(catalog[0]!))
    useGiftBuilderStore.getState().addItem(entryOf(catalog[4]!))
    renderAt('/builder?draft=1')

    expect(await screen.findByText('Hộp Nhỏ')).toBeInTheDocument()
    expect(screen.getByText('Trà thảo mộc')).toBeInTheDocument()
    await actor.click(screen.getByRole('button', { name: 'Tiếp tục thiết kế' }))
    expect(await screen.findByRole('button', { name: 'Tăng Trà thảo mộc' })).toBeInTheDocument()
  })

  it('lets customers choose a different box without losing gathered items', async () => {
    const actor = userEvent.setup()
    useGiftBuilderStore.getState().chooseBox(entryOf(catalog[0]!))
    useGiftBuilderStore.getState().addItem(entryOf(catalog[4]!))
    renderAt('/builder?draft=1')

    await actor.click(await screen.findByRole('button', { name: 'Đổi hộp' }))
    await actor.click(await screen.findByRole('radio', { name: /Hộp Lớn/ }))

    expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe('bv2')
    expect(useGiftBuilderStore.getState().draft.items.map((item) => item.variantId)).toEqual(['gv1'])
  })

  it('nếu đã chọn hộp trên trang sản phẩm thì mở bước chọn món với hộp đó', async () => {
    useGiftBuilderStore.getState().chooseBox(entryOf(catalog[0]!))
    renderPage()

    expect(await screen.findByRole('button', { name: 'Tăng Trà thảo mộc' })).toBeInTheDocument()
    expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe('bv1')
    expect(screen.queryByRole('radio', { name: /Hộp Nhỏ/ })).not.toBeInTheDocument()
  })

  it('cần có món mới đi tiếp và không thêm quá tồn kho', async () => {
    const actor = userEvent.setup()
    renderPage()
    await actor.click(await screen.findByRole('radio', { name: /Hộp Nhỏ/ }))
    await actor.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    expect(await screen.findByRole('button', { name: 'Tăng Trà thảo mộc' })).toBeInTheDocument()
    expect(screen.getByAltText('Trà thảo mộc')).toHaveAttribute('src', 'https://cdn/tea.jpg')

    await actor.click(screen.getByRole('button', { name: 'Tăng Trà thảo mộc' }))
    await actor.click(screen.getByRole('button', { name: 'Giảm Trà thảo mộc' }))
    expect(screen.getByRole('button', { name: /Tiếp tục/ })).toBeDisabled()

    await actor.click(screen.getByRole('button', { name: 'Tăng Bánh quy bơ' }))
    expect(screen.getByRole('button', { name: 'Tăng Bánh quy bơ' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Tiếp tục/ })).toBeEnabled()
  })

  it('chưa đăng nhập: chuyển tới đăng nhập để mua và giữ nguyên bản nháp', async () => {
    const actor = userEvent.setup()
    renderPage()
    await buildBoxAndReview(actor)
    await actor.click(await screen.findByRole('button', { name: /Đăng nhập để đặt mua/ }))

    expect(await screen.findByText('Trang đăng nhập')).toBeInTheDocument()
    expect(giftBoxApi.create).not.toHaveBeenCalled()
    expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe('bv1')
  })

  it('đã đăng nhập: lưu cấu hình, mua trực tiếp với địa chỉ và sang danh sách đơn', async () => {
    useAuthStore.getState().setSession({ accessToken: 't', user })
    const clearAfterPurchase = vi.fn().mockImplementation(async () => useGiftBuilderStore.getState().reset())
    const actor = userEvent.setup()
    renderPage(undefined, {
      removeItem: vi.fn().mockResolvedValue(undefined),
      removingVariantId: null,
      capacityEstimate: null,
      capacityEstimateStatus: 'unavailable',
      clearAfterPurchase,
    })
    await buildBoxAndReview(actor)
    await actor.click(await screen.findByRole('button', { name: /Đặt mua hộp quà/ }))

    expect(await screen.findByText('Trang đơn hàng')).toBeInTheDocument()
    expect(giftBoxApi.create).toHaveBeenCalledWith({
      boxVariantId: 'bv1',
      items: [
        { productVariantId: 'gv1', quantity: 3 },
        { productVariantId: 'w1-v', quantity: 1 },
        { productVariantId: 'k1-v', quantity: 1, messageText: 'Chúc mừng!', messageRenderingMethod: 'HANDWRITTEN' },
      ],
    })
    expect(giftBoxApi.purchase).toHaveBeenCalledWith('gb1', 'a1', expect.any(String))
    expect(clearAfterPurchase).toHaveBeenCalledOnce()
    expect(useGiftBuilderStore.getState().draft.box).toBeNull()
  })

  it('hiện lỗi từ server và giữ bản nháp để thử lại', async () => {
    useAuthStore.getState().setSession({ accessToken: 't', user })
    vi.mocked(giftBoxApi.create).mockRejectedValue(new ApiError('"Trà thảo mộc" chỉ còn 0 sản phẩm', 409))
    const actor = userEvent.setup()
    renderPage()
    await buildBoxAndReview(actor)
    await actor.click(await screen.findByRole('button', { name: /Đặt mua hộp quà/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('chỉ còn 0 sản phẩm')
    expect(screen.getByRole('button', { name: /Đặt mua hộp quà/ })).toBeEnabled()
    expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe('bv1')
  })

  it('nếu purchase lỗi thì retry dùng lại config đã lưu thay vì tạo config trùng', async () => {
    useAuthStore.getState().setSession({ accessToken: 't', user })
    vi.mocked(giftBoxApi.purchase)
      .mockRejectedValueOnce(new ApiError('Không thể đặt mua lúc này', 409))
      .mockResolvedValueOnce(order)
    const actor = userEvent.setup()
    renderPage()
    await buildBoxAndReview(actor)
    await actor.click(await screen.findByRole('button', { name: /Đặt mua hộp quà/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Không thể đặt mua lúc này')

    await actor.click(screen.getByRole('button', { name: /Đặt mua hộp quà/ }))
    expect(await screen.findByText('Trang đơn hàng')).toBeInTheDocument()
    expect(giftBoxApi.create).toHaveBeenCalledTimes(1)
    expect(giftBoxApi.purchase).toHaveBeenCalledTimes(2)
  })

  it('phụ kiện hiện "Miễn phí", thiệp tính theo giá bán; chỉ hiện ô lời chúc khi chọn thiệp', async () => {
    const actor = userEvent.setup()
    renderPage()
    await actor.click(await screen.findByRole('radio', { name: /Hộp Nhỏ/ }))
    await actor.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    await actor.click(await screen.findByRole('button', { name: 'Tăng Trà thảo mộc' }))
    await actor.click(screen.getByRole('button', { name: /Tiếp tục/ }))

    expect(await screen.findByRole('button', { name: /Giấy kraft.*Miễn phí/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Thiệp viết tay.*45\.000/ })).toBeInTheDocument()
    expect(screen.getByAltText('Giấy kraft')).toHaveAttribute('src', 'https://cdn/wrap.jpg')
    expect(screen.queryByLabelText(/Lời chúc cho/)).not.toBeInTheDocument()
    await actor.click(screen.getByRole('button', { name: /Thiệp viết tay/ }))
    expect(screen.getByLabelText(/Lời chúc cho Thiệp viết tay/)).toBeInTheDocument()
  })

  it('báo lỗi tải sản phẩm và cho phép thử lại', async () => {
    vi.mocked(productsApi.list).mockRejectedValueOnce(new Error('Mất kết nối')).mockResolvedValueOnce(catalog)
    const actor = userEvent.setup()
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối')
    await actor.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(await screen.findByRole('radio', { name: /Hộp Nhỏ/ })).toBeInTheDocument()
  })

  it('báo khi chưa có hộp quà nào', async () => {
    vi.mocked(productsApi.list).mockResolvedValue([makeGift()])
    renderPage()
    expect(await screen.findByText('Hiện chưa có hộp quà nào để thiết kế.')).toBeInTheDocument()
  })
})
