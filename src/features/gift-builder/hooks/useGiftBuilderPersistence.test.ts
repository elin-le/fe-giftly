import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapGiftBox } from '@/api/be/giftBoxMapper'
import { useAuthStore } from '@/stores/authStore'
import { giftBoxApi } from '../api/giftBoxApi'
import { useGiftBuilderStore } from '../giftBuilderStore'
import { entryOf, makeBox } from '../testUtils'
import { readSavedGiftBoxId, saveGiftBoxId } from '../giftBuilderPersistence'
import { useGiftBuilderPersistence } from './useGiftBuilderPersistence'

vi.mock('../api/giftBoxApi', () => ({
  giftBoxApi: {
    create: vi.fn(),
    get: vi.fn(),
    update: vi.fn(),
  },
}))

describe('useGiftBuilderPersistence', () => {
  beforeEach(() => {
    localStorage.clear()
    useAuthStore.getState().signOut()
    useAuthStore.getState().setRestoring(false)
    useGiftBuilderStore.getState().reset()
    vi.mocked(giftBoxApi.create).mockReset()
    vi.mocked(giftBoxApi.get).mockReset()
    vi.mocked(giftBoxApi.update).mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('migrates a guest draft to a new account and creates its BE configuration', async () => {
    const boxEntry = entryOf(makeBox())
    const response = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [],
      totalPrice: boxEntry.variant.price,
    }, new Map([[boxEntry.variant.id, boxEntry]]))
    vi.mocked(giftBoxApi.create).mockResolvedValue(response)

    const { unmount } = renderHook(() => useGiftBuilderPersistence())
    act(() => useGiftBuilderStore.getState().chooseBox(boxEntry))
    act(() => useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    }))

    await waitFor(() => expect(giftBoxApi.create).toHaveBeenCalledTimes(1), { timeout: 2000 })
    expect(giftBoxApi.create).toHaveBeenCalledWith({
      boxVariantId: boxEntry.variant.id,
      items: [],
    })
    expect(readSavedGiftBoxId('user-1')).toBe('config-1')
    unmount()
  })

  it('restores a saved account draft from BE without creating a duplicate configuration', async () => {
    const boxEntry = entryOf(makeBox())
    const response = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [],
      totalPrice: boxEntry.variant.price,
    }, new Map([[boxEntry.variant.id, boxEntry]]))
    vi.mocked(giftBoxApi.get).mockResolvedValue(response)
    saveGiftBoxId('user-1', 'config-1')
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { unmount } = renderHook(() => useGiftBuilderPersistence())

    await waitFor(() => expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe(boxEntry.variant.id))
    expect(giftBoxApi.get).toHaveBeenCalledWith('config-1')
    expect(giftBoxApi.create).not.toHaveBeenCalled()
    expect(giftBoxApi.update).not.toHaveBeenCalled()
    unmount()
  })
})
