import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { uploadsApi } from '@/features/products/api/uploadsApi'
import { CategoryFormDialog } from './CategoryFormDialog'

vi.mock('@/features/products/api/uploadsApi', () => ({
  uploadsApi: { image: vi.fn() },
}))

describe('CategoryFormDialog', () => {
  beforeEach(() => vi.mocked(uploadsApi.image).mockReset())

  it('uploads one image and sends only its Cloudinary metadata', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    vi.mocked(uploadsApi.image).mockResolvedValue({
      imageUrl: 'https://images.example/category.jpg',
      secureUrl: 'https://images.example/category-secure.jpg',
      publicId: 'giftly/categories/category',
    })
    render(<CategoryFormDialog open others={[]} isSaving={false} onSubmit={onSubmit} onClose={vi.fn()} />)

    await user.type(screen.getByRole('textbox', { name: /Tên danh mục/ }), 'Hộp quà')
    await user.upload(screen.getByLabelText('Chọn ảnh danh mục'), new File(['image'], 'category.jpg', { type: 'image/jpeg' }))
    await waitFor(() => expect(screen.getByRole('img', { name: 'Ảnh danh mục Hộp quà' })).toHaveAttribute('src', 'https://images.example/category-secure.jpg'))
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(uploadsApi.image).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Hộp quà',
      description: null,
      image: { publicId: 'giftly/categories/category', secureUrl: 'https://images.example/category-secure.jpg' },
    })
  })

  it('sends removeImage when an existing category image is removed', async () => {
    const onSubmit = vi.fn()
    render(
      <CategoryFormDialog
        open
        category={{ id: 'c1', name: 'Sinh nhật', description: null, image: { publicId: 'old', secureUrl: 'https://images.example/old.jpg' } }}
        others={[]}
        isSaving={false}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Xoá ảnh' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Sinh nhật', description: null, removeImage: true })
  })
})
