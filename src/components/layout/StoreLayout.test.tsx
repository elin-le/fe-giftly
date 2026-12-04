import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { StoreLayout } from './StoreLayout'

describe('StoreLayout', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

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
})
