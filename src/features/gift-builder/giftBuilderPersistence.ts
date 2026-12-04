import { z } from 'zod'
import {
  DIMENSION_UNITS,
  MESSAGE_RENDERING_METHODS,
  PRODUCT_TYPES,
  RETURN_POLICIES,
  WEIGHT_UNITS,
} from '@/features/products/types'
import type { GiftBoxDraft } from './types'

const STORAGE_PREFIX = 'giftly:gift-builder'

const dimensionsSchema = z.object({
  length: z.number().finite().nonnegative(),
  width: z.number().finite().nonnegative(),
  height: z.number().finite().nonnegative(),
  unit: z.enum(DIMENSION_UNITS),
}).nullable()

const weightSchema = z.object({
  value: z.number().finite().nonnegative(),
  unit: z.enum(WEIGHT_UNITS),
}).nullable()

const policySchema = z.object({
  isPerishable: z.boolean(),
  shelfLifeHours: z.number().finite().nullable(),
  returnPolicy: z.enum(RETURN_POLICIES).nullable(),
  advancePaymentPercent: z.number().finite().nullable(),
}).nullable()

const draftSchema = z.object({
  box: z.object({
    variantId: z.string(),
    productId: z.string(),
    productName: z.string(),
    optionLabel: z.string().nullable(),
    price: z.number().finite(),
    stockQuantity: z.number().int().nonnegative(),
    imageUrl: z.string().nullable(),
    inner: dimensionsSchema,
    maxWeight: weightSchema,
    policy: policySchema,
  }).nullable(),
  items: z.array(z.object({
    variantId: z.string(),
    productId: z.string(),
    productName: z.string(),
    optionLabel: z.string().nullable(),
    productType: z.enum(PRODUCT_TYPES),
    listPrice: z.number().finite(),
    stockQuantity: z.number().int().nonnegative(),
    quantity: z.number().int().positive(),
    imageUrl: z.string().nullable(),
    dimensions: dimensionsSchema,
    weight: weightSchema,
    policy: policySchema,
    messageText: z.string(),
    messageRenderingMethod: z.enum(MESSAGE_RENDERING_METHODS),
  })),
})

const ownerKey = (userId: string | null): string => userId ?? 'guest'
const draftStorageKey = (userId: string | null): string => `${STORAGE_PREFIX}:draft:${ownerKey(userId)}`
const configIdStorageKey = (userId: string): string => `${STORAGE_PREFIX}:config-id:${userId}`

export interface DraftCacheRead {
  draft: GiftBoxDraft | null
  invalid: boolean
}

export function readGiftBoxDraftCache(userId: string | null): DraftCacheRead {
  const raw = localStorage.getItem(draftStorageKey(userId))
  if (raw === null) return { draft: null, invalid: false }

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    localStorage.removeItem(draftStorageKey(userId))
    return { draft: null, invalid: true }
  }

  const result = draftSchema.safeParse(value)
  if (!result.success) {
    localStorage.removeItem(draftStorageKey(userId))
    return { draft: null, invalid: true }
  }
  return { draft: result.data, invalid: false }
}

export const saveGiftBoxDraftCache = (userId: string | null, draft: GiftBoxDraft): void =>
  localStorage.setItem(draftStorageKey(userId), JSON.stringify(draft))

export const readSavedGiftBoxId = (userId: string): string | null =>
  localStorage.getItem(configIdStorageKey(userId))

export const saveGiftBoxId = (userId: string, id: string): void =>
  localStorage.setItem(configIdStorageKey(userId), id)

export const clearSavedGiftBoxId = (userId: string): void =>
  localStorage.removeItem(configIdStorageKey(userId))

export function clearGiftBoxPersistence(userId: string | null): void {
  if (userId) clearSavedGiftBoxId(userId)
  localStorage.removeItem(draftStorageKey(userId))
  if (userId) localStorage.removeItem(draftStorageKey(null))
}
