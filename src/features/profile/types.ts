import type { User } from '@/features/auth/types'

export type ProfileUpdatePayload = Partial<Pick<User, 'fullName' | 'email' | 'phone'>>

export interface PasswordChangeRequest {
  currentPassword: string
  newPassword: string
}
