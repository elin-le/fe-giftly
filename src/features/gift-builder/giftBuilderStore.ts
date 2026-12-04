import { create } from 'zustand'
import type { MessageRenderingMethod } from '@/features/products/types'
import type { VariantEntry } from './catalog'
import { addItem, chooseBox, EMPTY_DRAFT, removeDraftItem, setCardMessage, setItemQuantity, toggleItem } from './giftBox'
import type { GiftBoxDraft } from './types'

interface GiftBuilderState {
  draft: GiftBoxDraft
  /** Id cấu hình đang chỉnh sửa (khách sửa yêu cầu đã gửi); null khi thiết kế mới. */
  editingId: string | null
  load: (draft: GiftBoxDraft, editingId: string | null) => void
  chooseBox: (entry: VariantEntry) => void
  addItem: (entry: VariantEntry) => void
  setItemQuantity: (entry: VariantEntry, quantity: number) => void
  removeItem: (variantId: string) => void
  toggleItem: (entry: VariantEntry) => void
  setCardMessage: (variantId: string, patch: { messageText?: string; messageRenderingMethod?: MessageRenderingMethod }) => void
  reset: () => void
}

/** State phiên hiện tại; hook persistence lưu bản nháp cục bộ và đồng bộ cấu hình BE. */
export const useGiftBuilderStore = create<GiftBuilderState>()((set) => ({
  draft: EMPTY_DRAFT,
  editingId: null,
  load: (draft, editingId) => set({ draft, editingId }),
  chooseBox: (entry) => set(({ draft }) => ({ draft: chooseBox(draft, entry) })),
  addItem: (entry) => set(({ draft }) => ({ draft: addItem(draft, entry) })),
  setItemQuantity: (entry, quantity) => set(({ draft }) => ({ draft: setItemQuantity(draft, entry, quantity) })),
  removeItem: (variantId) => set(({ draft }) => ({ draft: removeDraftItem(draft, variantId) })),
  toggleItem: (entry) => set(({ draft }) => ({ draft: toggleItem(draft, entry) })),
  setCardMessage: (variantId, patch) => set(({ draft }) => ({ draft: setCardMessage(draft, variantId, patch) })),
  reset: () => set({ draft: EMPTY_DRAFT, editingId: null }),
}))
