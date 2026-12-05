import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { entryOf, makeGift } from '@/features/gift-builder/testUtils'
import { useGiftBuilderStore } from '@/features/gift-builder/giftBuilderStore'
import { useAuthStore } from '@/stores/authStore'
import { StoreHeader } from './StoreHeader'

describe('StoreHeader', () => {
  beforeEach(() => {
    useGiftBuilderStore.getState().reset()
    useAuthStore.getState().signOut()
  })

  it('chỉ hiện liên kết hộp đang gom khi có bản nháp', () => {
    render(<MemoryRouter><StoreHeader /></MemoryRouter>)

    expect(screen.queryByRole('link', { name: /Xem hộp đang gom/ })).not.toBeInTheDocument()
  })

  it('khách chưa đăng nhập chỉ thấy điều hướng cửa hàng công khai', () => {
    render(<MemoryRouter><StoreHeader /></MemoryRouter>)
    const navigation = screen.getByRole('navigation', { name: 'Điều hướng chính' })

    expect(within(navigation).getByRole('link', { name: 'Trang chủ' })).toBeInTheDocument()
    expect(within(navigation).getByRole('link', { name: 'Cửa hàng' })).toBeInTheDocument()
    expect(within(navigation).getByRole('link', { name: 'Liên hệ' })).toHaveAttribute('href', '/#contact')
    expect(within(navigation).queryByRole('link', { name: 'Tự thiết kế' })).not.toBeInTheDocument()
    expect(within(navigation).queryByRole('link', { name: 'Đơn hàng' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Giỏ hàng/ })).not.toBeInTheDocument()

    const logo = screen.getByRole('link', { name: 'Giftly — trang chủ' })
    expect(logo.querySelector('img[src="/logo/giftly-logo-light.svg"]')).toBeInTheDocument()
    expect(logo.querySelector('img[src="/logo/giftly-logo-dark.svg"]')).toBeInTheDocument()
  })

  it('đưa nút xem hộp đang gom lên header và mở Gift Builder', async () => {
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'u1', email: '', fullName: 'An', phone: '0901234567', status: 'ACTIVE', roles: ['ROLE_USER'] },
    })
    useGiftBuilderStore.getState().addItem(entryOf(makeGift()))
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products']}>
        <Routes>
          <Route path="/products" element={<StoreHeader />} />
          <Route path="/builder" element={<p>Gift Builder</p>} />
        </Routes>
      </MemoryRouter>,
    )

    const draftLink = screen.getByRole('link', { name: 'Xem hộp đang gom, 1 món' })
    expect(draftLink).toHaveAttribute('href', '/builder?draft=1')
    await user.click(draftLink)

    expect(await screen.findByText('Gift Builder')).toBeInTheDocument()
  })

  it('chỉ hiện các liên kết riêng tư sau khi đăng nhập', () => {
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'u1', email: '', fullName: 'An', phone: '0901234567', status: 'ACTIVE', roles: ['ROLE_USER'] },
    })
    render(<MemoryRouter><StoreHeader /></MemoryRouter>)
    const navigation = screen.getByRole('navigation', { name: 'Điều hướng chính' })

    expect(within(navigation).getByRole('link', { name: 'Tự thiết kế' })).toBeInTheDocument()
    expect(within(navigation).getByRole('link', { name: 'Đơn hàng' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Giỏ hàng/ })).toBeInTheDocument()
  })
})
