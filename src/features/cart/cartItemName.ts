import type { CartItem } from './types'

/** Tên hiển thị của một dòng giỏ hàng: "Sản phẩm (biến thể)" hoặc "Hộp quà tùy chỉnh · <tên hộp>". */
export function getCartItemName(item: CartItem): string {
  return item.variant.optionLabel ? `${item.variant.productName} (${item.variant.optionLabel})` : item.variant.productName
}
