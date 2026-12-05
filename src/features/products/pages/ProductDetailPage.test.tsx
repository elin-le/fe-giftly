import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { useGiftBuilderStore } from '@/features/gift-builder/giftBuilderStore'
import { reviewsApi } from '@/features/orders/api/reviewsApi'
import { useAuthStore } from '@/stores/authStore'
import { productsApi } from '../api/productsApi'
import { makeProduct, makeVariant } from '../testUtils'
import type { Product } from '../types'
import { ProductDetailPage } from './ProductDetailPage'

const addVariant = vi.fn()
vi.mock('@/features/cart/hooks/useCartActions', () => ({ useCartActions: () => ({ addVariant }) }))
vi.mock('@/features/auth/hooks/useAuthGate', () => ({ useAuthGate: () => (_message: string, action: () => void) => action() }))
vi.mock('@/lib/flyToCart', () => ({ flyToCart: vi.fn() }))

const image = (id: string, productVariantId: string | null = null, isThumbnail = false) => ({
  id, imageUrl: `http://cdn/${id}.jpg`, secureUrl: `https://cdn/${id}.jpg`, publicId: id, isThumbnail, productVariantId,
})

const emptyReviewPage = { content: [], page: 0, size: 6, totalElements: 0, totalPages: 0, first: true, last: true }

const candle: Product = makeProduct({
  id: 'p1', name: 'Nến thơm', categoryId: 'c1',
  images: [image('a', null, true), image('b'), image('c', 'v2')],
  variants: [
    makeVariant({
      id: 'v1', productId: 'p1', sku: 'CANDLE-100', price: 120000, stockQuantity: 3,
      dimensions: { length: 10, width: 8, height: 5, unit: 'CM' }, weight: { value: 100, unit: 'G' },
    }),
    makeVariant({
      id: 'v2', productId: 'p1', sku: 'CANDLE-200', price: 180000, stockQuantity: 5,
      dimensions: { length: 20, width: 12, height: 7, unit: 'CM' }, weight: { value: 250, unit: 'G' },
    }),
  ],
})
const sibling = makeProduct({ id: 'p2', name: 'Xà phòng', categoryId: 'c1', stockQuantity: 9 })

function renderPage(product: Product, state?: { backTo: string; backLabel: string }) {
  vi.spyOn(productsApi, 'get').mockResolvedValue(product)
  vi.spyOn(productsApi, 'list').mockResolvedValue([product, sibling])
  vi.spyOn(productsApi, 'recordView').mockResolvedValue(undefined)
  vi.spyOn(reviewsApi, 'listForProduct').mockResolvedValue(emptyReviewPage)
  render(
    <MemoryRouter initialEntries={[{ pathname: `/products/${product.id}`, state }]}>
      <Routes>
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/builder" element={<p>Trang tùy chỉnh</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProductDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useGiftBuilderStore.getState().reset()
    useAuthStore.getState().signOut()
  })

  it('hiện đủ mọi ảnh, mọi biến thể (2 SKU), 5 sao chưa tô sáng với điểm 0.0 và sản phẩm tương tự', async () => {
    renderPage(candle)
    expect(await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Xem ảnh/ })).toHaveLength(3)
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: /Thêm món này vào hộp quà/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: '0.0 trên 5 sao' })[0]).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Sản phẩm tương tự' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Xà phòng' })).toHaveAttribute('href', '/products/p2')
    expect(screen.queryByRole('link', { name: 'Nến thơm' })).not.toBeInTheDocument()
  })

  it('hiển thị liên kết quay lại đơn hàng khi được mở từ quản trị viên', async () => {
    renderPage(candle, { backTo: '/admin/orders', backLabel: 'Quay lại đơn hàng' })

    expect(await screen.findByRole('link', { name: 'Quay lại đơn hàng' })).toHaveAttribute('href', '/admin/orders')
  })

  it('chọn biến thể thì đổi giá, tồn kho và thêm đúng biến thể vào giỏ', async () => {
    const user = userEvent.setup()
    renderPage(candle)
    await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })
    expect(screen.getByText('10 × 8 × 5 cm')).toBeInTheDocument()
    await user.click(await screen.findByRole('radio', { name: /CANDLE-200/ }))
    expect(screen.getByText('Còn 5 sản phẩm')).toBeInTheDocument()
    expect(screen.getByText('20 × 12 × 7 cm')).toBeInTheDocument()
    expect(screen.getByText('250 g')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Thêm vào giỏ hàng/ }))
    expect(addVariant).toHaveBeenCalledWith('v2', 'Nến thơm', [])
  })

  it('một SKU được chọn mặc định và hiển thị thông số ngay khi mở trang', async () => {
    const single = makeProduct({
      name: 'Một SKU',
      variants: [makeVariant({
        id: 'only-v',
        productId: 'p-single',
        sku: 'ONLY-1',
        dimensions: { length: 12, width: 9, height: 4, unit: 'CM' },
        weight: { value: 120, unit: 'G' },
      })],
    })
    renderPage(single)

    expect(await screen.findByRole('heading', { level: 1, name: 'Một SKU' })).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Chọn biến thể' })).not.toBeInTheDocument()
    expect(screen.getByText('ONLY-1')).toBeInTheDocument()
    expect(screen.getByText('12 × 9 × 4 cm')).toBeInTheDocument()
    expect(screen.getByText('120 g')).toBeInTheDocument()
  })

  it('thêm SKU vào hộp custom nhưng vẫn ở trang chi tiết để khách tiếp tục mua sắm', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'u1', email: '', fullName: 'An', phone: '0901234567', status: 'ACTIVE', roles: ['ROLE_USER'] },
    })
    const eligibleProduct = makeProduct({ ...candle, isCustomBoxEligible: true })
    vi.spyOn(productsApi, 'get').mockResolvedValue(eligibleProduct)
    vi.spyOn(productsApi, 'list').mockResolvedValue([eligibleProduct, sibling])
    vi.spyOn(reviewsApi, 'listForProduct').mockResolvedValue(emptyReviewPage)
    render(
      <MemoryRouter initialEntries={['/products/p1']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/builder" element={<p>Trang tùy chỉnh</p>} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })
    await user.click(screen.getByRole('radio', { name: /CANDLE-200/ }))
    await user.click(screen.getByRole('button', { name: /Thêm món này vào hộp custom/ }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })).toBeInTheDocument()
    expect(screen.queryByText('Trang tùy chỉnh')).not.toBeInTheDocument()
    expect(useGiftBuilderStore.getState().draft.items).toMatchObject([{ variantId: 'v2', quantity: 1 }])
    expect(screen.getByRole('region', { name: 'Hộp custom đang gom' })).toHaveTextContent('Chưa chọn hộp')
    expect(screen.getByRole('region', { name: 'Hộp custom đang gom' })).toHaveTextContent('Nến thơm')
    expect(screen.getByRole('img', { name: 'Ảnh Nến thơm' })).toHaveAttribute('src', 'https://cdn/c.jpg')
  })

  it('giữ phần tóm tắt trong trang sản phẩm nhưng không đặt nút mở hộp gom tại đây', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'u1', email: '', fullName: 'An', phone: '0901234567', status: 'ACTIVE', roles: ['ROLE_USER'] },
    })
    const eligibleProduct = makeProduct({ ...candle, isCustomBoxEligible: true })
    vi.spyOn(productsApi, 'get').mockResolvedValue(eligibleProduct)
    vi.spyOn(productsApi, 'list').mockResolvedValue([eligibleProduct, sibling])
    vi.spyOn(reviewsApi, 'listForProduct').mockResolvedValue(emptyReviewPage)
    render(
      <MemoryRouter initialEntries={['/products/p1']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/builder" element={<p>Trang tùy chỉnh</p>} />
        </Routes>
      </MemoryRouter>,
    )
    await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })
    await user.click(screen.getByRole('button', { name: /Thêm món này vào hộp custom/ }))

    expect(screen.getByRole('region', { name: 'Hộp custom đang gom' })).toHaveTextContent('Nến thơm')
    expect(screen.queryByRole('button', { name: /Kiểm tra & tùy chỉnh/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Trang tùy chỉnh')).not.toBeInTheDocument()
    expect(useGiftBuilderStore.getState().draft.items).toMatchObject([{ variantId: 'v1', quantity: 1 }])
  })

  it('chọn hộp custom từ trang sản phẩm vào bản nháp mà không điều hướng', async () => {
    const user = userEvent.setup()
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'u1', email: '', fullName: 'An', phone: '0901234567', status: 'ACTIVE', roles: ['ROLE_USER'] },
    })
    const box = makeProduct({
      id: 'box-1',
      name: 'Hộp quà M',
      productType: 'READY_MADE_GIFT_BOX',
      customComponentType: 'BOX',
      variants: [makeVariant({ id: 'box-v1', productId: 'box-1', sku: 'BOX-M' })],
    })
    renderPage(box)
    await screen.findByRole('heading', { level: 1, name: 'Hộp quà M' })
    await user.click(screen.getByRole('button', { name: 'Chọn hộp này cho hộp custom' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Hộp quà M' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Hộp custom đang gom' })).toHaveTextContent('Hộp: Hộp quà M')
    expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe('box-v1')
  })

  it('không cho khách chưa đăng nhập thêm món custom từ trang sản phẩm', async () => {
    const eligibleProduct = makeProduct({ ...candle, isCustomBoxEligible: true })
    vi.spyOn(productsApi, 'get').mockResolvedValue(eligibleProduct)
    vi.spyOn(productsApi, 'list').mockResolvedValue([eligibleProduct, sibling])
    vi.spyOn(productsApi, 'recordView').mockResolvedValue(undefined)
    vi.spyOn(reviewsApi, 'listForProduct').mockResolvedValue(emptyReviewPage)
    render(
      <MemoryRouter initialEntries={['/products/p1']}>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/builder" element={<p>Trang tùy chỉnh</p>} />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })
    expect(screen.queryByRole('button', { name: /Thêm món này vào hộp custom/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Hộp custom đang gom' })).not.toBeInTheDocument()
    expect(useGiftBuilderStore.getState().draft.items).toHaveLength(0)
  })

  it('gọi lại danh sách đánh giá theo phân trang và bộ lọc sao', async () => {
    const user = userEvent.setup()
    renderPage(candle)
    await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })
    await user.click(screen.getByRole('button', { name: '4 sao' }))
    await waitFor(() => expect(reviewsApi.listForProduct).toHaveBeenLastCalledWith('p1', { page: 0, size: 6, rating: 4 }))
  })

  it('biến thể hết hàng: thay nút thêm bằng liên hệ Zalo', async () => {
    const user = userEvent.setup()
    renderPage(makeProduct({ ...candle, variants: [candle.variants[0]!, { ...candle.variants[1]!, stockQuantity: 0 }] }))
    await user.click(await screen.findByRole('radio', { name: /CANDLE-200/ }))
    expect(screen.queryByRole('button', { name: /Thêm vào giỏ hàng/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Liên hệ đặt hàng/ })).toHaveAttribute('href', expect.stringContaining('zalo.me'))
  })

  it('không có sản phẩm tương tự thì ẩn cả mục', async () => {
    vi.spyOn(productsApi, 'get').mockResolvedValue(candle)
    vi.spyOn(productsApi, 'list').mockResolvedValue([candle])
    vi.spyOn(reviewsApi, 'listForProduct').mockResolvedValue(emptyReviewPage)
    render(<MemoryRouter initialEntries={['/products/p1']}><Routes><Route path="/products/:id" element={<ProductDetailPage />} /></Routes></MemoryRouter>)
    await screen.findByRole('heading', { level: 1, name: 'Nến thơm' })
    await waitFor(() => expect(productsApi.list).toHaveBeenCalled())
    expect(screen.queryByRole('heading', { name: 'Sản phẩm tương tự' })).not.toBeInTheDocument()
  })
})
