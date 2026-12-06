import { apiClient } from '@/api/client'
import type { User } from '@/features/auth/types'
import type { PasswordChangeRequest, ProfileUpdatePayload } from '../types'

export const profileApi = {
  get: () => apiClient.get<User>('/users/me').then((response) => response.data),
  update: (payload: ProfileUpdatePayload) =>
    apiClient.put<User>('/users/me', payload).then((response) => response.data),
  requestPasswordChangeCode: (payload: PasswordChangeRequest) =>
    apiClient.post<void>('/users/me/password-change/verification-code', payload).then(() => undefined),
  confirmPasswordChange: (code: string) =>
    apiClient.post<void>('/users/me/password-change/confirm', { code }).then(() => undefined),
}
