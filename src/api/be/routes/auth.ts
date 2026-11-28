import type { AuthSession } from '@/features/auth/types'
import type { Ctx } from '../http'
import { mapUser, type BeUser } from '../userMapper'
import type { Route } from './types'

/** Dựng phiên từ access token. Login/register của BE chỉ trả `{accessToken,email,fullName}` nên gọi thêm `/users/me` (có `roles`). */
export async function buildSession(ctx: Ctx, accessToken: string): Promise<AuthSession> {
  const headers = { Authorization: `Bearer ${accessToken}` }
  const raw = await ctx.call<BeUser>({ method: 'get', url: '/users/me', headers })
  return { accessToken, user: mapUser(raw) }
}

const issue = (url: string) => async (ctx: Ctx): Promise<AuthSession> => {
  const { accessToken } = await ctx.call<{ accessToken: string }>({ method: 'post', url, data: ctx.body, headers: { Authorization: undefined } })
  return buildSession(ctx, accessToken)
}

export const authRoutes: Route[] = [
  { method: 'post', pattern: /^\/auth\/login$/, handler: issue('/auth/login') },
  { method: 'post', pattern: /^\/auth\/register$/, handler: issue('/auth/register') },
  // `/auth/refresh` chưa có trong tài liệu BE — đang giả định trả `{accessToken}`; nếu BE chưa làm, lỗi sẽ được hiểu là "chưa đăng nhập".
  { method: 'post', pattern: /^\/auth\/refresh$/, handler: issue('/auth/refresh') },
  { method: 'post', pattern: /^\/auth\/logout$/, handler: async (ctx) => ctx.call({ method: 'post', url: '/auth/logout' }).then(() => ({})) },
]
