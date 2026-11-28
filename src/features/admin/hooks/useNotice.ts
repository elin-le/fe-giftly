import { useMemo } from 'react'
import { notify } from '@/lib/notify'

/** Thông báo cho thao tác của quản trị viên (toast dùng chung). Giữ tham chiếu ổn định để dùng trong deps. */
export function useNotice() {
  return useMemo(() => ({ success: (message: string) => notify.success(message), error: (message: string) => notify.error(message) }), [])
}
