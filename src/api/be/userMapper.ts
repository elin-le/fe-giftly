import type { AdminCustomer } from '@/features/admin/management/types'
import type { Order } from '@/features/orders/types'
import type { RoleName, User, UserStatus } from '@/features/auth/types'

export interface BeUser {
  id: string
  email?: string | null
  fullName: string | null
  phone?: string | null
  status: UserStatus
  /** Ví dụ `["USER"]`, `["ADMIN", "USER"]` (BE v1.1). */
  roles?: Array<string | { name?: string; roleName?: string }>
}

/** BE đặt tên role là "ADMIN"; FE dùng tiền tố `ROLE_`. */
export function normalizeRole(role: string): RoleName {
  return role.replace(/^ROLE_/, '') === 'ADMIN' ? 'ROLE_ADMIN' : 'ROLE_USER'
}

export function mapUser(raw: BeUser): User {
  const declared = raw.roles?.map((role) => normalizeRole(typeof role === 'string' ? role : (role.name ?? role.roleName ?? '')))
  const roles: RoleName[] = declared && declared.length > 0 ? declared : ['ROLE_USER']
  return { id: raw.id, email: raw.email ?? '', fullName: raw.fullName ?? '', phone: raw.phone ?? null, status: raw.status, roles }
}

/** Khách hàng + số liệu mua hàng tính từ danh sách đơn (BE chưa có thống kê theo khách). Cùng quy ước với mock. */
export function mapCustomer(raw: BeUser, orders: Order[]): AdminCustomer {
  const mine = orders.filter((order) => order.userId === raw.id)
  const counted = mine.filter((order) => !['CANCELLED', 'RETURNED', 'FAILED'].includes(order.status))
  return {
    id: raw.id,
    fullName: raw.fullName ?? '',
    email: raw.email ?? '',
    phone: raw.phone ?? null,
    status: raw.status,
    orderCount: mine.length,
    totalSpent: counted.reduce((sum, order) => sum + order.totalAmount, 0),
    lastOrderAt: mine.map((order) => order.orderedAt).sort().at(-1) ?? null,
  }
}
