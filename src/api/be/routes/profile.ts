import type { User } from '@/features/auth/types'
import type { PasswordChangeRequest, ProfileUpdatePayload } from '@/features/profile/types'
import { mapUser, type BeUser } from '../userMapper'
import type { Ctx } from '../http'
import type { Route } from './types'

const getProfile = async (ctx: Ctx): Promise<User> =>
  mapUser(await ctx.call<BeUser>({ method: 'get', url: '/users/me' }))

const updateProfile = async (ctx: Ctx): Promise<User> =>
  mapUser(await ctx.call<BeUser>({ method: 'put', url: '/users/me', data: ctx.body as ProfileUpdatePayload }))

const requestPasswordChangeCode = (ctx: Ctx) =>
  ctx.call<null>({
    method: 'post',
    url: '/users/me/password-change/verification-code',
    data: ctx.body as PasswordChangeRequest,
  })

const confirmPasswordChange = (ctx: Ctx) =>
  ctx.call<null>({
    method: 'post',
    url: '/users/me/password-change/confirm',
    data: ctx.body,
  })

export const profileRoutes: Route[] = [
  { method: 'get', pattern: /^\/users\/me$/, handler: getProfile },
  { method: 'put', pattern: /^\/users\/me$/, handler: updateProfile },
  {
    method: 'post',
    pattern: /^\/users\/me\/password-change\/verification-code$/,
    handler: requestPasswordChangeCode,
  },
  {
    method: 'post',
    pattern: /^\/users\/me\/password-change\/confirm$/,
    handler: confirmPasswordChange,
  },
]
