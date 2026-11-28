import { act, render, screen } from '@testing-library/react'
import { notify } from '@/lib/notify'
import { Toaster } from './toaster'

describe('Toaster (sonner)', () => {
  it('hiển thị thông báo thành công và lỗi kèm mô tả', async () => {
    render(<Toaster />)
    act(() => {
      notify.success('Đã thêm vào giỏ hàng')
      notify.error('Chưa gửi được', { description: 'Thiếu tên sản phẩm' })
    })
    expect(await screen.findByText('Đã thêm vào giỏ hàng')).toBeInTheDocument()
    expect(await screen.findByText('Chưa gửi được')).toBeInTheDocument()
    expect(screen.getByText('Thiếu tên sản phẩm')).toBeInTheDocument()
  })
})
