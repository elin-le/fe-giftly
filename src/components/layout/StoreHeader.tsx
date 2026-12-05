import { Link, NavLink } from 'react-router-dom'
import { UserMenu } from '@/features/auth/components/UserMenu'
import { CartBadgeLink } from '@/features/cart/components/CartBadgeLink'
import { CustomBoxDraftLink } from '@/features/gift-builder/components/CustomBoxDraftLink'
import { cn } from '@/lib/cn'
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

// Giỏ hàng có nút riêng (kèm số lượng) bên phải nên không lặp lại trong thanh điều hướng.
export const STORE_NAV_ITEMS = [
  { to: '/', label: 'Trang chủ', end: true, requiresAuth: false },
  { to: '/products', label: 'Cửa hàng', end: false, requiresAuth: false },
  { to: '/builder', label: 'Tự thiết kế', end: false, requiresAuth: true },
  { to: '/orders', label: 'Đơn hàng', end: false, requiresAuth: true },
] as const

export function StoreHeader() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const navigationItems = STORE_NAV_ITEMS.filter((item) => !item.requiresAuth || isAuthenticated)

  return (
    <header className="sticky top-3 z-40 mx-auto w-[calc(100%-1.5rem)] max-w-6xl">
      <div className="flex items-center justify-between rounded-full border border-border bg-surface/80 py-2 pl-4 pr-2 shadow-soft backdrop-blur-md">
        <Logo />

        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          {navigationItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                  isActive ? 'bg-primary text-primary-foreground' : 'hover:bg-surface-raised',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <Link to="/#contact" className="rounded-full px-4 py-2 text-sm font-semibold transition-colors hover:bg-surface-raised">
            Liên hệ
          </Link>
        </nav>

        <div className="flex items-center gap-1">
          {isAuthenticated && <CustomBoxDraftLink />}
          <ThemeToggle />
          {isAuthenticated && <CartBadgeLink />}
          <UserMenu />
        </div>
      </div>
    </header>
  )
}
