export const ROLE_NAMES = ['ROLE_USER', 'ROLE_ADMIN'] as const
export type RoleName = (typeof ROLE_NAMES)[number]

export const USER_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED'] as const
export type UserStatus = (typeof USER_STATUSES)[number]

export interface User {
  id: string
  email: string
  fullName: string
  phone: string | null
  status: UserStatus
  roles: RoleName[]
}

/** Phiên đăng nhập: access token (JWT ngắn hạn) + người dùng. Refresh token nằm ở cookie HttpOnly, FE không thấy. */
export interface AuthSession {
  accessToken: string
  user: User
}

export interface SignInPayload {
  phone: string
  password: string
}

export interface RegisterPayload {
  fullName: string
  phone: string
  password: string
  email?: string
}
