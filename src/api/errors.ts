import axios from 'axios'

/** Lỗi thống nhất mà toàn bộ UI nhận được, bất kể nguồn gốc. */
export class ApiError extends Error {
  readonly status: number | null
  /** Lỗi theo từng trường do BE trả về khi validate (`fieldErrors`). */
  readonly fieldErrors: Record<string, string>

  constructor(message: string, status: number | null = null, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const FALLBACK_MESSAGE = 'Không thể kết nối tới máy chủ. Vui lòng thử lại.'

const toFieldErrors = (value: unknown): Record<string, string> =>
  typeof value === 'object' && value !== null
    ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
    : {}

/** Chuyển mọi lỗi (Axios hoặc không) thành ApiError có thông điệp thân thiện. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (axios.isAxiosError(error)) {
    const body = error.response?.data as { message?: unknown; fieldErrors?: unknown } | undefined
    const fieldErrors = toFieldErrors(body?.fieldErrors)
    const details = Object.entries(fieldErrors).map(([field, text]) => `${field}: ${text}`)
    // Lỗi validate: nêu rõ từng trường thay vì câu chung chung "One or more fields failed validation".
    const message = details.length > 0 ? details.join('; ') : typeof body?.message === 'string' ? body.message : FALLBACK_MESSAGE
    return new ApiError(message, error.response?.status ?? null, fieldErrors)
  }

  return new ApiError(error instanceof Error ? error.message : FALLBACK_MESSAGE)
}
