import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { notify } from '@/lib/notify'
import { PasswordInput } from '@/features/auth/components/PasswordInput'
import { profileApi } from '../api/profileApi'
import {
  passwordChangeRequestSchema,
  verificationCodeSchema,
  type PasswordChangeRequestFormValues,
  type PasswordChangeRequestValues,
} from '../profileSchemas'

export function PasswordChangeForm() {
  const [isAwaitingCode, setIsAwaitingCode] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const requestForm = useForm<PasswordChangeRequestFormValues, unknown, PasswordChangeRequestValues>({
    resolver: zodResolver(passwordChangeRequestSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })
  const codeForm = useForm<{ code: string }>({
    resolver: zodResolver(verificationCodeSchema),
    defaultValues: { code: '' },
  })

  const requestCode = requestForm.handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null)
    try {
      await profileApi.requestPasswordChangeCode({ currentPassword, newPassword })
      setIsAwaitingCode(true)
      codeForm.reset({ code: '' })
      notify.success('Mã xác nhận đã được gửi đến email của bạn')
    } catch (error) {
      const message = toApiError(error).message
      setFormError(message)
      notify.error('Không thể gửi mã xác nhận', { description: message })
    }
  })

  const confirmChange = codeForm.handleSubmit(async ({ code }) => {
    setFormError(null)
    try {
      await profileApi.confirmPasswordChange(code)
      requestForm.reset({ currentPassword: '', newPassword: '', confirmPassword: '' })
      codeForm.reset({ code: '' })
      setIsAwaitingCode(false)
      notify.success('Mật khẩu đã được cập nhật')
    } catch (error) {
      const message = toApiError(error).message
      setFormError(message)
      notify.error('Không thể xác nhận đổi mật khẩu', { description: message })
    }
  })

  return (
    <section aria-labelledby="password-change-title" className="rounded-card border border-border bg-surface p-5 shadow-soft sm:p-7">
      <header className="mb-6">
        <h2 id="password-change-title" className="text-xl font-bold">Đổi mật khẩu</h2>
        <p className="mt-1 text-sm text-muted-foreground">Để bảo vệ tài khoản, bạn cần xác nhận bằng mã gửi qua email.</p>
      </header>

      <form noValidate onSubmit={requestCode} className="flex flex-col gap-5">
        <FormField id="current-password" label="Mật khẩu hiện tại" required error={requestForm.formState.errors.currentPassword?.message}>
          <PasswordInput id="current-password" autoComplete="current-password" {...requestForm.register('currentPassword')} />
        </FormField>
        <FormField id="new-password" label="Mật khẩu mới" required error={requestForm.formState.errors.newPassword?.message}>
          <PasswordInput id="new-password" autoComplete="new-password" {...requestForm.register('newPassword')} />
        </FormField>
        <FormField id="confirm-new-password" label="Nhập lại mật khẩu mới" required error={requestForm.formState.errors.confirmPassword?.message}>
          <PasswordInput id="confirm-new-password" autoComplete="new-password" {...requestForm.register('confirmPassword')} />
        </FormField>

        {formError && <p role="alert" className="rounded-2xl bg-danger/10 p-3 text-sm text-danger">{formError}</p>}

        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            disabled={requestForm.formState.isSubmitting || codeForm.formState.isSubmitting}
          >
            {requestForm.formState.isSubmitting && <Loader2 className="animate-spin" />}
            {requestForm.formState.isSubmitting ? 'Đang gửi mã…' : isAwaitingCode ? 'Gửi lại mã xác nhận' : 'Gửi mã xác nhận'}
          </Button>
        </div>
      </form>

      {isAwaitingCode && (
        <div className="mt-6 rounded-2xl border border-accent/40 bg-accent/10 p-4">
          <p className="mb-4 flex items-start gap-2 text-sm text-foreground">
            <MailCheck className="mt-0.5 size-4 shrink-0" />
            Nhập mã 6 chữ số trong email. Mã có hiệu lực trong 10 phút; yêu cầu gửi lại có thể bị giới hạn bởi thời gian chờ.
          </p>
          <form noValidate onSubmit={confirmChange} className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-full sm:max-w-xs">
              <FormField id="verification-code" label="Mã xác nhận" required error={codeForm.formState.errors.code?.message}>
                <Input
                  id="verification-code"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  maxLength={6}
                  {...codeForm.register('code')}
                />
              </FormField>
            </div>
            <Button type="submit" disabled={codeForm.formState.isSubmitting || requestForm.formState.isSubmitting}>
              {codeForm.formState.isSubmitting && <Loader2 className="animate-spin" />}
              {codeForm.formState.isSubmitting ? 'Đang xác nhận…' : 'Xác nhận đổi mật khẩu'}
            </Button>
          </form>
        </div>
      )}
    </section>
  )
}
