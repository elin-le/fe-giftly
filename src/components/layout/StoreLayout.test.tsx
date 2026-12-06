import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout'
import { useAuthStore } from '@/stores/authStore'
import { StoreLayout } from './StoreLayout'

describe('StoreLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  beforeEach(() => useAuthStore.getState().signOut())

  it('returns to the top when navigating home from another page', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/products']}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route path="/products" element={<p>Cửa hàng</p>} />
            <Route index element={<h1>Trang chủ nội dung</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    const mainNavigation = within(screen.getByRole('navigation', { name: 'Điều hướng chính' }))
    await user.click(mainNavigation.getByRole('link', { name: 'Trang chủ' }))

    expect(await screen.findByRole('heading', { name: 'Trang chủ nội dung' })).toBeInTheDocument()
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0))
  })

  it('still renders the home page after quickly changing tabs more than once', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/products']}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route path="/products" element={<p>Cửa hàng</p>} />
            <Route index element={<h1>Trang chủ nội dung</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    const quickNavigation = within(screen.getByRole('navigation', { name: 'Điều hướng nhanh' }))
    await user.click(quickNavigation.getByRole('link', { name: 'Trang chủ' }))
    await user.click(quickNavigation.getByRole('link', { name: 'Cửa hàng' }))
    await user.click(quickNavigation.getByRole('link', { name: 'Trang chủ' }))

    expect(await screen.findByRole('heading', { name: 'Trang chủ nội dung' })).toBeInTheDocument()
  })

  it('renders authentication pages full-screen without storefront navigation or footer', () => {
    render(
      <MemoryRouter initialEntries={['/signin']}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route
              path="/signin"
              element={
                <AuthSplitLayout variant="signin" title="Đăng nhập" description="Chào mừng" footer={<span>Liên kết đăng ký</span>}>
                  <form aria-label="Đăng nhập" />
                </AuthSplitLayout>
              }
            />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Về cửa hàng' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('navigation', { name: 'Điều hướng chính' })).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Điều hướng nhanh' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Liên hệ với Giftly qua Zalo' })).not.toBeInTheDocument()
    expect(screen.queryByText(/© 2026 Giftly/)).not.toBeInTheDocument()
  })

  it('shows only public tabs to guests on storefront pages', () => {
    render(
      <MemoryRouter initialEntries={['/products']}>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route path="/products" element={<p>Cửa hàng</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    const navigation = within(screen.getByRole('navigation', { name: 'Điều hướng nhanh' }))
    expect(navigation.getByRole('link', { name: 'Trang chủ' })).toBeInTheDocument()
    expect(navigation.getByRole('link', { name: 'Cửa hàng' })).toBeInTheDocument()
    expect(navigation.queryByRole('link', { name: 'Tự thiết kế' })).not.toBeInTheDocument()
    expect(navigation.queryByRole('link', { name: 'Giỏ hàng' })).not.toBeInTheDocument()
    expect(navigation.queryByRole('link', { name: 'Đơn hàng' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Liên hệ với Giftly qua Zalo' })).toHaveAttribute(
      'href',
      'https://zalo.me/0839003848',
    )
  })
})
