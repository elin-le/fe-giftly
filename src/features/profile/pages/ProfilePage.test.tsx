import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ApiError } from '@/api/errors'
import { notify } from '@/lib/notify'
import { useAuthStore } from '@/stores/authStore'
import { profileApi } from '../api/profileApi'
import type { User } from '@/features/auth/types'
import { ProfilePage } from './ProfilePage'

vi.mock('../api/profileApi', () => ({
  profileApi: {
    get: vi.fn(),
    update: vi.fn(),
    requestPasswordChangeCode: vi.fn(),
    confirmPasswordChange: vi.fn(),
  },
}))
vi.mock('@/lib/notify', () => ({
  notify: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const userProfile: User = {
  id: 'u1',
  email: 'an@example.com',
  fullName: 'Nguyễn An',
  phone: '0901234567',
  status: 'ACTIVE',
  roles: ['ROLE_USER'],
}

const getProfile = vi.mocked(profileApi.get)
const updateProfile = vi.mocked(profileApi.update)
const requestPasswordChangeCode = vi.mocked(profileApi.requestPasswordChangeCode)
const confirmPasswordChange = vi.mocked(profileApi.confirmPasswordChange)

const renderPage = () =>
  render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>,
  )

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.getState().signOut()
    useAuthStore.getState().setSession({ accessToken: 'token', user: userProfile })
    getProfile.mockResolvedValue(userProfile)
  })

  it('loads account details and saves only changed profile fields into the active session', async () => {
    const updatedUser = { ...userProfile, fullName: 'Nguyễn Linh' }
    updateProfile.mockResolvedValue(updatedUser)
    const user = userEvent.setup()
    renderPage()

    const name = await screen.findByLabelText('Họ và tên')
    await user.clear(name)
    await user.type(name, 'Nguyễn Linh')
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    expect(updateProfile).toHaveBeenCalledWith({ fullName: 'Nguyễn Linh' })
    expect(notify.success).toHaveBeenCalledWith('Đã cập nhật hồ sơ')
    expect(useAuthStore.getState()).toMatchObject({ accessToken: 'token', user: updatedUser })
  })

  it('validates malformed email before sending profile changes', async () => {
    const user = userEvent.setup()
    renderPage()
    const email = await screen.findByLabelText('Email')
    await user.clear(email)
    await user.type(email, 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    expect(await screen.findByText('Email không hợp lệ')).toBeInTheDocument()
    expect(updateProfile).not.toHaveBeenCalled()
  })

  it('does not send an empty email when the account already has one', async () => {
    const user = userEvent.setup()
    renderPage()
    const email = await screen.findByLabelText('Email')
    await user.clear(email)
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    expect(await screen.findByText('Email không được để trống')).toBeInTheDocument()
    expect(updateProfile).not.toHaveBeenCalled()
  })

  it('shows duplicate email conflicts from the API', async () => {
    updateProfile.mockRejectedValue(new ApiError('Email đã được sử dụng', 409))
    const user = userEvent.setup()
    renderPage()
    const email = await screen.findByLabelText('Email')
    await user.clear(email)
    await user.type(email, 'other@example.com')
    await user.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email đã được sử dụng')
  })

  it('requests a verification code, validates six digits, then confirms the password change', async () => {
    requestPasswordChangeCode.mockResolvedValue(undefined)
    confirmPasswordChange.mockResolvedValue(undefined)
    const user = userEvent.setup()
    renderPage()

    await screen.findByLabelText('Họ và tên')
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'current-password')
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'new-password-123')
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'new-password-123')
    await user.click(screen.getByRole('button', { name: 'Gửi mã xác nhận' }))

    expect(requestPasswordChangeCode).toHaveBeenCalledWith({
      currentPassword: 'current-password',
      newPassword: 'new-password-123',
    })
    expect(await screen.findByText(/Mã có hiệu lực trong 10 phút/)).toBeInTheDocument()

    const code = screen.getByLabelText('Mã xác nhận')
    await user.type(code, '12345')
    await user.click(screen.getByRole('button', { name: 'Xác nhận đổi mật khẩu' }))
    expect(await screen.findByText('Mã xác nhận phải gồm đúng 6 chữ số')).toBeInTheDocument()
    expect(confirmPasswordChange).not.toHaveBeenCalled()

    await user.clear(code)
    await user.type(code, '042731')
    await user.click(screen.getByRole('button', { name: 'Xác nhận đổi mật khẩu' }))
    expect(confirmPasswordChange).toHaveBeenCalledWith('042731')
    expect(notify.success).toHaveBeenCalledWith('Mật khẩu đã được cập nhật')
    expect(screen.queryByLabelText('Mã xác nhận')).not.toBeInTheDocument()
  })

  it('displays backend errors when requesting a verification code', async () => {
    requestPasswordChangeCode.mockRejectedValue(new ApiError('Mật khẩu hiện tại không đúng', 400))
    const user = userEvent.setup()
    renderPage()
    await screen.findByLabelText('Họ và tên')
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'wrong-password')
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'new-password-123')
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'new-password-123')
    await user.click(screen.getByRole('button', { name: 'Gửi mã xác nhận' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu hiện tại không đúng')
    expect(notify.error).toHaveBeenCalledWith('Không thể gửi mã xác nhận', {
      description: 'Mật khẩu hiện tại không đúng',
    })
  })
})
