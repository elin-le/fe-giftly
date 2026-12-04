import { useCallback, useEffect, useRef, useState } from 'react'
import { toApiError } from '@/api/errors'
import { ordersApi } from '../api/ordersApi'
import type { CustomerOrderFilters, Order } from '../types'

const PAGE_SIZE = 20

function hasActiveFilters(filters: CustomerOrderFilters): boolean {
  return Object.values(filters).some((value) => (
    typeof value === 'string' ? value.trim() !== '' : value !== undefined
  ))
}

export function useMyOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [isFiltered, setIsFiltered] = useState(false)
  const filtersRef = useRef<CustomerOrderFilters>({})
  const requestSequence = useRef(0)
  const loadingFirstPageRef = useRef(true)
  const loadingMoreRef = useRef(false)

  const requestFirstPage = useCallback((filters: CustomerOrderFilters, requestId: number) =>
    ordersApi.listMine({ ...filters, pageSize: PAGE_SIZE })
      .then((page) => {
        if (requestId !== requestSequence.current) return
        setOrders(page.orders)
        setNextCursor(page.nextCursor)
        setHasMore(page.hasMore)
      })
      .catch((requestError: unknown) => {
        if (requestId === requestSequence.current) setError(toApiError(requestError).message)
      })
      .finally(() => {
        if (requestId === requestSequence.current) {
          loadingFirstPageRef.current = false
          setIsLoading(false)
        }
      }), [])

  const loadFirstPage = useCallback((filters: CustomerOrderFilters) => {
    const requestId = ++requestSequence.current
    filtersRef.current = filters
    loadingFirstPageRef.current = true
    loadingMoreRef.current = false
    setOrders([])
    setNextCursor(null)
    setHasMore(false)
    setIsFiltered(hasActiveFilters(filters))
    setIsLoading(true)
    setIsLoadingMore(false)
    setError(null)
    setLoadMoreError(null)
    void requestFirstPage(filters, requestId)
  }, [requestFirstPage])

  useEffect(() => {
    const requestId = ++requestSequence.current
    void requestFirstPage({}, requestId)
  }, [requestFirstPage])

  const applyFilters = useCallback((filters: CustomerOrderFilters) => {
    void loadFirstPage(filters)
  }, [loadFirstPage])

  const retry = useCallback(() => {
    void loadFirstPage(filtersRef.current)
  }, [loadFirstPage])

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || isLoading || loadingFirstPageRef.current || loadingMoreRef.current) return
    loadingMoreRef.current = true
    const requestId = requestSequence.current
    setIsLoadingMore(true)
    setLoadMoreError(null)

    try {
      const page = await ordersApi.listMine({
        ...filtersRef.current,
        cursor: nextCursor,
        pageSize: PAGE_SIZE,
      })
      if (requestId !== requestSequence.current) return
      if (page.hasMore && page.nextCursor === nextCursor) {
        throw new Error('Không thể tải tiếp đơn hàng vì máy chủ không cập nhật con trỏ.')
      }
      setOrders((current) => {
        const knownIds = new Set(current.map((order) => order.id))
        const newOrders = page.orders.filter((order) => {
          if (knownIds.has(order.id)) return false
          knownIds.add(order.id)
          return true
        })
        return [...current, ...newOrders]
      })
      setNextCursor(page.nextCursor)
      setHasMore(page.hasMore)
    } catch (requestError: unknown) {
      if (requestId === requestSequence.current) setLoadMoreError(toApiError(requestError).message)
    } finally {
      if (requestId === requestSequence.current) {
        loadingMoreRef.current = false
        setIsLoadingMore(false)
      }
    }
  }, [hasMore, isLoading, nextCursor])

  return {
    orders,
    isLoading,
    isLoadingMore,
    error,
    loadMoreError,
    nextCursor,
    hasMore,
    isFiltered,
    applyFilters,
    retry,
    loadMore,
  }
}
