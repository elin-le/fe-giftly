import type { Cart, CartItem } from './types'

const policy = { returnPolicy: 'RETURNABLE', advancePaymentPercent: 0, advanceAmount: 0 } as const

export const makeVariantItem = (overrides: Partial<CartItem> = {}): CartItem => ({
  id: 'ci1',
  quantity: 1,
  unitPrice: 100000,
  subtotal: 100000,
  ...policy,
  variant: { id: 'v1', productId: 'p1', productName: 'Nến thơm Hoa Nhài', sku: 'CANDLE-100', optionLabel: null, imageUrl: null, stockQuantity: 10, isGiftSet: false, productType: 'REGULAR' },
  selections: [],
  ...overrides,
})

/** Dựng giỏ hàng; tổng tiền tự tính từ các dòng (phí ship 30.000₫ trừ khi giỏ trống). */
export function makeCart(items: CartItem[] = [], overrides: Partial<Cart> = {}): Cart {
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0)
  const shippingFee = items.length === 0 ? 0 : 30000
  const requiredAdvanceAmount = items.reduce((sum, item) => sum + item.advanceAmount, 0)
  return { id: 'cart1', updatedAt: null, items, subtotal, shippingFee, totalAmount: subtotal + shippingFee, requiredAdvanceAmount, ...overrides }
}
