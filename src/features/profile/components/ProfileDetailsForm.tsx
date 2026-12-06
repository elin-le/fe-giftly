import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { notify } from '@/lib/notify'
import type { User } from '@/features/auth/types'
import { profileApi } from '../api/profileApi'
import {
  profileDetailsSchema,
  type ProfileDetailsFormValues,
  type ProfileDetailsValues,
} from '../profileSchemas'
import type { ProfileUpdatePayload } from '../types'

interface ProfileDetailsFormProps {
  user: User
  onSaved: (user: User) => void
}

export function ProfileDetailsForm({ user, onSaved }: ProfileDetailsFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileDetailsFormValues, unknown, ProfileDetailsValues>({
    resolver: zodResolver(profileDetailsSchema),
    defaultValues: { fullName: user.fullName, email: user.email, phone: user.phone ?? '' },
  })

  useEffect(() => {
    reset({ fullName: user.fullName, email: user.email, phone: user.phone ?? '' })
  }, [reset, user.email, user.fullName, user.phone])

  const submit = handleSubmit(async (values) => {
    setFormError(null)
    if (user.email && !values.email) {
      setError('email', { type: 'validate', message: 'Email không được để trống' })
      return
    }

    const payload: ProfileUpdatePayload = {}
    if (values.fullName !== user.fullName) payload.fullName = values.fullName
    if (values.email !== user.email.toLowerCase()) payload.email = values.email
    if (values.phone !== (user.phone ?? '')) payload.phone = values.phone

    if (Object.keys(payload).length === 0) {
      notify.info('Thông tin hồ sơ chưa có thay đổi')
      return
    }

    try {
      const updatedUser = await profileApi.update(payload)
      onSaved(updatedUser)
      reset({ fullName: updatedUser.fullName, email: updatedUser.email, phone: updatedUser.phone ?? '' })
      notify.success('Đã cập nhật hồ sơ')
    } catch (error) {
      const message = toApiError(error).message
      setFormError(message)
      notify.error('Không thể cập nhật hồ sơ', { description: message })
    }
  })

  return (
    <section aria-labelledby="profile-details-title" className="rounded-card border border-border bg-surface p-5 shadow-soft sm:p-7">
      <header className="mb-6">
        <h2 id="profile-details-title" className="text-xl font-bold">Thông tin cá nhân</h2>
        <p className="mt-1 text-sm text-muted-foreground">Cập nhật tên, email và số điện thoại của bạn.</p>
      </header>

      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <FormField id="profile-fullName" label="Họ và tên" error={errors.fullName?.message}>
          <Input id="profile-fullName" autoComplete="name" maxLength={255} {...register('fullName')} />
        </FormField>
        <FormField id="profile-email" label="Email" required={Boolean(user.email)} error={errors.email?.message}>
          <Input id="profile-email" type="email" inputMode="email" autoComplete="email" maxLength={255} {...register('email')} />
        </FormField>
        {!user.email && <p className="-mt-3 text-xs text-muted-foreground">Email chưa được đăng ký. Bạn có thể thêm email để nhận mã xác nhận đổi mật khẩu.</p>}
        {user.email && <p className="-mt-3 text-xs text-muted-foreground">Địa chỉ email mới được cập nhật ngay, không cần xác minh.</p>}
        <FormField id="profile-phone" label="Số điện thoại" error={errors.phone?.message}>
          <Input id="profile-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={50} {...register('phone')} />
        </FormField>

        {formError && <p role="alert" className="rounded-2xl bg-danger/10 p-3 text-sm text-danger">{formError}</p>}

        <div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {isSubmitting ? 'Đang lưu…' : 'Lưu thay đổi'}
          </Button>
        </div>
      </form>
    </section>
  )
}
