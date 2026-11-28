import { useEffect, useRef, useState } from 'react'
import { toApiError } from '@/api/errors'
import { notify } from '@/lib/notify'
import { useAuthStore } from '@/stores/authStore'
import { giftBoxApi } from '../api/giftBoxApi'
import { draftFromView, EMPTY_DRAFT, toDraftPayload } from '../giftBox'
import {
  clearSavedGiftBoxId,
  readGiftBoxDraftCache,
  readSavedGiftBoxId,
  saveGiftBoxDraftCache,
  saveGiftBoxId,
} from '../giftBuilderPersistence'
import { useGiftBuilderStore } from '../giftBuilderStore'
import type { GiftBoxDraft } from '../types'

const draftSignature = (draft: GiftBoxDraft): string => JSON.stringify(draft)
const hasDraft = (draft: GiftBoxDraft): boolean => draft.box !== null || draft.items.length > 0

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
  const identity = userId ?? 'guest'

  useEffect(() => {
    if (isRestoring || (ownerRef.current === identity && readyIdentity === identity)) return

    let cancelled = false
    const previousIdentity = ownerRef.current
    const keepingGuestDraft = previousIdentity === 'guest' && userId !== null
    ownerRef.current = identity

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
            if (cancelled) return
            configIdRef.current = { userId, id: savedId }
            const restored = draftFromView(view)
            const latestDraft = useGiftBuilderStore.getState().draft
            const changedWhileRestoring = draftSignature(latestDraft) !== initialDraftSignature
            if (!changedWhileRestoring) useGiftBuilderStore.getState().load(restored, null)
            cacheDraft(userId, changedWhileRestoring ? latestDraft : restored)
            lastSavedSignature.current = draftSignature(restored)
            setReadyIdentity(identity)
            return
          } catch (error) {
            if (cancelled) return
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
        setReadyIdentity(identity)
      } catch {
        if (cancelled) return
        notify.error('Không thể đọc bản nháp đã lưu trên thiết bị. Bản nháp hiện tại chỉ còn trong phiên này.')
        lastSavedSignature.current = userId ? null : draftSignature(useGiftBuilderStore.getState().draft)
        setReadyIdentity(identity)
      }
    }

    void restore()
    return () => {
      cancelled = true
    }
  }, [identity, isRestoring, readyIdentity, userId])

  useEffect(() => {
    if (isRestoring || readyIdentity !== identity) return
    cacheDraft(userId, draft)
  }, [draft, identity, isRestoring, readyIdentity, userId])

  useEffect(() => {
    if (isRestoring || readyIdentity !== identity || !userId) return
    const payload = toDraftPayload(draft)
    if (!payload) return

    const signature = draftSignature(draft)
    if (signature === lastSavedSignature.current) return

    const timeout = window.setTimeout(() => {
      saveQueue.current = saveQueue.current
        .then(async () => {
          if (ownerRef.current !== identity) return
          const targetId = editingId
            ?? (configIdRef.current?.userId === userId ? configIdRef.current.id : null)
            ?? readSavedGiftBoxId(userId)
          const saved = targetId
            ? await giftBoxApi.update(targetId, payload)
            : await giftBoxApi.create(payload)
          configIdRef.current = { userId, id: saved.id }
          if (ownerRef.current === identity) lastSavedSignature.current = signature
          try {
            saveGiftBoxId(userId, saved.id)
          } catch {
            notify.error('Bản nháp đã được gửi lên máy chủ nhưng không lưu được mã cấu hình trên thiết bị.')
          }
        })
        .catch((error: unknown) => {
          if (ownerRef.current === identity) {
            notify.error(`Không thể đồng bộ bản nháp với máy chủ: ${toApiError(error).message}`)
          }
        })
    }, 500)

    return () => window.clearTimeout(timeout)
  }, [draft, editingId, identity, isRestoring, readyIdentity, userId])
}
