import { useGiftBuilderStore } from '@/features/gift-builder/giftBuilderStore'
import { notify } from '@/lib/notify'
import { getVariantLabel } from '../productRules'
import type { Product, ProductVariant } from '../types'

/** Thêm sản phẩm đang xem vào hộp quà custom (chọn hộp hoặc thêm món) kèm thông báo kết quả. */
export function useCustomBoxActions(product: Product, variant: ProductVariant | undefined, customRole: 'box' | 'item' | null) {
  const addItem = useGiftBuilderStore((state) => state.addItem)
  const chooseBox = useGiftBuilderStore((state) => state.chooseBox)

  return () => {
    if (!variant || !customRole) return
    const entry = { product, variant, label: getVariantLabel(product, variant) }
    const draft = () => useGiftBuilderStore.getState().draft

    if (customRole === 'box') {
      chooseBox(entry)
      if (draft().box?.variantId !== variant.id) return notify.error('Không thể chọn hộp này. Vui lòng kiểm tra lại tình trạng sản phẩm.')
      return notify.success('Đã chọn hộp cho hộp quà custom.')
    }

    const quantityOf = () => draft().items.find((item) => item.variantId === variant.id)?.quantity ?? 0
    const before = quantityOf()
    addItem(entry)
    if (quantityOf() <= before) return notify.error('Không thể thêm món này. Có thể món đã hết hàng hoặc hộp không đủ sức chứa.')
    notify.success('Đã thêm món vào hộp quà custom.', { description: 'Bạn có thể tiếp tục xem sản phẩm rồi tùy chỉnh hộp sau.' })
  }
}
