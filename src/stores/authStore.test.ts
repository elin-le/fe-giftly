import type { User } from '@/features/auth/types'
import { selectIsAdmin, selectIsAuthenticated, useAuthStore } from './authStore'

const customer: User = {
  id: 'u1',
  email: 'an@example.com',
  fullName: 'An',
  phone: null,
  status: 'ACTIVE',
  roles: ['ROLE_USER'],
}
const admin: User = { ...customer, id: 'u2', roles: ['ROLE_USER', 'ROLE_ADMIN'] }

describe('authStore', () => {
  beforeEach(() => useAuthStore.getState().signOut())

  it('bắt đầu ở trạng thái chưa đăng nhập', () => {
    const state = useAuthStore.getState()
    expect(selectIsAuthenticated(state)).toBe(false)
    expect(selectIsAdmin(state)).toBe(false)
  })

  it('lưu phiên và nhận diện khách hàng thường', () => {
    useAuthStore.getState().setSession({ accessToken: 't', user: customer })
    const state = useAuthStore.getState()
    expect(selectIsAuthenticated(state)).toBe(true)
    expect(selectIsAdmin(state)).toBe(false)
  })

  it('cập nhật thông tin người dùng mà không làm mất access token', () => {
    useAuthStore.getState().setSession({ accessToken: 't', user: customer })
    useAuthStore.getState().setUser({ ...customer, fullName: 'Nguyễn An' })
    expect(useAuthStore.getState()).toMatchObject({ accessToken: 't', user: { fullName: 'Nguyễn An' } })
  })

  it('nhận diện quản trị viên', () => {
    useAuthStore.getState().setSession({ accessToken: 't', user: admin })
    expect(selectIsAdmin(useAuthStore.getState())).toBe(true)
  })

  it('đăng xuất xoá token và người dùng', () => {
    useAuthStore.getState().setSession({ accessToken: 't', user: customer })
    useAuthStore.getState().signOut()
    expect(useAuthStore.getState()).toMatchObject({ accessToken: null, user: null })
  })

  it('chỉ có token mà thiếu người dùng thì chưa tính là đã đăng nhập', () => {
    expect(selectIsAuthenticated({ accessToken: 't', user: null })).toBe(false)
  })

  it('không lưu access token vào storage (chỉ nằm trong bộ nhớ)', () => {
    useAuthStore.getState().setSession({ accessToken: 'secret-token', user: customer })
    const dump = JSON.stringify({ ...localStorage, ...sessionStorage })
    expect(dump).not.toContain('secret-token')
    expect(localStorage.getItem('giftly-auth')).toBeNull()
  })

  it('cờ đang khôi phục phiên bật/tắt được và không bị đăng xuất xoá', () => {
    useAuthStore.getState().setRestoring(true)
    expect(useAuthStore.getState().isRestoring).toBe(true)
    useAuthStore.getState().signOut()
    expect(useAuthStore.getState().isRestoring).toBe(true)
    useAuthStore.getState().setRestoring(false)
  })
})
