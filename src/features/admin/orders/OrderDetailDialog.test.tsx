import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link as RouterLink, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { productsApi } from '@/features/products/api/productsApi'
import { makeProduct } from '@/features/products/testUtils'
import type { Order } from '@/features/orders/types'
import { OrderDetailDialog } from './OrderDetailDialog'

const order: Order = {
  id: 'o1',
  userId: 'u1',
  customer: { id: 'u1', fullName: 'An', email: 'an@example.com' },
  address: { id: 'a1', recipientName: 'Nguyễn An', phone: '0901234567', addressLine: '12 Lê Lợi', ward: null, district: 'Quận 1', city: null, isDefault: true },
  orderNumber: 'GFT-0009',
  subtotal: 230000,
  shippingFee: 30000,
  totalAmount: 260000,
  status: 'PENDING_CONFIRMATION',
  orderedAt: '2026-11-01T08:00:00.000Z',
  requiredAdvanceAmount: 130000,
  items: [
    {
      id: 'i1', productVariantId: null, productId: null, giftBoxConfigId: 'gb1', itemNameSnapshot: 'Hộp quà tùy chỉnh', skuSnapshot: null, variantSnapshot: null,
      unitPrice: 230000, quantity: 1, subtotal: 230000, returnPolicySnapshot: 'NO_RETURN', advancePaymentPercentSnapshot: 50,
      isPerishableSnapshot: true, shelfLifeHoursSnapshot: 72, requiredAdvanceAmount: 115000,
      components: [
        { id: 'c1', productVariantId: 'bv1', productId: 'b1', componentRole: 'BOX', productNameSnapshot: 'Hộp Giftly', skuSnapshot: 'BOX-S', variantSnapshot: { 'Cỡ hộp': 'S' }, quantity: 1, unitPrice: 60000, isComplimentary: false, messageText: null, messageRenderingMethod: null, returnPolicySnapshot: 'RETURNABLE', advancePaymentPercentSnapshot: null, isPerishableSnapshot: false, shelfLifeHoursSnapshot: null },
        { id: 'c2', productVariantId: 'gv1', productId: 'g1', componentRole: 'PRODUCT', productNameSnapshot: 'Trà thảo mộc', skuSnapshot: 'TEA', variantSnapshot: null, quantity: 2, unitPrice: 85000, isComplimentary: false, messageText: null, messageRenderingMethod: null, returnPolicySnapshot: 'NO_RETURN', advancePaymentPercentSnapshot: 50, isPerishableSnapshot: true, shelfLifeHoursSnapshot: 72 },
        { id: 'c3', productVariantId: 'kv1', productId: 'k1', componentRole: 'GREETING_CARD', productNameSnapshot: 'Thiệp viết tay', skuSnapshot: 'CARD', variantSnapshot: null, quantity: 1, unitPrice: 0, isComplimentary: true, messageText: 'Chúc mừng!', messageRenderingMethod: 'PRINTED', returnPolicySnapshot: 'RETURNABLE', advancePaymentPercentSnapshot: null, isPerishableSnapshot: false, shelfLifeHoursSnapshot: null },
      ],
    },
  ],
  payments: [
    { id: 'p1', paymentMethod: 'ZALOPAY', paymentStatus: 'PAID', paymentStage: 'ADVANCE_PAYMENT', amount: 130000, paidAt: '2026-11-01T08:05:00.000Z' },
    { id: 'p2', paymentMethod: 'ZALOPAY', paymentStatus: 'PENDING', paymentStage: 'REMAINING_PAYMENT', amount: 130000, paidAt: null },
  ],
}

function ProductRoute() {
  const location = useLocation()
  return (
    <>
      <output data-testid="product-route-state">{JSON.stringify(location.state)}</output>
      <RouterLink to="/admin/orders">Quay lại đơn hàng</RouterLink>
    </>
  )
}

function renderOrderDialog() {
  return render(
    <MemoryRouter initialEntries={['/admin/orders']}>
      <Routes>
        <Route path="/admin/orders" element={<OrderDetailDialog order={order} onClose={vi.fn()} />} />
        <Route path="/products/:id" element={<ProductRoute />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('OrderDetailDialog', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.spyOn(productsApi, 'get').mockImplementation(async (id) => makeProduct({ id }))
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hiển thị người nhận, địa chỉ, thành phần hộp, lời chúc, phí ship và tổng', () => {
    renderOrderDialog()
    expect(screen.getByText('Đơn hàng GFT-0009')).toBeInTheDocument()
    expect(screen.getByText('Nguyễn An')).toBeInTheDocument()
    expect(screen.getByText('0901234567')).toBeInTheDocument()
    expect(screen.getByText('12 Lê Lợi, Quận 1')).toBeInTheDocument()
    expect(screen.getByText('Mã KH: u1')).toBeInTheDocument()
    expect(screen.getByText(/Trà thảo mộc/)).toBeInTheDocument()
    expect(screen.getByText('SKU: TEA · Đơn giá: 85.000 ₫')).toBeInTheDocument()
    expect(screen.getByText(/Chúc mừng!/)).toBeInTheDocument()
    expect(screen.getByText('Hộp Giftly')).toBeInTheDocument()
    expect(screen.getByText('Tạm tính')).toBeInTheDocument()
    expect(screen.getByText('Số tiền đặt cọc yêu cầu')).toBeInTheDocument()
    expect(screen.getByText(/260\.000/)).toBeInTheDocument()
  })

  it('hiển thị chính sách snapshot (không đổi trả, đặt cọc) và các giai đoạn thanh toán', () => {
    renderOrderDialog()
    expect(screen.getAllByText(/Không đổi trả/)).toHaveLength(2)
    expect(screen.getAllByText(/Đặt cọc 50%/)).toHaveLength(2)
    expect(screen.getByText('Đặt cọc')).toBeInTheDocument()
    expect(screen.getByText('Thanh toán phần còn lại')).toBeInTheDocument()
  })

  it('hiển thị ảnh sản phẩm và mở trang chi tiết với đường quay lại đơn hàng', async () => {
    const user = userEvent.setup()
    vi.mocked(productsApi.get).mockImplementation(async (id) =>
      makeProduct({
        id,
        name: 'Sản phẩm',
        images: [{
          id: 'image-1',
          imageUrl: 'https://cdn.example.com/product.jpg',
          secureUrl: 'https://cdn.example.com/product.jpg',
          publicId: 'product',
          isThumbnail: true,
          productVariantId: null,
        }],
      }),
    )

    renderOrderDialog()

    expect(await screen.findByRole('img', { name: 'Hộp Giftly' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/product.jpg',
    )
    const productLink = screen.getByRole('link', { name: 'Xem chi tiết sản phẩm Hộp Giftly' })
    expect(productLink).toHaveAttribute('href', '/products/b1')
    await user.click(productLink)
    expect(sessionStorage.getItem('adminOrders.reopenOrderId')).toBe('o1')
    expect(screen.getByTestId('product-route-state')).toHaveTextContent(
      JSON.stringify({ backTo: '/admin/orders', backLabel: 'Quay lại đơn hàng' }),
    )
    await user.click(screen.getByRole('link', { name: 'Quay lại đơn hàng' }))
    expect(await screen.findByText('Đơn hàng GFT-0009')).toBeInTheDocument()
  })

  it('không hiển thị gì khi không có đơn', () => {
    render(<OrderDetailDialog order={null} onClose={vi.fn()} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
