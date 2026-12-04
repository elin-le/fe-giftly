import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mapGiftBox } from '@/api/be/giftBoxMapper'
import { useAuthStore } from '@/stores/authStore'
import { giftBoxApi } from '../api/giftBoxApi'
import { useGiftBuilderStore } from '../giftBuilderStore'
import { entryOf, makeAccessory, makeBox, makeGift } from '../testUtils'
import { draftFromView } from '../giftBox'
import {
  readGiftBoxDraftCache,
  readSavedGiftBoxId,
  saveGiftBoxDraftCache,
  saveGiftBoxId,
} from '../giftBuilderPersistence'
import { useGiftBuilderPersistence } from './useGiftBuilderPersistence'

vi.mock('../api/giftBoxApi', () => ({
  giftBoxApi: {
    create: vi.fn(),
    get: vi.fn(),
    update: vi.fn(),
    removeItem: vi.fn(),
    removeComponent: vi.fn(),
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
    vi.mocked(giftBoxApi.removeItem).mockReset()
    vi.mocked(giftBoxApi.removeComponent).mockReset()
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

  it('uses the saved backend estimate and hides it as soon as the draft changes', async () => {
    const boxEntry = entryOf(makeBox())
    const estimate = {
      occupiedVolumeCm3: 1600,
      capacityVolumeCm3: 1000,
      fillPercentage: 160,
      complete: true,
    }
    const response = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [],
      totalPrice: boxEntry.variant.price,
      capacityEstimate: estimate,
    }, new Map([[boxEntry.variant.id, boxEntry]]))
    vi.mocked(giftBoxApi.get).mockResolvedValue(response)
    saveGiftBoxId('user-1', 'config-1')
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { result, unmount } = renderHook(() => useGiftBuilderPersistence())
    await waitFor(() => expect(result.current.capacityEstimate).toEqual(estimate))
    expect(result.current.capacityEstimateStatus).toBe('ready')

    act(() => useGiftBuilderStore.getState().addItem(entryOf(makeGift())))

    expect(result.current.capacityEstimate).toBeNull()
    expect(result.current.capacityEstimateStatus).toBe('pending')
    unmount()
  })

  it('removes a saved regular item using its server line ID and loads the updated box', async () => {
    const boxEntry = entryOf(makeBox())
    const giftEntry = entryOf(makeGift())
    const catalog = new Map([
      [boxEntry.variant.id, boxEntry],
      [giftEntry.variant.id, giftEntry],
    ])
    const savedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [{
        id: 'server-item-1',
        variantId: giftEntry.variant.id,
        productName: giftEntry.product.name,
        sku: giftEntry.variant.sku,
        price: giftEntry.variant.price,
        quantity: 1,
        subtotal: giftEntry.variant.price,
      }],
      totalPrice: boxEntry.variant.price + giftEntry.variant.price,
    }, catalog)
    const updatedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [],
      totalPrice: boxEntry.variant.price,
    }, catalog)
    vi.mocked(giftBoxApi.get).mockResolvedValue(savedView)
    vi.mocked(giftBoxApi.removeItem).mockResolvedValue(updatedView)
    saveGiftBoxId('user-1', 'config-1')
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { result, unmount } = renderHook(() => useGiftBuilderPersistence())
    await waitFor(() => expect(useGiftBuilderStore.getState().draft.items).toHaveLength(1))

    await act(async () => {
      await result.current.removeItem(giftEntry.variant.id)
    })

    expect(giftBoxApi.get).toHaveBeenCalledTimes(2)
    expect(giftBoxApi.removeItem).toHaveBeenCalledWith('config-1', 'server-item-1')
    expect(useGiftBuilderStore.getState().draft.items).toHaveLength(0)
    unmount()
  })

  it('does not call the server when removing an unsaved guest item', async () => {
    const giftEntry = entryOf(makeGift())
    const { result } = renderHook(() => useGiftBuilderPersistence())
    act(() => useGiftBuilderStore.getState().addItem(giftEntry))

    await act(async () => {
      await result.current.removeItem(giftEntry.variant.id)
    })

    expect(useGiftBuilderStore.getState().draft.items).toHaveLength(0)
    expect(giftBoxApi.get).not.toHaveBeenCalled()
    expect(giftBoxApi.removeItem).not.toHaveBeenCalled()
  })

  it('keeps the item in the draft when the server rejects its removal', async () => {
    const boxEntry = entryOf(makeBox())
    const giftEntry = entryOf(makeGift())
    const savedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [{
        id: 'server-item-1',
        variantId: giftEntry.variant.id,
        productName: giftEntry.product.name,
        sku: giftEntry.variant.sku,
        price: giftEntry.variant.price,
        quantity: 1,
        subtotal: giftEntry.variant.price,
      }],
      totalPrice: boxEntry.variant.price + giftEntry.variant.price,
    }, new Map([
      [boxEntry.variant.id, boxEntry],
      [giftEntry.variant.id, giftEntry],
    ]))
    vi.mocked(giftBoxApi.get).mockResolvedValue(savedView)
    vi.mocked(giftBoxApi.removeItem).mockRejectedValue(new Error('Không thể xóa món'))
    saveGiftBoxId('user-1', 'config-1')
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { result, unmount } = renderHook(() => useGiftBuilderPersistence())
    await waitFor(() => expect(useGiftBuilderStore.getState().draft.items).toHaveLength(1))

    await act(async () => {
      await expect(result.current.removeItem(giftEntry.variant.id)).rejects.toThrow('Không thể xóa món')
    })
    expect(useGiftBuilderStore.getState().draft.items).toHaveLength(1)
    unmount()
  })

  it('removes a saved accessory by component type and reloads the updated box', async () => {
    const boxEntry = entryOf(makeBox())
    const accessoryEntry = entryOf(makeAccessory())
    const catalog = new Map([
      [boxEntry.variant.id, boxEntry],
      [accessoryEntry.variant.id, accessoryEntry],
    ])
    const savedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      components: [{
        variantId: accessoryEntry.variant.id,
        componentType: 'WRAPPING',
        name: accessoryEntry.product.name,
        price: accessoryEntry.variant.price,
      }],
      items: [],
      totalPrice: boxEntry.variant.price,
    }, catalog)
    const updatedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      components: [],
      items: [],
      totalPrice: boxEntry.variant.price,
    }, catalog)
    vi.mocked(giftBoxApi.get)
      .mockResolvedValueOnce(savedView)
      .mockResolvedValueOnce(savedView)
      .mockResolvedValueOnce(updatedView)
    vi.mocked(giftBoxApi.removeComponent).mockResolvedValue(undefined)
    saveGiftBoxId('user-1', 'config-1')
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { result, unmount } = renderHook(() => useGiftBuilderPersistence())
    await waitFor(() => expect(useGiftBuilderStore.getState().draft.items).toHaveLength(1))

    await act(async () => {
      await result.current.removeItem(accessoryEntry.variant.id)
    })

    expect(giftBoxApi.removeComponent).toHaveBeenCalledWith('config-1', 'WRAPPING')
    expect(giftBoxApi.get).toHaveBeenCalledTimes(3)
    expect(useGiftBuilderStore.getState().draft.items).toHaveLength(0)
    unmount()
  })

  it('clears persisted drafts and prevents an in-flight autosave from restoring the purchased config ID', async () => {
    const boxEntry = entryOf(makeBox())
    const giftEntry = entryOf(makeGift())
    const catalog = new Map([
      [boxEntry.variant.id, boxEntry],
      [giftEntry.variant.id, giftEntry],
    ])
    const savedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [],
      totalPrice: boxEntry.variant.price,
    }, catalog)
    let resolveLateSave!: (view: typeof savedView) => void
    const lateSave = new Promise<typeof savedView>((resolve) => {
      resolveLateSave = resolve
    })
    vi.mocked(giftBoxApi.update).mockReturnValue(lateSave)
    vi.mocked(giftBoxApi.get).mockResolvedValue(savedView)
    vi.mocked(giftBoxApi.create).mockResolvedValue({ ...savedView, id: 'config-2' })
    saveGiftBoxId('user-1', 'config-1')
    const persistedDraft = draftFromView(savedView)
    saveGiftBoxDraftCache('user-1', persistedDraft)
    saveGiftBoxDraftCache(null, persistedDraft)
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { result, unmount } = renderHook(() => useGiftBuilderPersistence())
    await waitFor(() => expect(useGiftBuilderStore.getState().draft.box?.variantId).toBe(boxEntry.variant.id))
    act(() => useGiftBuilderStore.getState().addItem(giftEntry))
    await waitFor(() => expect(giftBoxApi.update).toHaveBeenCalledWith(
      'config-1',
      expect.objectContaining({ items: [{ productVariantId: giftEntry.variant.id, quantity: 1 }] }),
    ))

    await act(async () => result.current.clearAfterPurchase())
    expect(useGiftBuilderStore.getState().draft).toEqual({ box: null, items: [] })
    expect(readSavedGiftBoxId('user-1')).toBeNull()
    expect(readGiftBoxDraftCache('user-1').draft).toBeNull()
    expect(readGiftBoxDraftCache(null).draft).toBeNull()

    await act(async () => resolveLateSave(savedView))
    expect(readSavedGiftBoxId('user-1')).toBeNull()

    act(() => useGiftBuilderStore.getState().chooseBox(boxEntry))
    await waitFor(() => expect(giftBoxApi.create).toHaveBeenCalledTimes(1), { timeout: 2000 })
    expect(giftBoxApi.update).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('ignores a restore response that arrives after the draft was cleared by a purchase', async () => {
    const boxEntry = entryOf(makeBox())
    const savedView = mapGiftBox({
      id: 'config-1',
      boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
      items: [],
      totalPrice: boxEntry.variant.price,
    }, new Map([[boxEntry.variant.id, boxEntry]]))
    let resolveRestore!: (view: typeof savedView) => void
    const pendingRestore = new Promise<typeof savedView>((resolve) => {
      resolveRestore = resolve
    })
    vi.mocked(giftBoxApi.get).mockReturnValue(pendingRestore)
    saveGiftBoxId('user-1', 'config-1')
    useAuthStore.getState().setSession({
      accessToken: 'token',
      user: { id: 'user-1', email: 'user@example.com', fullName: 'User', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] },
    })

    const { result, unmount } = renderHook(() => useGiftBuilderPersistence())
    await waitFor(() => expect(giftBoxApi.get).toHaveBeenCalledWith('config-1'))
    await act(async () => result.current.clearAfterPurchase())
    resolveRestore(savedView)
    await act(async () => {
      await pendingRestore
    })

    expect(useGiftBuilderStore.getState().draft).toEqual({ box: null, items: [] })
    expect(readSavedGiftBoxId('user-1')).toBeNull()
    unmount()
  })
})
