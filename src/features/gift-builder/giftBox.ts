import { MESSAGE_MAX_LENGTH, MAX_CONTENT_ITEMS } from './constants'
import { isComplimentaryInBox } from './componentRole'
import { fitsInsideBox, toGrams } from './fit'
import { entryName, type VariantEntry } from './catalog'
import { mergePolicies, type MergedPolicy } from '@/features/products/policy'
import { getThumbnailUrl, isVariantPurchasable } from '@/features/products/productRules'
import type { MessageRenderingMethod } from '@/features/products/types'
import type { BoxChoice, BoxItem, GiftBoxDraft, GiftBoxPayload, GiftBoxView } from './types'

export const EMPTY_DRAFT: GiftBoxDraft = { box: null, items: [] }

export const toBoxChoice = (entry: VariantEntry): BoxChoice => ({
  variantId: entry.variant.id,
  productId: entry.product.id,
  productName: entryName(entry),
  optionLabel: entry.label,
  price: entry.variant.price,
  stockQuantity: entry.variant.stockQuantity,
  imageUrl: getThumbnailUrl(entry.product, entry.variant.id) ?? null,
  inner: entry.variant.giftBoxDetail?.inner ?? null,
  maxWeight: entry.variant.giftBoxDetail?.maxWeight ?? null,
  policy: entry.variant.policy,
})

export const toBoxItem = (entry: VariantEntry, quantity: number, previous?: BoxItem): BoxItem => ({
  ...(previous?.id && { id: previous.id }),
  variantId: entry.variant.id,
  productId: entry.product.id,
  productName: entryName(entry),
  optionLabel: entry.label,
  productType: entry.product.productType,
  listPrice: entry.variant.price,
  stockQuantity: entry.variant.stockQuantity,
  quantity,
  imageUrl: getThumbnailUrl(entry.product, entry.variant.id) ?? null,
  dimensions: entry.variant.dimensions,
  weight: entry.variant.weight,
  policy: entry.variant.policy,
  messageText: previous?.messageText ?? '',
  messageRenderingMethod: previous?.messageRenderingMethod ?? 'HANDWRITTEN',
})

/** Giá khách phải trả cho một món: phụ kiện đóng gói miễn phí (nhưng vẫn trừ kho). */
export const getItemPrice = (item: Pick<BoxItem, 'productType' | 'listPrice'>): number =>
  isComplimentaryInBox(item.productType) ? 0 : item.listPrice

export const countItems = (items: readonly Pick<BoxItem, 'quantity'>[]): number =>
  items.reduce((sum, item) => sum + item.quantity, 0)

/** Số món quà thật sự (không tính phụ kiện và thiệp). */
export const countContent = (draft: GiftBoxDraft): number =>
  countItems(draft.items.filter((item) => item.productType !== 'PACKAGING_ACCESSORY' && item.productType !== 'GREETING_CARD'))

export const getItemQuantity = (draft: GiftBoxDraft, variantId: string): number =>
  draft.items.find((item) => item.variantId === variantId)?.quantity ?? 0

/** Số lượng tối đa theo tồn kho, giới hạn số món, tải trọng và kích thước từng món. */
export function getMaxItemQuantity(draft: GiftBoxDraft, entry: VariantEntry): number {
  if (!isVariantPurchasable(entry.variant) || entry.product.status !== 'AVAILABLE') return 0

  const current = draft.items.find((item) => item.variantId === entry.variant.id)
  const others = draft.items.filter((item) => item.variantId !== entry.variant.id)
  const maxByCount = MAX_CONTENT_ITEMS - countItems(others)
  const stockLimit = Math.min(entry.variant.stockQuantity, maxByCount)

  for (let quantity = stockLimit; quantity > 0; quantity--) {
    const items = [...others, toBoxItem(entry, quantity, current)]
    const maxWeightG = draft.box?.maxWeight ? toGrams(draft.box.maxWeight) : null
    const weightUsedG = items.reduce(
      (sum, item) => sum + (item.weight ? toGrams(item.weight) * item.quantity : 0),
      0,
    )
    const exceedsWeight = maxWeightG !== null && weightUsedG > maxWeightG
    const boxInner = draft.box?.inner
    const itemDoesNotFit = boxInner !== null
      && boxInner !== undefined
      && items.some((item) =>
        item.productType === 'REGULAR'
        && item.dimensions !== null
        && !fitsInsideBox(item.dimensions, boxInner),
      )
    if (!exceedsWeight && !itemDoesNotFit) return quantity
  }
  return 0
}

/** Giá hộp = giá hộp chứa + Σ giá (đã miễn phí phụ kiện) × số lượng; khớp cách server tính. */
export const calcGiftBoxTotal = (draft: GiftBoxDraft): number =>
  (draft.box?.price ?? 0) + draft.items.reduce((sum, item) => sum + getItemPrice(item) * item.quantity, 0)

/** Chính sách tổng hợp của hộp (không đổi trả nếu có món không đổi trả; đặt cọc theo tỷ lệ cao nhất). */
export const getDraftPolicy = (draft: GiftBoxDraft): MergedPolicy =>
  mergePolicies([draft.box?.policy, ...draft.items.map((item) => item.policy)])

/** Chọn hộp chứa; chọn lại hộp đang chọn thì giữ nguyên. */
export function chooseBox(draft: GiftBoxDraft, entry: VariantEntry): GiftBoxDraft {
  if (!isVariantPurchasable(entry.variant) || entry.product.status !== 'AVAILABLE') return draft
  return { ...draft, box: toBoxChoice(entry) }
}

/**
 * Đặt số lượng một món, tự giới hạn theo tồn kho, số món tối đa và sức chứa của hộp (khối lượng, thể tích);
 * về 0 (hoặc không hợp lệ) thì bỏ món.
 */
export function setItemQuantity(draft: GiftBoxDraft, entry: VariantEntry, quantity: number): GiftBoxDraft {
  if (!isVariantPurchasable(entry.variant) || entry.product.status !== 'AVAILABLE') return draft

  const current = draft.items.find((item) => item.variantId === entry.variant.id)
  const others = draft.items.filter((item) => item.variantId !== entry.variant.id)
  const wanted = Number.isFinite(quantity) ? Math.max(Math.trunc(quantity), 0) : 0
  const nextQuantity = Math.min(wanted, getMaxItemQuantity(draft, entry))
  if (nextQuantity === 0) return current ? { ...draft, items: others } : draft

  const nextItem = toBoxItem(entry, nextQuantity, current)
  return {
    ...draft,
    items: current
      ? draft.items.map((item) => (item.variantId === entry.variant.id ? nextItem : item))
      : [...others, nextItem],
  }
}

export const addItem = (draft: GiftBoxDraft, entry: VariantEntry): GiftBoxDraft =>
  setItemQuantity(draft, entry, getItemQuantity(draft, entry.variant.id) + 1)

/** Bật/tắt một món số lượng 1 (phụ kiện, thiệp). */
export const toggleItem = (draft: GiftBoxDraft, entry: VariantEntry): GiftBoxDraft =>
  setItemQuantity(draft, entry, getItemQuantity(draft, entry.variant.id) > 0 ? 0 : 1)

export const removeDraftItem = (draft: GiftBoxDraft, variantId: string): GiftBoxDraft => {
  const items = draft.items.filter((item) => item.variantId !== variantId)
  return items.length === draft.items.length ? draft : { ...draft, items }
}

/** Đặt lời chúc và cách thể hiện cho một thiệp trong hộp. */
export function setCardMessage(
  draft: GiftBoxDraft, variantId: string, patch: { messageText?: string; messageRenderingMethod?: MessageRenderingMethod },
): GiftBoxDraft {
  return {
    ...draft,
    items: draft.items.map((item) =>
      item.variantId === variantId && item.productType === 'GREETING_CARD'
        ? {
            ...item,
            ...(patch.messageText !== undefined && { messageText: patch.messageText.slice(0, MESSAGE_MAX_LENGTH) }),
            ...(patch.messageRenderingMethod && { messageRenderingMethod: patch.messageRenderingMethod }),
          }
        : item,
    ),
  }
}

/**
 * Dựng bản nháp từ cấu hình đã lưu để khách chỉnh sửa. Bỏ qua giới hạn sức chứa (cấu hình đã được server chấp nhận)
 * và món đã ngừng bán/không còn trong danh mục.
 */
export function draftFromView(view: GiftBoxView, entries: readonly VariantEntry[] = []): GiftBoxDraft {
  const find = (variantId: string) => entries.find((entry) => entry.variant.id === variantId)
  const boxEntry = find(view.box.variantId)
  const catalogBox = boxEntry ? toBoxChoice(boxEntry) : null
  const box = catalogBox && boxEntry
    ? {
        ...catalogBox,
        productName: view.box.productName,
        optionLabel: view.box.optionLabel,
        price: view.box.unitPrice,
        stockQuantity: view.box.stockQuantity ?? boxEntry.variant.stockQuantity,
        imageUrl: view.box.imageUrl ?? catalogBox.imageUrl,
        inner: view.box.giftBoxDetail?.inner ?? boxEntry.variant.giftBoxDetail?.inner ?? null,
        maxWeight: view.box.giftBoxDetail?.maxWeight ?? boxEntry.variant.giftBoxDetail?.maxWeight ?? null,
        policy: view.box.policy ?? boxEntry.variant.policy,
      }
    : {
        variantId: view.box.variantId,
        productId: view.box.productId,
        productName: view.box.productName,
        optionLabel: view.box.optionLabel,
        price: view.box.unitPrice,
        stockQuantity: view.box.stockQuantity ?? 1,
        imageUrl: view.box.imageUrl ?? null,
        inner: view.box.giftBoxDetail?.inner ?? null,
        maxWeight: view.box.giftBoxDetail?.maxWeight ?? null,
        policy: view.box.policy ?? null,
      }
  const items = view.items.map((line) => {
    const entry = find(line.variantId)
    const item = entry
      ? toBoxItem(entry, line.quantity)
      : {
          variantId: line.variantId,
          productId: line.productId,
          productName: line.productName,
          optionLabel: line.optionLabel,
          productType: line.productType,
          listPrice: line.listPrice,
          stockQuantity: line.stockQuantity ?? line.quantity,
          quantity: line.quantity,
          imageUrl: line.imageUrl ?? null,
          dimensions: line.dimensions ?? null,
          weight: line.weight ?? null,
          policy: line.policy ?? null,
          messageText: '',
          messageRenderingMethod: 'HANDWRITTEN' as const,
        }
    return {
      ...item,
      ...(line.id && { id: line.id }),
      ...(entry && {
        productName: line.productName,
        optionLabel: line.optionLabel,
        listPrice: line.listPrice,
        stockQuantity: line.stockQuantity ?? entry.variant.stockQuantity,
        imageUrl: line.imageUrl ?? item.imageUrl,
        dimensions: line.dimensions ?? entry.variant.dimensions,
        weight: line.weight ?? entry.variant.weight,
        policy: line.policy ?? entry.variant.policy,
      }),
      messageText: line.messageText ?? '',
      messageRenderingMethod: line.messageRenderingMethod ?? item.messageRenderingMethod,
    }
  })
  return { box, items }
}

/** Danh sách lỗi ngăn việc hoàn tất hộp quà; rỗng nghĩa là hợp lệ. */
export function getDraftIssues(draft: GiftBoxDraft): string[] {
  if (!draft.box) return ['Chưa chọn hộp quà.']

  const issues: string[] = []
  const contentCount = countContent(draft)
  if (contentCount === 0) issues.push('Hộp quà chưa có món nào.')
  if (countItems(draft.items) > MAX_CONTENT_ITEMS) issues.push(`Hộp chỉ chứa tối đa ${MAX_CONTENT_ITEMS} món.`)
  const maxWeightG = draft.box.maxWeight ? toGrams(draft.box.maxWeight) : null
  const weightUsedG = draft.items.reduce(
    (sum, item) => sum + (item.weight ? toGrams(item.weight) * item.quantity : 0),
    0,
  )
  if (maxWeightG !== null && weightUsedG > maxWeightG) {
    issues.push('Các món vượt quá trọng lượng tối đa của hộp.')
  }
  if (draft.box.inner) {
    for (const item of draft.items) {
      if (
        item.productType === 'REGULAR'
        && item.dimensions !== null
        && !fitsInsideBox(item.dimensions, draft.box.inner)
      ) {
        issues.push(`"${item.productName}" không vừa kích thước lòng hộp.`)
      }
    }
  }
  for (const item of draft.items) {
    if (item.quantity > item.stockQuantity) issues.push(`"${item.productName}" chỉ còn ${item.stockQuantity} sản phẩm.`)
    if (item.messageText.length > MESSAGE_MAX_LENGTH) issues.push(`Lời chúc tối đa ${MESSAGE_MAX_LENGTH} ký tự.`)
  }
  return issues
}

/** Chuyển bản nháp thành payload gửi server; `null` nếu còn lỗi. Không gửi giá — server tự tính. */
export function toDraftPayload(draft: GiftBoxDraft): GiftBoxPayload | null {
  if (!draft.box) return null
  return {
    boxVariantId: draft.box.variantId,
    items: draft.items.map((item) => {
      const message = item.productType === 'GREETING_CARD' ? item.messageText.trim() : ''
      return {
        productVariantId: item.variantId,
        quantity: item.quantity,
        ...(message && { messageText: message, messageRenderingMethod: item.messageRenderingMethod }),
      }
    }),
  }
}

/** Chỉ trả payload khi bản nháp đủ điều kiện đặt mua. */
export function toPayload(draft: GiftBoxDraft): GiftBoxPayload | null {
  if (getDraftIssues(draft).length > 0) return null
  return toDraftPayload(draft)
}
