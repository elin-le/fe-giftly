import { ApiError } from '../errors'

/** Báo rõ tính năng FE có nhưng BE chưa có API, thay vì để người dùng gặp lỗi 404 khó hiểu. */
export const notSupported = (feature: string): never => {
  throw new ApiError(`Backend chưa hỗ trợ ${feature}.`, 501)
}
