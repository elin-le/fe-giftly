import axios, { type AxiosRequestConfig } from 'axios'

/** Client thô gọi thẳng Spring Boot; chỉ gateway được dùng (feature code vẫn chỉ biết `apiClient`). */
export const beHttp = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 15_000,
  withCredentials: true,
})

/** Ngữ cảnh một request FE đang được dịch sang BE. */
export interface Ctx {
  params: Record<string, unknown>
  body: unknown
  /** Gọi BE và trả về `data` đã bóc khỏi envelope `{success,message,data,timestamp}`. */
  call: <T = unknown>(config: AxiosRequestConfig) => Promise<T>
}

/** Bóc envelope của BE; phản hồi không có envelope (vd. lỗi cấu hình proxy) được trả nguyên. */
export function unwrap<T = unknown>(body: unknown): T {
  if (typeof body === 'object' && body !== null && 'success' in body && 'data' in body) {
    return (body as { data: T }).data
  }
  return body as T
}

const MAX_PAGES = 50
const PAGE_SIZE = 100

/** Duyệt hết API phân trang con trỏ (`cursor`/`hasMore`); `key` là tên mảng trong `data` (products, orders). */
export async function fetchAllCursor<T>(ctx: Ctx, url: string, key: string, params: object = {}): Promise<T[]> {
  const all: T[] = []
  let cursor: string | undefined
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const data = await ctx.call<Record<string, unknown>>({ method: 'get', url, params: { ...params, cursor, pageSize: PAGE_SIZE } })
    all.push(...((data[key] as T[] | undefined) ?? []))
    if (!data.hasMore || typeof data.nextCursor !== 'string') break
    cursor = data.nextCursor
  }
  return all
}

/** Duyệt hết API phân trang offset (`page`/`size`, kiểu Spring `Page`). */
export async function fetchAllPages<T>(ctx: Ctx, url: string, params: object = {}): Promise<T[]> {
  const all: T[] = []
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const data = await ctx.call<{ content?: T[]; last?: boolean; totalPages?: number } | T[]>({ method: 'get', url, params: { ...params, page, size: PAGE_SIZE } })
    if (Array.isArray(data)) return data
    all.push(...(data.content ?? []))
    // BE trả `totalPages` (không có `last`): dừng khi đã tới trang cuối.
    const isLast = data.totalPages !== undefined ? page + 1 >= data.totalPages : data.last !== false
    if (isLast) break
  }
  return all
}
