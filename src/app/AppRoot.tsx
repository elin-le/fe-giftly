import { Outlet } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { useCartSync } from '@/features/cart/hooks/useCartSync'
import { GiftBuilderActionsProvider } from '@/features/gift-builder/GiftBuilderActionsContext'
import { useGiftBuilderPersistence } from '@/features/gift-builder/hooks/useGiftBuilderPersistence'

/**
 * Gốc của mọi route: đồng bộ giỏ hàng, khôi phục/lưu bản nháp hộp quà và đặt vùng thông báo dùng chung.
 */
export function AppRoot() {
  useCartSync()
  const giftBuilderActions = useGiftBuilderPersistence()

  return (
    <>
      <GiftBuilderActionsProvider value={giftBuilderActions}>
        <Outlet />
      </GiftBuilderActionsProvider>
      <Toaster />
    </>
  )
}
