import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { makeProduct } from '@/features/products/testUtils'
import { productsApi } from '@/features/products/api/productsApi'
import { useAuthStore } from '@/stores/authStore'
import { HomePage } from './HomePage'

vi.mock('@/features/products/api/productsApi', () => ({
  productsApi: { featured: vi.fn(), categories: vi.fn() },
}))

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().signOut()
  })

  it('hiện danh mục và sản phẩm hot ngay trên trang chủ', async () => {
    vi.mocked(productsApi.categories).mockResolvedValue([{ id: 'c1', name: 'Sinh nhật', description: null }])
    vi.mocked(productsApi.featured).mockResolvedValue([makeProduct({ name: 'Nến thơm Hoa Nhài' })])
    render(<MemoryRouter><HomePage /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: /Sinh nhật/ })).toHaveAttribute('href', '/products?categoryId=c1')
    expect(await screen.findByText('Nến thơm Hoa Nhài')).toBeInTheDocument()
    expect(await screen.findByText('HOT THÁNG NÀY')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Zalo 0839003848/ })).toBeInTheDocument()
  })

  it('hướng khách chưa đăng nhập tới đăng nhập trước khi tự thiết kế', async () => {
    vi.mocked(productsApi.categories).mockResolvedValue([])
    vi.mocked(productsApi.featured).mockResolvedValue([])
    render(<MemoryRouter><HomePage /></MemoryRouter>)

    expect(await screen.findByRole('link', { name: 'Đăng nhập để bắt đầu' })).toHaveAttribute('href', '/signin')
  })

  it('cuộn tới thông tin liên hệ khi mở trang chủ với liên kết liên hệ', () => {
    const scrollIntoView = vi.fn()
    const originalDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView')
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })

    try {
      render(
        <MemoryRouter initialEntries={['/#contact']}>
          <HomePage />
        </MemoryRouter>,
      )

      expect(screen.getByRole('region', { name: 'Liên hệ' })).toHaveAttribute('id', 'contact')
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', originalDescriptor)
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
      }
    }
  })

  it('báo lỗi khi không tải được sản phẩm hot', async () => {
    vi.mocked(productsApi.categories).mockResolvedValue([])
    vi.mocked(productsApi.featured).mockRejectedValue(new Error('x'))
    render(<MemoryRouter><HomePage /></MemoryRouter>)
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
  })
})
