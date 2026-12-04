import { apiClient } from '@/api/client'
import { ensureObject } from '@/api/ensureObject'
import type { Order } from '@/features/orders/types'
import type { CustomComponentType } from '@/features/products/types'
import type {
  AdminGiftBoxRequestConfigInput,
  CreateAdminGiftBoxRequestInput,
  GiftBoxPayload,
  GiftBoxRequest,
  GiftBoxRequestPage,
  GiftBoxReviewDecision,
  GiftBoxView,
} from '../types'

const VIEW_KEYS = ['id', 'box', 'items', 'price', 'capacityEstimate'] as const

export const giftBoxApi = {
  /** Lưu cấu hình hộp (`gift_box_config`); server kiểm tra thành phần, tồn kho và tính giá. */
  create: (payload: GiftBoxPayload) =>
    apiClient.post<unknown>('/gift-box-configs', payload).then((res) => ensureObject<GiftBoxView>(res.data, VIEW_KEYS)),

  get: (id: string) =>
    apiClient.get<unknown>(`/gift-box-configs/${id}`).then((res) => ensureObject<GiftBoxView>(res.data, VIEW_KEYS)),

  /** Khách chỉnh yêu cầu của mình; bị từ chối (409) sau khi admin đã duyệt. */
  update: (id: string, payload: GiftBoxPayload) =>
    apiClient.put<unknown>(`/gift-box-configs/${id}`, payload).then((res) => ensureObject<GiftBoxView>(res.data, VIEW_KEYS)),

  removeItem: (giftBoxId: string, itemId: string) =>
    apiClient
      .delete<unknown>(`/gift-boxes/${encodeURIComponent(giftBoxId)}/items/${encodeURIComponent(itemId)}`)
      .then((res) => ensureObject<GiftBoxView>(res.data, VIEW_KEYS)),

  removeComponent: (giftBoxId: string, componentType: CustomComponentType) =>
    apiClient.delete(`/gift-boxes/${encodeURIComponent(giftBoxId)}/components/${encodeURIComponent(componentType)}`)
      .then(() => undefined),

  purchase: (id: string, addressId: string, visitorId?: string) =>
    apiClient.post<unknown>(`/gift-boxes/${id}/purchase`, { addressId, quantity: 1, ...(visitorId ? { visitorId } : {}) }).then((res) => ensureObject<Order>(res.data, ['id', 'orderNumber', 'items'])),

  /** Admin: danh sách yêu cầu hộp quà có lọc trạng thái và phân trang. */
  listRequests: (query: { page: number; size: number; status?: GiftBoxRequest['view']['reviewStatus'] }) =>
    apiClient.get<unknown>('/admin/gift-box-requests', { params: query }).then((res) =>
      ensureObject<GiftBoxRequestPage>(res.data, ['content', 'page', 'size', 'totalElements', 'totalPages', 'first', 'last']),
    ),

  getRequest: (id: string) =>
    apiClient.get<unknown>(`/admin/gift-box-requests/${id}`).then((res) => ensureObject<GiftBoxRequest>(res.data, ['id', 'customer', 'view'])),

  createRequest: (input: CreateAdminGiftBoxRequestInput) =>
    apiClient.post<unknown>('/admin/gift-box-requests', input).then((res) => ensureObject<GiftBoxRequest>(res.data, ['id', 'customer', 'view'])),

  updateRequest: (id: string, input: AdminGiftBoxRequestConfigInput) =>
    apiClient.put<unknown>(`/admin/gift-box-requests/${id}`, input).then((res) => ensureObject<GiftBoxRequest>(res.data, ['id', 'customer', 'view'])),

  decide: (id: string, decision: GiftBoxReviewDecision) =>
    apiClient.patch<unknown>(`/admin/gift-box-requests/${id}/review`, { status: decision.decision, note: decision.note })
      .then((res) => ensureObject<GiftBoxRequest>(res.data, ['id', 'customer', 'view'])),

  deleteRequest: (id: string) => apiClient.delete(`/admin/gift-box-requests/${id}`).then(() => undefined),
}
