import MockAdapter from 'axios-mock-adapter'
import { useAuthStore } from '@/stores/authStore'
import { apiClient, restoreSession } from './client'
import { ApiError } from './errors'

const user = { id: 'u1', email: 'a@b.co', fullName: 'An', phone: null, status: 'ACTIVE', roles: ['ROLE_USER'] } as const

describe('apiClient', () => {
  const mock = new MockAdapter(apiClient)
  beforeEach(() => useAuthStore.getState().signOut())
  afterEach(() => {
    mock.reset()
    mock.resetHistory()
  })

  it('đính kèm Bearer token của phiên đăng nhập', async () => {
    useAuthStore.getState().setSession({ accessToken: 'abc', user: { ...user, roles: ['ROLE_USER'] } })
    mock.onGet('/ping').reply((config) => [200, { auth: config.headers?.Authorization }])
    const { data } = await apiClient.get('/ping')
    expect(data.auth).toBe('Bearer abc')
  })

  it('không đính kèm Authorization khi chưa đăng nhập', async () => {
    mock.onGet('/ping').reply((config) => [200, { auth: config.headers?.Authorization ?? null }])
    const { data } = await apiClient.get('/ping')
    expect(data.auth).toBeNull()
  })

  it('chuẩn hóa lỗi thành ApiError', async () => {
    mock.onGet('/boom').reply(500, { message: 'Lỗi máy chủ' })
    await expect(apiClient.get('/boom')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Lỗi máy chủ',
      status: 500,
    })
    await expect(apiClient.get('/boom')).rejects.toBeInstanceOf(ApiError)
  })

  it('401 khi đang đăng nhập (token hết hạn) thì tự đăng xuất', async () => {
    useAuthStore.getState().setSession({ accessToken: 'old', user: { ...user, roles: ['ROLE_USER'] } })
    mock.onGet('/cart').reply(401, { message: 'Phiên đăng nhập đã hết hạn' })
    await expect(apiClient.get('/cart')).rejects.toMatchObject({ status: 401 })
    expect(useAuthStore.getState().accessToken).toBeNull()
  })

  it('403 không làm mất phiên đăng nhập', async () => {
    useAuthStore.getState().setSession({ accessToken: 'ok', user: { ...user, roles: ['ROLE_USER'] } })
    mock.onGet('/orders').reply(403, { message: 'Không đủ quyền' })
    await expect(apiClient.get('/orders')).rejects.toMatchObject({ status: 403 })
    expect(useAuthStore.getState().accessToken).toBe('ok')
  })

  describe('làm mới access token', () => {
    const session = (accessToken: string) => ({ accessToken, user })
    const signInWith = (accessToken: string) => useAuthStore.getState().setSession({ accessToken, user: { ...user, roles: ['ROLE_USER'] } })
    const needsFreshToken = (config: { headers?: Record<string, unknown> }): [number, unknown] =>
      config.headers?.Authorization === 'Bearer fresh' ? [200, { ok: true }] : [401, { message: 'Hết hạn' }]

    it('401 → refresh một lần → gửi lại request với token mới, người gọi không thấy lỗi', async () => {
      signInWith('old')
      mock.onPost('/auth/refresh').reply(200, session('fresh'))
      mock.onGet('/cart').reply(needsFreshToken)
      await expect(apiClient.get('/cart')).resolves.toMatchObject({ data: { ok: true } })
      expect(useAuthStore.getState().accessToken).toBe('fresh')
    })

    it('nhiều request cùng hết hạn chỉ gọi refresh một lần (single-flight)', async () => {
      signInWith('old')
      mock.onPost('/auth/refresh').reply(200, session('fresh'))
      mock.onGet(/\/(cart|orders|addresses)/).reply(needsFreshToken)
      await Promise.all([apiClient.get('/cart'), apiClient.get('/orders'), apiClient.get('/addresses')])
      expect(mock.history.post.filter((r) => r.url === '/auth/refresh')).toHaveLength(1)
    })

    it('refresh xong mà vẫn 401 thì đăng xuất, không lặp vô hạn', async () => {
      signInWith('old')
      mock.onPost('/auth/refresh').reply(200, session('still-bad'))
      mock.onGet('/cart').reply(401, { message: 'Hết hạn' })
      await expect(apiClient.get('/cart')).rejects.toMatchObject({ status: 401 })
      expect(useAuthStore.getState().accessToken).toBeNull()
      expect(mock.history.post.filter((r) => r.url === '/auth/refresh')).toHaveLength(1)
    })

    it('refresh bị từ chối (cookie hết hạn/bị thu hồi) thì đăng xuất', async () => {
      signInWith('old')
      mock.onPost('/auth/refresh').reply(401, { message: 'Phiên đã hết hạn' })
      mock.onGet('/cart').reply(401, { message: 'Hết hạn' })
      await expect(apiClient.get('/cart')).rejects.toMatchObject({ status: 401 })
      expect(useAuthStore.getState().accessToken).toBeNull()
    })

    it('401 của endpoint /auth/* (vd. sai mật khẩu) không kích hoạt refresh dù đang có token', async () => {
      signInWith('old')
      mock.onPost('/auth/login').reply(401, { message: 'Sai mật khẩu' })
      await expect(apiClient.post('/auth/login', {})).rejects.toMatchObject({ status: 401 })
      expect(mock.history.post.filter((r) => r.url === '/auth/refresh')).toHaveLength(0)
      expect(useAuthStore.getState().accessToken).toBe('old')
    })

    it('gửi kèm cookie (withCredentials) để backend nhận refresh token', () => {
      expect(apiClient.defaults.withCredentials).toBe(true)
    })
  })

  describe('restoreSession', () => {
    afterEach(() => useAuthStore.getState().setRestoring(false))

    it('có cookie hợp lệ: khôi phục người dùng và tắt cờ chờ', async () => {
      mock.onPost('/auth/refresh').reply(200, { accessToken: 'fresh', user })
      await restoreSession()
      expect(useAuthStore.getState()).toMatchObject({ accessToken: 'fresh', isRestoring: false })
    })

    it('không có phiên: giữ trạng thái khách, không ném lỗi, vẫn tắt cờ chờ', async () => {
      mock.onPost('/auth/refresh').reply(401, { message: 'Chưa đăng nhập' })
      await expect(restoreSession()).resolves.toBeUndefined()
      expect(useAuthStore.getState()).toMatchObject({ accessToken: null, isRestoring: false })
    })
  })
})
