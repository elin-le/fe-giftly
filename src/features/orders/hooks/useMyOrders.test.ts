import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Order } from '../types'
import { ordersApi } from '../api/ordersApi'
import { useMyOrders } from './useMyOrders'

vi.mock('../api/ordersApi', () => ({
  ordersApi: { listMine: vi.fn() },
}))

const makeOrder = (id: string): Order => ({
  id,
  userId: 'user-1',
  customer: { id: 'user-1', fullName: 'An', email: 'an@example.com' },
  address: {
    id: 'address-1',
    recipientName: 'An',
    phone: '0900000000',
    addressLine: '12 Lê Lợi',
    ward: null,
    district: null,
    city: null,
    isDefault: true,
    provinceCode: null,
    provinceName: null,
    communeCode: null,
    communeName: null,
  },
  orderNumber: `GFT-${id}`,
  subtotal: 100000,
  shippingFee: 0,
  totalAmount: 100000,
  requiredAdvanceAmount: null,
  status: 'PROCESSING',
  orderedAt: '2026-11-20T08:00:00Z',
  items: [],
  payments: [],
})

const orderPage = (orders: Order[], nextCursor: string | null = null, hasMore = false) => ({
  orders,
  nextCursor,
  hasMore,
  totalSize: orders.length,
})

const deferred = <T,>() => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

const listMine = vi.mocked(ordersApi.listMine)

describe('useMyOrders', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches cursor pages, deduplicates orders, and resets pagination for new filters', async () => {
    const first = makeOrder('1')
    const second = makeOrder('2')
    listMine
      .mockResolvedValueOnce(orderPage([first], 'cursor-1', true))
      .mockResolvedValueOnce(orderPage([first, second, second]))
      .mockResolvedValueOnce(orderPage([second]))

    const { result } = renderHook(() => useMyOrders())
    await waitFor(() => expect(result.current.orders).toEqual([first]))
    expect(listMine).toHaveBeenCalledWith({ pageSize: 20 })

    await act(async () => result.current.loadMore())
    expect(result.current.orders).toEqual([first, second])
    expect(listMine).toHaveBeenNthCalledWith(2, { cursor: 'cursor-1', pageSize: 20 })

    act(() => result.current.applyFilters({ keyword: 'Nến' }))
    await waitFor(() => expect(listMine).toHaveBeenCalledTimes(3))
    expect(listMine).toHaveBeenLastCalledWith({ keyword: 'Nến', pageSize: 20 })
    await waitFor(() => expect(result.current.orders).toEqual([second]))
    expect(result.current.hasMore).toBe(false)
  })

  it('ignores a stale response after a newer search has started', async () => {
    const stale = deferred<ReturnType<typeof orderPage>>()
    const current = deferred<ReturnType<typeof orderPage>>()
    listMine.mockReturnValueOnce(stale.promise).mockReturnValueOnce(current.promise)
    const { result } = renderHook(() => useMyOrders())

    act(() => result.current.applyFilters({ keyword: 'mới' }))
    current.resolve(orderPage([makeOrder('new')]))
    await waitFor(() => expect(result.current.orders[0]?.id).toBe('new'))
    stale.resolve(orderPage([makeOrder('old')]))

    await waitFor(() => expect(result.current.orders).toHaveLength(1))
    expect(result.current.orders[0]?.id).toBe('new')
  })

  it('keeps already-loaded orders when loading another page fails and allows retry', async () => {
    const first = makeOrder('1')
    listMine
      .mockResolvedValueOnce(orderPage([first], 'cursor-1', true))
      .mockRejectedValueOnce(new Error('Mất kết nối'))
      .mockResolvedValueOnce(orderPage([makeOrder('2')]))
    const { result } = renderHook(() => useMyOrders())
    await waitFor(() => expect(result.current.orders).toEqual([first]))

    await act(async () => result.current.loadMore())
    expect(result.current.orders).toEqual([first])
    expect(result.current.loadMoreError).toBe('Mất kết nối')
    expect(result.current.hasMore).toBe(true)

    await act(async () => result.current.loadMore())
    expect(result.current.orders.map((order) => order.id)).toEqual(['1', '2'])
    expect(result.current.loadMoreError).toBeNull()
  })

  it('surfaces a repeated cursor instead of allowing an endless load-more loop', async () => {
    const first = makeOrder('1')
    listMine
      .mockResolvedValueOnce(orderPage([first], 'cursor-1', true))
      .mockResolvedValueOnce(orderPage([], 'cursor-1', true))
    const { result } = renderHook(() => useMyOrders())
    await waitFor(() => expect(result.current.orders).toEqual([first]))

    await act(async () => result.current.loadMore())

    expect(result.current.orders).toEqual([first])
    expect(result.current.hasMore).toBe(true)
    expect(result.current.loadMoreError).toContain('không cập nhật con trỏ')
  })

  it('prevents a rapid double-click from requesting the same cursor twice', async () => {
    const first = makeOrder('1')
    const nextPage = deferred<ReturnType<typeof orderPage>>()
    listMine.mockResolvedValueOnce(orderPage([first], 'cursor-1', true)).mockReturnValueOnce(nextPage.promise)
    const { result } = renderHook(() => useMyOrders())
    await waitFor(() => expect(result.current.orders).toEqual([first]))

    act(() => {
      void result.current.loadMore()
      void result.current.loadMore()
    })
    expect(listMine).toHaveBeenCalledTimes(2)

    nextPage.resolve(orderPage([makeOrder('2')]))
    await waitFor(() => expect(result.current.orders).toHaveLength(2))
  })
})
