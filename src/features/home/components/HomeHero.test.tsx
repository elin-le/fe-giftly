import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { HomeHero } from './HomeHero'

describe('HomeHero', () => {
  beforeEach(() => useAuthStore.getState().signOut())

  it('keeps the store CTA distinguishable from the hero in dark mode', () => {
    render(<MemoryRouter><HomeHero /></MemoryRouter>)

    const link = screen.getByRole('link', { name: /Khám phá cửa hàng/ })
    expect(link).toHaveClass('dark:bg-surface-raised', 'dark:text-foreground')
  })

  it('sends guests to sign in before starting custom design', () => {
    render(<MemoryRouter><HomeHero /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'Đăng nhập để tự thiết kế' })).toHaveAttribute('href', '/signin')
  })

  it('lets signed-in customers open the builder', () => {
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'u1', email: '', fullName: 'An', phone: '0901234567', status: 'ACTIVE', roles: ['ROLE_USER'] },
    })
    render(<MemoryRouter><HomeHero /></MemoryRouter>)

    expect(screen.getByRole('link', { name: 'Tự thiết kế hộp quà' })).toHaveAttribute('href', '/builder')
  })
})
