import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeProduct } from '../testUtils'
import { ProductGallery } from './ProductGallery'

const image = (id: string, productVariantId: string | null = null, isThumbnail = false) => ({
  id, imageUrl: `http://cdn/${id}.jpg`, secureUrl: `https://cdn/${id}.jpg`, publicId: id, isThumbnail, productVariantId,
})

describe('ProductGallery', () => {
  it('hiện đủ mọi ảnh dưới dạng ảnh nhỏ và đổi ảnh lớn khi bấm', async () => {
    const product = makeProduct({ images: [image('a', null, true), image('b'), image('c', 'v1')] })
    render(<ProductGallery product={product} />)
    expect(screen.getAllByRole('button', { name: /Xem ảnh/ })).toHaveLength(3)
    expect(screen.getAllByAltText(product.name)[0]).toHaveAttribute('src', 'https://cdn/a.jpg')
    await userEvent.click(screen.getByRole('button', { name: 'Xem ảnh 2' }))
    expect(screen.getByAltText(product.name)).toHaveAttribute('src', 'https://cdn/b.jpg')
  })

  it('ưu tiên ảnh riêng của biến thể đang chọn', () => {
    const product = makeProduct({ images: [image('a', null, true), image('c', 'v1')] })
    render(<ProductGallery product={product} variantId="v1" />)
    expect(screen.getByAltText(product.name)).toHaveAttribute('src', 'https://cdn/c.jpg')
  })

  it('chỉ một ảnh thì không hiện dải ảnh nhỏ; không có ảnh thì hiện hình minh hoạ', () => {
    const { rerender } = render(<ProductGallery product={makeProduct({ images: [image('a')] })} />)
    expect(screen.queryByRole('list', { name: 'Ảnh sản phẩm' })).not.toBeInTheDocument()
    rerender(<ProductGallery product={makeProduct({ images: [] })} />)
    expect(screen.getByRole('img', { name: 'Hộp quà Sinh nhật' })).toBeInTheDocument()
  })
})
