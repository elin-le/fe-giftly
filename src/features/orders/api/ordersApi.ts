import { apiClient } from '@/api/client'
import { ensureArray } from '@/api/ensureArray'
import { ensureObject } from '@/api/ensureObject'
import { ApiError } from '@/api/errors'
import type { CreateOrderPayload, CustomerOrdersPage, CustomerOrdersQuery, Order, OrderStatus } from '../types'

const toOrder = (data: unknown): Order => ensureObject<Order>(data, ['id', 'orderNumber', 'items', 'payments'])

const toCustomerOrdersPage = (data: unknown): CustomerOrdersPage => {
  const page = ensureObject<CustomerOrdersPage>(data, ['orders', 'nextCursor', 'hasMore', 'totalSize'])
  const orders = ensureArray<unknown>(page.orders).map(toOrder)
  if (
    typeof page.hasMore !== 'boolean'
    || (page.nextCursor !== null && typeof page.nextCursor !== 'string')
    || !Number.isInteger(page.totalSize)
    || page.totalSize < 0
    || (page.hasMore && !page.nextCursor)
  ) {
    throw new ApiError('Phản hồi phân trang đơn hàng từ máy chủ không hợp lệ.')
  }
  return { ...page, orders }
}

export const ordersApi = {
  /** Đơn của người dùng hiện tại. */
  listMine: (query: CustomerOrdersQuery = {}) =>
    apiClient.get<unknown>('/orders/mine', { params: query }).then((res) => toCustomerOrdersPage(res.data)),

  /** Tất cả đơn (ADMIN). */
  list: () => apiClient.get<unknown>('/orders').then((res) => ensureArray<Order>(res.data)),

  /** Tạo đơn từ giỏ hàng hiện tại của người dùng. */
  create: (payload: CreateOrderPayload) =>
    apiClient.post<unknown>('/orders', payload).then((res) => toOrder(res.data)),

  updateStatus: (id: string, status: OrderStatus) =>
    apiClient.patch<unknown>(`/orders/${id}/status`, { status }).then((res) => toOrder(res.data)),
}
