import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { makeProduct, makeVariant } from '../testUtils'
import type { Product } from '../types'
import { ProductCard } from './ProductCard'

const product: Product = makeProduct({
  id: 'p1',
  name: 'Nến thơm Hoa Nhài',
  description: 'Lưu hương 40 giờ',
  price: 185000,
  stockQuantity: 3,
})

const renderCard = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('ProductCard', () => {
  it('hiển thị tên, mô tả và giá', () => {
    renderCard(<ProductCard product={product} onQuickAdd={vi.fn()} />)
    expect(screen.getByText('Nến thơm Hoa Nhài')).toBeInTheDocument()
    expect(screen.getByText('Lưu hương 40 giờ')).toBeInTheDocument()
    expect(screen.getByText(/185\.000/)).toBeInTheDocument()
  })

  it('gọi onQuickAdd với đúng sản phẩm khi bấm nút thêm', async () => {
    const onQuickAdd = vi.fn()
    renderCard(<ProductCard product={product} onQuickAdd={onQuickAdd} />)
    await userEvent.click(screen.getByRole('button', { name: /Thêm Nến thơm Hoa Nhài/ }))
    expect(onQuickAdd).toHaveBeenCalledWith(product)
  })

  it('hiện tổng số lượng còn trong kho của mọi biến thể đang bán', () => {
    const multi = makeProduct({
      id: 'p2', name: 'Sổ da',
      variants: [makeVariant({ id: 'a', productId: 'p2', sku: 'A', stockQuantity: 4 }), makeVariant({ id: 'b', productId: 'p2', sku: 'B', stockQuantity: 6 })],
    })
    renderCard(<ProductCard product={multi} onQuickAdd={vi.fn()} />)
    expect(screen.getByText('Còn 10 sản phẩm')).toBeInTheDocument()
  })

  it('cả thẻ là liên kết tới trang chi tiết; sản phẩm nhiều biến thể không có nút thêm nhanh hay nút "Chọn"', () => {
    const multi = makeProduct({
      id: 'p2', name: 'Sổ da',
      variants: [makeVariant({ id: 'a', productId: 'p2', sku: 'A', price: 120000 }), makeVariant({ id: 'b', productId: 'p2', sku: 'B', price: 150000 })],
    })
    renderCard(<ProductCard product={multi} onQuickAdd={vi.fn()} />)
    expect(screen.getByText('Từ')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Sổ da' })).toHaveAttribute('href', '/products/p2')
    expect(screen.getByRole('link', { name: 'Sổ da' }).className).toContain('after:inset-0')
    expect(screen.queryByRole('button', { name: /Thêm/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Chọn')).not.toBeInTheDocument()
  })

  it('hết hàng hoàn toàn: nhãn, không có nút thêm, có nút liên hệ đặt hàng qua Zalo', () => {
    renderCard(<ProductCard product={makeProduct({ id: 'p1', name: 'Nến thơm Hoa Nhài', stockQuantity: 0 })} onQuickAdd={vi.fn()} />)
    expect(screen.getAllByText('Hết hàng').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /Thêm/ })).not.toBeInTheDocument()
    const contact = screen.getByRole('link', { name: /Liên hệ đặt hàng/ })
    expect(contact).toHaveAttribute('href', expect.stringContaining('zalo.me'))
    expect(contact).toHaveAttribute('target', '_blank')
  })

  it('một biến thể hết nhưng biến thể khác còn hàng thì vẫn là còn hàng', () => {
    const mixed = makeProduct({
      id: 'p3', name: 'Khăn',
      variants: [makeVariant({ id: 'a', productId: 'p3', sku: 'A', stockQuantity: 0 }), makeVariant({ id: 'b', productId: 'p3', sku: 'B', stockQuantity: 2 })],
    })
    renderCard(<ProductCard product={mixed} onQuickAdd={vi.fn()} />)
    expect(screen.getByText('Còn 2 sản phẩm')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Liên hệ đặt hàng/ })).not.toBeInTheDocument()
  })
})
