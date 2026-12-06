import { create } from 'zustand'
import type { AuthSession, User } from '@/features/auth/types'

interface AuthState {
  /** Access token sống ngắn — chỉ nằm trong bộ nhớ, KHÔNG lưu storage (XSS không lấy được bản lưu lâu dài). */
  accessToken: string | null
  user: User | null
  /** Đang khôi phục phiên bằng refresh token (cookie HttpOnly) lúc mở app; route bảo vệ phải chờ. */
  isRestoring: boolean
  setSession: (session: AuthSession) => void
  setUser: (user: User) => void
  setRestoring: (isRestoring: boolean) => void
  signOut: () => void
}

/**
 * Phiên đăng nhập dùng chung toàn app (Axios đọc accessToken từ đây).
 * Không persist: refresh token do backend giữ trong cookie HttpOnly, tải lại trang thì `restoreSession` lấy lại access token.
 */
export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  user: null,
  isRestoring: false,
  setSession: ({ accessToken, user }) => set({ accessToken, user }),
  setUser: (user) => set({ user }),
  setRestoring: (isRestoring) => set({ isRestoring }),
  signOut: () => set({ accessToken: null, user: null }),
}))

type AuthSnapshot = Pick<AuthState, 'accessToken' | 'user'>

export const selectIsAuthenticated = ({ accessToken, user }: AuthSnapshot): boolean => accessToken !== null && user !== null

export const selectIsAdmin = ({ user }: AuthSnapshot): boolean => user?.roles.includes('ROLE_ADMIN') ?? false
