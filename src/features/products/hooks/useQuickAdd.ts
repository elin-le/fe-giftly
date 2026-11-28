import { useAuthGate } from '@/features/auth/hooks/useAuthGate'
import { useCartActions } from '@/features/cart/hooks/useCartActions'
import type { Product } from '../types'

/** Thêm nhanh biến thể duy nhất của sản phẩm vào giỏ; giỏ lưu theo tài khoản nên cần đăng nhập. */
export function useQuickAdd() {
  const requireAuth = useAuthGate()
  const { addVariant } = useCartActions()
  return (product: Product) => {
    const [variant] = product.variants
    if (variant) requireAuth('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.', () => void addVariant(variant.id, product.name))
  }
}
