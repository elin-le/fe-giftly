/**
 * Ảnh nền chìm cho các trang đăng nhập / đăng ký.
 * Hai ảnh riêng cho chế độ sáng và tối; chế độ tối chuyển bằng biến thể `dark:` của Tailwind.
 * Đặt hai file SVG trong `public/auth/`.
 */
export function AuthBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center dark:hidden"
        style={{ backgroundImage: "url('/auth/auth-bg-light.svg')" }}
      />
      <div
        className="absolute inset-0 hidden bg-cover bg-center dark:block"
        style={{ backgroundImage: "url('/auth/auth-bg-dark.svg')" }}
      />
    </div>
  )
}