import { z } from 'zod'

const PASSWORD_MAX_LENGTH = 72

export const profileDetailsSchema = z.object({
  fullName: z.string().trim().max(255, 'Họ tên tối đa 255 ký tự'),
  email: z
    .string()
    .trim()
    .max(255, 'Email tối đa 255 ký tự')
    .pipe(z.union([z.literal(''), z.email('Email không hợp lệ')]))
    .transform((email) => email.toLowerCase()),
  phone: z.string().trim().max(50, 'Số điện thoại tối đa 50 ký tự'),
})

export const passwordChangeRequestSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới cần ít nhất 8 ký tự')
      .max(PASSWORD_MAX_LENGTH, `Mật khẩu mới tối đa ${PASSWORD_MAX_LENGTH} ký tự`),
    confirmPassword: z.string(),
  })
  .refine(({ currentPassword, newPassword }) => currentPassword !== newPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  })
  .refine(({ newPassword, confirmPassword }) => newPassword === confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu nhập lại không khớp',
  })

export const verificationCodeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Mã xác nhận phải gồm đúng 6 chữ số'),
})

export type ProfileDetailsFormValues = z.input<typeof profileDetailsSchema>
export type ProfileDetailsValues = z.output<typeof profileDetailsSchema>
export type PasswordChangeRequestFormValues = z.input<typeof passwordChangeRequestSchema>
export type PasswordChangeRequestValues = z.output<typeof passwordChangeRequestSchema>
