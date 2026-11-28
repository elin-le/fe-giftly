import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { AuthSession } from '@/features/auth/types'
import { useAuthStore } from '@/stores/authStore'
import { ensureObject } from './ensureObject'
import { toApiError } from './errors'

/** Axios instance dùng chung cho toàn bộ giao tiếp FE ↔ BE. `withCredentials` để trình duyệt gửi/nhận cookie refresh token. */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

type RetriableConfig = InternalAxiosRequestConfig & { hasRetried?: boolean }

/** Các endpoint xác thực tự xử lý 401 của mình, không được kích hoạt refresh (tránh vòng lặp). */
const isAuthEndpoint = (url: string | undefined): boolean => /^\/?auth\//.test(url ?? '')

let inflightRefresh: Promise<AuthSession> | null = null

/** Đổi refresh token (cookie) lấy access token mới. Nhiều request cùng hết hạn chỉ gọi một lần (single-flight). */
export function refreshSession(): Promise<AuthSession> {
  inflightRefresh ??= apiClient
    .post<unknown>('/auth/refresh')
    .then((res) => ensureObject<AuthSession>(res.data, ['accessToken', 'user']))
    .then((session) => {
      useAuthStore.getState().setSession(session)
      return session
    })
    .finally(() => {
      inflightRefresh = null
    })
  return inflightRefresh
}

/** Gọi lúc mở app: có cookie refresh hợp lệ thì khôi phục phiên, không thì coi như khách. Không bao giờ ném lỗi. */
export async function restoreSession(): Promise<void> {
  const { setRestoring } = useAuthStore.getState()
  setRestoring(true)
  try {
    await refreshSession()
  } catch {
    // Chưa đăng nhập hoặc cookie hết hạn: giữ trạng thái khách.
  } finally {
    setRestoring(false)
  }
}

/** Đăng xuất: xoá phiên ở FE ngay, rồi nhờ backend thu hồi refresh token và xoá cookie (lỗi mạng cũng không giữ người dùng lại). */
export async function endSession(): Promise<void> {
  useAuthStore.getState().signOut()
  await apiClient.post('/auth/logout').catch(() => undefined)
}

apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState()
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`)
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const apiError = toApiError(error)
    const config = (error as AxiosError).config as RetriableConfig | undefined
    const { accessToken, signOut } = useAuthStore.getState()
    // Chỉ xử lý khi đang đăng nhập (đăng nhập sai mật khẩu cũng trả 401) và không phải chính endpoint /auth/*.
    if (apiError.status !== 401 || !config || !accessToken || isAuthEndpoint(config.url)) return Promise.reject(apiError)
    if (config.hasRetried) {
      signOut()
      return Promise.reject(apiError)
    }
    try {
      await refreshSession()
    } catch {
      signOut()
      return Promise.reject(apiError)
    }
    config.hasRetried = true
    return apiClient(config)
  },
)
