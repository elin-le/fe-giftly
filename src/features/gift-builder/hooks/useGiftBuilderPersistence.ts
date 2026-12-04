import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiError } from '@/api/errors'
import { notify } from '@/lib/notify'
import { useAuthStore } from '@/stores/authStore'
import type { GiftBuilderActions } from '../GiftBuilderActionsContext'
import { giftBoxApi } from '../api/giftBoxApi'
import { draftFromView, EMPTY_DRAFT, removeDraftItem, toDraftPayload } from '../giftBox'
import {
  clearGiftBoxPersistence,
  clearSavedGiftBoxId,
  readGiftBoxDraftCache,
  readSavedGiftBoxId,
  saveGiftBoxDraftCache,
  saveGiftBoxId,
} from '../giftBuilderPersistence'
import { useGiftBuilderStore } from '../giftBuilderStore'
import type { CapacityEstimate, GiftBoxDraft, GiftBoxView } from '../types'

const draftSignature = (draft: GiftBoxDraft): string => JSON.stringify(draft)
const hasDraft = (draft: GiftBoxDraft): boolean => draft.box !== null || draft.items.length > 0

interface CapacityEstimateSnapshot {
  identity: string
  signature: string
  estimate: CapacityEstimate | null
  status: 'ready' | 'unavailable'
}

function cacheDraft(userId: string | null, draft: GiftBoxDraft) {
  try {
    saveGiftBoxDraftCache(userId, draft)
  } catch {
    notify.error('Không thể lưu bản nháp trên thiết bị. Hãy kiểm tra dung lượng lưu trữ của trình duyệt.')
  }
}

/**
 * Keeps guest drafts on-device and restores/synchronizes authenticated drafts with the backend.
 * The server remains the source of truth when an account already has a saved configuration.
 */
export function useGiftBuilderPersistence() {
  const userId = useAuthStore((state) => state.user?.id ?? null)
  const isRestoring = useAuthStore((state) => state.isRestoring)
  const draft = useGiftBuilderStore((state) => state.draft)
  const editingId = useGiftBuilderStore((state) => state.editingId)
  const [readyIdentity, setReadyIdentity] = useState<string | null>(null)
  const ownerRef = useRef<string | null>(null)
  const lastSavedSignature = useRef<string | null>(null)
  const configIdRef = useRef<{ userId: string; id: string } | null>(null)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  const persistenceGenerationRef = useRef(0)
  const pendingSaveTimeoutRef = useRef<number | null>(null)
  const isClearingDraftRef = useRef(false)
  const skipCacheWriteRef = useRef<{ identity: string; signature: string } | null>(null)
  const removingItemRef = useRef<string | null>(null)
  const [removingVariantId, setRemovingVariantId] = useState<string | null>(null)
  const [capacityEstimateSnapshot, setCapacityEstimateSnapshot] = useState<CapacityEstimateSnapshot | null>(null)
  const identity = userId ?? 'guest'
  const currentSignature = draftSignature(draft)
  const estimateMatchesDraft = capacityEstimateSnapshot?.identity === identity
    && capacityEstimateSnapshot.signature === currentSignature
  const capacityEstimate = estimateMatchesDraft ? capacityEstimateSnapshot.estimate : null
  const capacityEstimateStatus = estimateMatchesDraft
    ? capacityEstimateSnapshot.status
    : draft.box && userId
      ? 'pending'
      : 'unavailable'

  const recordCapacityEstimate = useCallback((view: GiftBoxView, savedDraft: GiftBoxDraft) => {
    setCapacityEstimateSnapshot({
      identity,
      signature: draftSignature(savedDraft),
      estimate: view.capacityEstimate,
      status: view.capacityEstimate ? 'ready' : 'unavailable',
    })
  }, [identity])

  useEffect(() => {
    if (isRestoring || (ownerRef.current === identity && readyIdentity === identity)) return

    let cancelled = false
    const previousIdentity = ownerRef.current
    const keepingGuestDraft = previousIdentity === 'guest' && userId !== null
    ownerRef.current = identity
    const restoreGeneration = persistenceGenerationRef.current
    setCapacityEstimateSnapshot(null)

    if (previousIdentity !== null && previousIdentity !== identity && !keepingGuestDraft) {
      useGiftBuilderStore.getState().reset()
    }
    const currentDraft = useGiftBuilderStore.getState().draft
    const initialDraftSignature = draftSignature(currentDraft)

    const restore = async () => {
      try {
        const cache = readGiftBoxDraftCache(userId)
        if (cache.invalid) notify.warning('Bản nháp lưu trên thiết bị không hợp lệ nên đã được bỏ qua.')

        const savedId = userId ? readSavedGiftBoxId(userId) : null
        let deferSyncUntilEdit = false
        if (savedId && userId) {
          try {
            const view = await giftBoxApi.get(savedId)
            if (cancelled || restoreGeneration !== persistenceGenerationRef.current) return
            configIdRef.current = { userId, id: savedId }
            const restored = draftFromView(view)
            recordCapacityEstimate(view, restored)
            const latestDraft = useGiftBuilderStore.getState().draft
            const changedWhileRestoring = draftSignature(latestDraft) !== initialDraftSignature
            if (!changedWhileRestoring) useGiftBuilderStore.getState().load(restored, null)
            cacheDraft(userId, changedWhileRestoring ? latestDraft : restored)
            lastSavedSignature.current = draftSignature(restored)
            setReadyIdentity(identity)
            return
          } catch (error) {
            if (cancelled || restoreGeneration !== persistenceGenerationRef.current) return
            const apiError = toApiError(error)
            if (apiError.status === 404 && userId) {
              configIdRef.current = null
              clearSavedGiftBoxId(userId)
            } else {
              deferSyncUntilEdit = true
              notify.error(`Không thể khôi phục hộp quà từ máy chủ: ${apiError.message}`)
            }
          }
        }

        const latestDraft = useGiftBuilderStore.getState().draft
        const changedWhileRestoring = draftSignature(latestDraft) !== initialDraftSignature
        const useGuestDraft = keepingGuestDraft && hasDraft(latestDraft) && !cache.draft
        const restored = changedWhileRestoring ? latestDraft : cache.draft ?? (useGuestDraft ? latestDraft : EMPTY_DRAFT)
        if (!changedWhileRestoring) useGiftBuilderStore.getState().load(restored, null)
        lastSavedSignature.current = userId
          ? deferSyncUntilEdit && !changedWhileRestoring
            ? draftSignature(restored)
            : changedWhileRestoring ? initialDraftSignature : null
          : draftSignature(restored)
        if (deferSyncUntilEdit) {
          setCapacityEstimateSnapshot({
            identity,
            signature: draftSignature(restored),
            estimate: null,
            status: 'unavailable',
          })
        }
        setReadyIdentity(identity)
      } catch {
        if (cancelled || restoreGeneration !== persistenceGenerationRef.current) return
        notify.error('Không thể đọc bản nháp đã lưu trên thiết bị. Bản nháp hiện tại chỉ còn trong phiên này.')
        const currentDraft = useGiftBuilderStore.getState().draft
        lastSavedSignature.current = userId ? null : draftSignature(currentDraft)
        setCapacityEstimateSnapshot({
          identity,
          signature: draftSignature(currentDraft),
          estimate: null,
          status: 'unavailable',
        })
        setReadyIdentity(identity)
      }
    }

    void restore()
    return () => {
      cancelled = true
    }
  }, [identity, isRestoring, readyIdentity, recordCapacityEstimate, userId])

  useEffect(() => {
    if (isRestoring || readyIdentity !== identity || isClearingDraftRef.current) return
    const skippedWrite = skipCacheWriteRef.current
    if (skippedWrite?.identity === identity) {
      skipCacheWriteRef.current = null
      if (skippedWrite.signature === currentSignature) return
    }
    cacheDraft(userId, draft)
  }, [currentSignature, draft, identity, isRestoring, readyIdentity, userId])

  useEffect(() => {
    if (isRestoring || readyIdentity !== identity || !userId || isClearingDraftRef.current) return
    const payload = toDraftPayload(draft)
    if (!payload) return

    const signature = draftSignature(draft)
    if (signature === lastSavedSignature.current) return

    const operationGeneration = persistenceGenerationRef.current
    const timeout = window.setTimeout(() => {
      pendingSaveTimeoutRef.current = null
      saveQueue.current = saveQueue.current
        .then(async () => {
          if (ownerRef.current !== identity || operationGeneration !== persistenceGenerationRef.current) return
          const targetId = editingId
            ?? (configIdRef.current?.userId === userId ? configIdRef.current.id : null)
            ?? readSavedGiftBoxId(userId)
          const saved = targetId
            ? await giftBoxApi.update(targetId, payload)
            : await giftBoxApi.create(payload)
          if (ownerRef.current !== identity || operationGeneration !== persistenceGenerationRef.current) return
          configIdRef.current = { userId, id: saved.id }
          lastSavedSignature.current = signature
          recordCapacityEstimate(saved, draft)
          try {
            saveGiftBoxId(userId, saved.id)
          } catch {
            notify.error('Bản nháp đã được gửi lên máy chủ nhưng không lưu được mã cấu hình trên thiết bị.')
          }
        })
        .catch((error: unknown) => {
          if (ownerRef.current === identity && operationGeneration === persistenceGenerationRef.current) {
            setCapacityEstimateSnapshot({
              identity,
              signature,
              estimate: null,
              status: 'unavailable',
            })
            notify.error(`Không thể đồng bộ bản nháp với máy chủ: ${toApiError(error).message}`)
          }
        })
    }, 500)
    pendingSaveTimeoutRef.current = timeout

    return () => {
      window.clearTimeout(timeout)
      if (pendingSaveTimeoutRef.current === timeout) pendingSaveTimeoutRef.current = null
    }
  }, [draft, editingId, identity, isRestoring, readyIdentity, recordCapacityEstimate, userId])

  const clearAfterPurchase = useCallback(async () => {
    if (ownerRef.current !== identity) {
      notify.warning('Đơn đã được tạo nhưng phiên tài khoản đã thay đổi; hãy kiểm tra lại bản nháp trước khi tiếp tục.')
      return
    }

    isClearingDraftRef.current = true
    persistenceGenerationRef.current += 1
    if (pendingSaveTimeoutRef.current !== null) {
      window.clearTimeout(pendingSaveTimeoutRef.current)
      pendingSaveTimeoutRef.current = null
    }

    try {
      const emptySignature = draftSignature(EMPTY_DRAFT)
      configIdRef.current = null
      lastSavedSignature.current = emptySignature
      skipCacheWriteRef.current = { identity, signature: emptySignature }
      setCapacityEstimateSnapshot(null)
      setReadyIdentity(identity)
      useGiftBuilderStore.getState().reset()

      try {
        clearGiftBoxPersistence(userId)
      } catch {
        notify.warning('Đơn đã được tạo nhưng chưa thể xóa bản nháp đã lưu trên thiết bị.')
      }
    } finally {
      isClearingDraftRef.current = false
    }
  }, [identity, userId])

  const removeItem = useCallback(async (variantId: string) => {
    if (removingItemRef.current) return
    const itemToRemove = useGiftBuilderStore.getState().draft.items.find((item) => item.variantId === variantId)
    if (
      !itemToRemove
      || (itemToRemove.productType !== 'REGULAR'
        && itemToRemove.productType !== 'PACKAGING_ACCESSORY'
        && itemToRemove.productType !== 'GREETING_CARD')
    ) return

    removingItemRef.current = variantId
    setRemovingVariantId(variantId)
    try {
      const targetId = userId
        ? editingId
          ?? (configIdRef.current?.userId === userId ? configIdRef.current.id : null)
          ?? readSavedGiftBoxId(userId)
        : null

      if (!targetId) {
        useGiftBuilderStore.getState().removeItem(variantId)
        return
      }

      const removal = saveQueue.current.then(async () => {
        if (ownerRef.current !== identity) {
          throw new Error('Tài khoản đã thay đổi. Vui lòng tải lại hộp quà trước khi thử lại.')
        }

        const draftBeforeRemoval = useGiftBuilderStore.getState().draft
        const signatureBeforeRemoval = draftSignature(draftBeforeRemoval)
        const savedView = await giftBoxApi.get(targetId)
        if (ownerRef.current !== identity) {
          throw new Error('Tài khoản đã thay đổi. Vui lòng tải lại hộp quà trước khi thử lại.')
        }
        const savedItem = savedView.items.find((item) => item.variantId === variantId)

        if (!savedItem) {
          recordCapacityEstimate(savedView, draftFromView(savedView))
          useGiftBuilderStore.getState().removeItem(variantId)
          return
        }

        let updatedView: Awaited<ReturnType<typeof giftBoxApi.get>>
        if (savedItem.role === 'PRODUCT') {
          if (!savedItem.id) {
            throw new Error('Không xác định được mã món đã lưu. Vui lòng tải lại hộp và thử lại.')
          }
          updatedView = await giftBoxApi.removeItem(targetId, savedItem.id)
        } else if (savedItem.role === 'ACCESSORY' || savedItem.role === 'GREETING_CARD') {
          if (!savedItem.componentType) {
            throw new Error('Không xác định được loại phụ kiện đã lưu. Vui lòng tải lại hộp và thử lại.')
          }
          await giftBoxApi.removeComponent(targetId, savedItem.componentType)
          updatedView = await giftBoxApi.get(targetId)
        } else {
          throw new Error('Không thể xóa hộp chứa khỏi hộp quà.')
        }

        if (ownerRef.current !== identity) {
          throw new Error('Tài khoản đã thay đổi. Vui lòng tải lại hộp quà trước khi thử lại.')
        }

        const state = useGiftBuilderStore.getState()
        const unchanged = draftSignature(state.draft) === signatureBeforeRemoval
        const serverDraft = draftFromView(updatedView)
        const nextDraft = unchanged ? serverDraft : removeDraftItem(state.draft, variantId)
        recordCapacityEstimate(updatedView, serverDraft)
        state.load(nextDraft, state.editingId)
        cacheDraft(userId, nextDraft)
        if (unchanged) lastSavedSignature.current = draftSignature(nextDraft)
      })
      saveQueue.current = removal.catch(() => undefined)
      await removal
    } finally {
      removingItemRef.current = null
      setRemovingVariantId(null)
    }
  }, [editingId, identity, recordCapacityEstimate, userId])

  return {
    removeItem,
    removingVariantId,
    capacityEstimate,
    capacityEstimateStatus,
    clearAfterPurchase,
  } satisfies GiftBuilderActions
}
