import { registerSchema, signInSchema } from './authSchemas'

const validRegister = {
  fullName: 'Nguyễn An',
  phone: '0901 234 567',
  password: 'matkhau123',
  confirmPassword: 'matkhau123',
}

describe('signInSchema', () => {
  it('chuẩn hóa số điện thoại', () => {
    const result = signInSchema.parse({ phone: ' 0901 234 567 ', password: 'x' })
    expect(result.phone).toBe('0901234567')
  })

  it('từ chối số điện thoại sai định dạng hoặc mật khẩu rỗng', () => {
    expect(signInSchema.safeParse({ phone: 'abc', password: 'x' }).success).toBe(false)
    expect(signInSchema.safeParse({ phone: '0901234567', password: '' }).success).toBe(false)
  })
})

describe('registerSchema', () => {
  it('chấp nhận đăng ký bằng số điện thoại mà không cần email', () => {
    const result = registerSchema.parse(validRegister)
    expect(result).toMatchObject({ phone: '0901234567' })
  })

  it('chấp nhận email tùy chọn nhưng vẫn kiểm tra định dạng khi có nhập', () => {
    expect(registerSchema.safeParse({ ...validRegister, email: '' }).success).toBe(true)
    expect(registerSchema.safeParse({ ...validRegister, email: 'not-an-email' }).success).toBe(false)
  })

  it('yêu cầu số điện thoại hợp lệ', () => {
    expect(registerSchema.safeParse({ ...validRegister, phone: '' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...validRegister, phone: '123' }).success).toBe(false)
  })

  it.each([
    ['quá ngắn', 'a1'],
    ['thiếu chữ số', 'chuaconso'],
    ['thiếu chữ cái', '12345678'],
    ['quá dài', 'a1'.repeat(40)],
  ])('từ chối mật khẩu %s', (_label, password) => {
    expect(registerSchema.safeParse({ ...validRegister, password, confirmPassword: password }).success).toBe(false)
  })

  it('báo lỗi ở ô nhập lại khi hai mật khẩu không khớp', () => {
    const result = registerSchema.safeParse({ ...validRegister, confirmPassword: 'khac12345' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(['confirmPassword'])
  })

  it('từ chối họ tên toàn khoảng trắng và số điện thoại sai', () => {
    expect(registerSchema.safeParse({ ...validRegister, fullName: '   ' }).success).toBe(false)
  })
})
