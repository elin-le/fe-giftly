import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Variant = 'signin' | 'register'

const ART: Record<Variant, { light: string; dark: string; tagline: string }> = {
  signin: {
    light: '/auth/auth-signin-light.svg',
    dark: '/auth/auth-signin-dark.svg',
    tagline: 'Quà tặng trọn tâm ý — chọn, gói, giao tận nơi.',
  },
  register: {
    light: '/auth/auth-register-light.svg',
    dark: '/auth/auth-register-dark.svg',
    tagline: 'Tự tay chọn từng món, Giftly gói trọn yêu thương.',
  },
}

interface AuthSplitLayoutProps {
  variant: Variant
  title: string
  description: string
  /** Lý do bị chuyển tới trang này (vd. cần đăng nhập để tiếp tục). */
  reason?: ReactNode
  footer: ReactNode
  children: ReactNode
}

/** Hai cột 1:1 trên màn hình lớn (ảnh cửa hàng | form); trên điện thoại/máy tính bảng ảnh thu thành banner phía trên. */
export function AuthSplitLayout({ variant, title, description, reason, footer, children }: AuthSplitLayoutProps) {
  const art = ART[variant]
  return (
    <div className="grid min-h-dvh bg-background text-foreground lg:grid-cols-2">
      {/* Ảnh minh hoạ — chỉ hiện từ lg trở lên */}
      <aside aria-hidden="true" className="relative hidden overflow-hidden lg:block">
        <Art light={art.light} dark={art.dark} className="absolute inset-0" position="center" />
        <p className="absolute inset-x-8 bottom-8 mx-auto max-w-sm rounded-2xl bg-background/80 px-5 py-4 text-center text-sm font-medium shadow-lg backdrop-blur">
          {art.tagline}
        </p>
      </aside>

      {/* Cột form */}
      <div className="flex min-w-0 flex-col">
        {/* Banner ảnh cho màn hình nhỏ */}
        <div aria-hidden="true" className="relative h-36 overflow-hidden sm:h-48 lg:hidden">
          <Art light={art.light} dark={art.dark} className="absolute inset-0" position="center 32%" />
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-background to-transparent" />
        </div>

        <main className="flex flex-1 items-start justify-center px-5 py-8 sm:px-10 lg:items-center lg:py-12">
          <div className="w-full max-w-md">
            <Link
              to="/"
              className="mb-8 inline-flex min-h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold transition-colors hover:bg-surface-raised"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Về cửa hàng
            </Link>

            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-foreground/70">{description}</p>

            {reason && <div role="status" className="mt-5 rounded-2xl bg-foreground/5 p-3 text-sm">{reason}</div>}

            <div className="mt-8">{children}</div>

            <p className="mt-8 text-center text-sm text-foreground/70">{footer}</p>
          </div>
        </main>
      </div>
    </div>
  )
}

function Art({ light, dark, className, position }: { light: string; dark: string; className: string; position: string }) {
  return (
    <>
      <div className={`${className} bg-cover dark:hidden`} style={{ backgroundImage: `url('${light}')`, backgroundPosition: position }} />
      <div className={`${className} hidden bg-cover dark:block`} style={{ backgroundImage: `url('${dark}')`, backgroundPosition: position }} />
    </>
  )
}