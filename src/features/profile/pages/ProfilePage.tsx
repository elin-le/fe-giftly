import { RefreshCw, ShieldCheck, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { User } from '@/features/auth/types'
import { useAsync } from '@/lib/useAsync'
import { useAuthStore } from '@/stores/authStore'
import { profileApi } from '../api/profileApi'
import { PasswordChangeForm } from '../components/PasswordChangeForm'
import { ProfileDetailsForm } from '../components/ProfileDetailsForm'

export function ProfilePage() {
  const profile = useAsync(() => profileApi.get(), [])
  const setUser = useAuthStore((state) => state.setUser)
  const [savedUser, setSavedUser] = useState<User>()
  const currentUser = savedUser ?? profile.data

  const handleProfileSaved = (updatedUser: User) => {
    setSavedUser(updatedUser)
    setUser(updatedUser)
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-7">
      <header className="flex items-start gap-4">
        <div className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
          <UserRound className="size-6" />
        </div>
        <div>
          <h1 className="text-3xl font-bold md:text-4xl">Hồ sơ cá nhân</h1>
          <p className="mt-2 text-muted-foreground">Quản lý thông tin và bảo mật tài khoản Giftly của bạn.</p>
        </div>
      </header>

      {profile.error ? (
        <div role="alert" className="grid place-items-center gap-3 rounded-card border border-danger/40 p-8 text-center">
          <p className="text-danger">{profile.error}</p>
          <Button variant="outline" onClick={profile.reload}>
            <RefreshCw /> Thử tải lại
          </Button>
        </div>
      ) : profile.isLoading || !currentUser ? (
        <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải hồ sơ">
          <div className="h-80 animate-pulse rounded-card bg-surface-raised" />
          <div className="h-96 animate-pulse rounded-card bg-surface-raised" />
        </div>
      ) : (
        <>
          <ProfileDetailsForm user={currentUser} onSaved={handleProfileSaved} />
          <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface-raised p-4 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
            <p>Mật khẩu chỉ được thay đổi sau khi mã xác nhận gửi tới email đã đăng ký được xác thực thành công.</p>
          </div>
          <PasswordChangeForm />
        </>
      )}
    </section>
  )
}
