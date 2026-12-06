import { describe, expect, it } from 'vitest'
import {
  passwordChangeRequestSchema,
  profileDetailsSchema,
  verificationCodeSchema,
} from './profileSchemas'

describe('profile schemas', () => {
  it('accepts empty optional profile fields and normalizes supplied values', () => {
    expect(profileDetailsSchema.parse({ fullName: '  An  ', email: ' AN@EXAMPLE.COM ', phone: '' })).toEqual({
      fullName: 'An',
      email: 'an@example.com',
      phone: '',
    })
  })

  it('rejects invalid email and profile values that exceed backend limits', () => {
    expect(profileDetailsSchema.safeParse({ fullName: 'An', email: 'not-an-email', phone: '' }).success).toBe(false)
    expect(profileDetailsSchema.safeParse({ fullName: 'x'.repeat(256), email: '', phone: '' }).success).toBe(false)
    expect(profileDetailsSchema.safeParse({ fullName: '', email: '', phone: 'x'.repeat(51) }).success).toBe(false)
  })

  it('requires a valid distinct new password and matching confirmation', () => {
    expect(passwordChangeRequestSchema.safeParse({
      currentPassword: '',
      newPassword: 'new-password',
      confirmPassword: 'new-password',
    }).success).toBe(false)
    expect(passwordChangeRequestSchema.safeParse({
      currentPassword: 'same-password',
      newPassword: 'same-password',
      confirmPassword: 'same-password',
    }).success).toBe(false)
    expect(passwordChangeRequestSchema.safeParse({
      currentPassword: 'current-password',
      newPassword: 'short',
      confirmPassword: 'short',
    }).success).toBe(false)
    expect(passwordChangeRequestSchema.safeParse({
      currentPassword: 'current-password',
      newPassword: 'new-password',
      confirmPassword: 'different-password',
    }).success).toBe(false)
  })

  it.each(['12345', '1234567', '12a456'])('rejects invalid verification code %s', (code) => {
    expect(verificationCodeSchema.safeParse({ code }).success).toBe(false)
  })
})
