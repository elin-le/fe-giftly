import { z } from 'zod'

/** Số điện thoại di động VN: 0xxxxxxxxx hoặc +84xxxxxxxxx (cho phép khoảng trắng, dấu chấm, gạch ngang). */
const PHONE_PATTERN = /^(0|\+84)\d{9}$/

export const addressSchema = z.object({
  recipientName: z.string().trim().min(2, 'Vui lòng nhập tên người nhận').max(80, 'Tên người nhận quá dài'),
  phone: z
    .string()
    .transform((value) => value.replace(/[\s.-]/g, ''))
    .pipe(z.string().regex(PHONE_PATTERN, 'Số điện thoại không hợp lệ')),
  addressLine: z.string().trim().min(3, 'Vui lòng nhập số nhà và tên đường').max(200, 'Địa chỉ quá dài'),
  provinceCode: z.string().trim().min(1, 'Vui lòng chọn tỉnh/thành phố'),
  communeCode: z.string().trim().min(1, 'Vui lòng chọn phường/xã'),
  isDefault: z.boolean(),
})

export type AddressFormValues = z.input<typeof addressSchema>
export type AddressFormOutput = z.output<typeof addressSchema>

/** Ô trống gửi lên là `null` (cột DB cho phép NULL). */
export const toAddressInput = (values: AddressFormOutput) => ({
  recipientName: values.recipientName,
  phone: values.phone,
  addressLine: values.addressLine,
  provinceCode: values.provinceCode,
  communeCode: values.communeCode,
  isDefault: values.isDefault,
})
