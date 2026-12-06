import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import axios from 'axios'
import { beHttp, unwrap, type Ctx } from './http'
import { adminRoutes } from './routes/admin'
import { authRoutes } from './routes/auth'
import { catalogRoutes } from './routes/catalog'
import { commerceRoutes } from './routes/commerce'
import { profileRoutes } from './routes/profile'
import type { Route } from './routes/types'

const ROUTES: Route[] = [...authRoutes, ...profileRoutes, ...catalogRoutes, ...commerceRoutes, ...adminRoutes]

const parseBody = (data: unknown): unknown => {
  if (typeof data !== 'string') return data
  try {
    return JSON.parse(data)
  } catch {
    return data
  }
}

/** Tìm route FE khớp request; trả về null nếu FE gọi endpoint chưa được ánh xạ. */
export function findRoute(method: string, path: string): { route: Route; match: RegExpMatchArray } | null {
  for (const route of ROUTES) {
    if (route.method !== method) continue
    const match = path.match(route.pattern)
    if (match) return { route, match }
  }
  return null
}

/**
 * Axios adapter thay cho mock: nhận request theo hợp đồng FE (docs/api/api-specification.md), gọi Spring Boot thật
 * theo API_DOCUMENTATION của BE rồi trả dữ liệu về đúng hình dạng FE. Lỗi từ BE được gắn lại `config` gốc
 * để interceptor refresh/retry của `apiClient` hoạt động như bình thường.
 */
export const gatewayAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  const method = (config.method ?? 'get').toLowerCase()
  const path = config.url ?? ''
  const found = findRoute(method, path)
  const authorization = config.headers.get('Authorization')
  const ctx: Ctx = {
    params: (config.params as Record<string, unknown> | undefined) ?? {},
    body: parseBody(config.data),
    call: async (request) => {
      try {
        const res = await beHttp.request({ ...request, headers: { ...(authorization ? { Authorization: String(authorization) } : {}), ...request.headers } })
        return unwrap(res.data)
      } catch (error) {
        if (axios.isAxiosError(error)) error.config = config
        throw error
      }
    },
  }
  const data = found ? await found.route.handler(ctx, found.match) : await ctx.call({ method: method as 'get', url: path, params: ctx.params, data: ctx.body })
  return { data, status: 200, statusText: 'OK', headers: {}, config, request: {} }
}

/** Chuyển `apiClient` sang gọi BE thật qua gateway. */
export function installBeGateway(client: { defaults: { adapter?: unknown } }): void {
  client.defaults.adapter = gatewayAdapter
}
