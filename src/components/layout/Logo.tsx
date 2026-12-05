import { Link } from 'react-router-dom'

export function Logo() {
  return (
    <Link to="/" className="flex items-center rounded-full" aria-label="Giftly — trang chủ">
      <img src="/logo/giftly-logo-light.svg" alt="" className="h-8 w-auto dark:hidden sm:h-9" />
      <img src="/logo/giftly-logo-dark.svg" alt="" aria-hidden="true" className="hidden h-8 w-auto dark:block sm:h-9" />
    </Link>
  )
}
