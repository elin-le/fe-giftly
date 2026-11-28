import { toast } from 'sonner'

export interface NotifyOptions {
  /** Dòng phụ hiển thị dưới tiêu đề (vd. danh sách trường còn thiếu). */
  description?: string
  durationMs?: number
}

const DEFAULT_MS = 4000
const ERROR_MS = 7000

const opts = (o: NotifyOptions | undefined, fallbackMs: number) => ({ description: o?.description, duration: o?.durationMs ?? fallbackMs })

/** Thông báo dùng chung toàn app (sonner). Lỗi tồn tại lâu hơn để kịp đọc. */
export const notify = {
  success: (message: string, o?: NotifyOptions) => toast.success(message, opts(o, DEFAULT_MS)),
  info: (message: string, o?: NotifyOptions) => toast.info(message, opts(o, DEFAULT_MS)),
  warning: (message: string, o?: NotifyOptions) => toast.warning(message, opts(o, ERROR_MS)),
  error: (message: string, o?: NotifyOptions) => toast.error(message, opts(o, ERROR_MS)),
  /** Theo dõi một thao tác bất đồng bộ: hiện "đang xử lý…", rồi thành công/lỗi. */
  promise: <T,>(promise: Promise<T>, messages: { loading: string; success: string; error: (err: unknown) => string }) =>
    toast.promise(promise, messages),
}
