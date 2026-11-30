import type { AdminCustomer } from '@/features/admin/management/types'
import { buildDashboard, type BeDashboardStats } from '../adminStats'
import { fetchAllPages, type Ctx } from '../http'
import { mapOrder, type BeOrder } from '../orderMapper'
import { mapAdminReview, mapReview, type BeReview } from '../reviewMapper'
import { mapCustomer, type BeUser } from '../userMapper'
import { notSupported } from '../unsupported'
import type { Route } from './types'

const adminOrders = async (ctx: Ctx) => (await fetchAllPages<BeOrder>(ctx, '/admin/orders')).map((order) => mapOrder(order))

async function analytics(ctx: Ctx) {
  const params: Record<string, string> = {}
  if (typeof ctx.params.from === 'string') params.from = ctx.params.from
  if (typeof ctx.params.to === 'string') params.to = ctx.params.to
  const [overview, dailyRevenue] = await Promise.all([
    ctx.call({ method: 'get', url: '/admin/analytics/overview', params }),
    ctx.call({ method: 'get', url: '/admin/analytics/revenue/daily', params }),
  ])
  const optional = async <T>(call: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await call
    } catch {
      return fallback
    }
  }
  const [comparison, byCategory, byPaymentMethod, products, customerSummary, rfmCustomers] = await Promise.all([
    optional(ctx.call({ method: 'get', url: '/admin/analytics/revenue/comparison', params: { period: 'MONTH' } }), null),
    optional(ctx.call({ method: 'get', url: '/admin/analytics/revenue/by-category', params }), []),
    optional(ctx.call({ method: 'get', url: '/admin/analytics/revenue/by-payment-method', params }), []),
    optional(ctx.call({ method: 'get', url: '/admin/analytics/products/performance', params: { ...params, sortBy: 'REVENUE', limit: 20 } }), { from: params.from ?? '', to: params.to ?? '', revenueMedian: 0, unitsSoldMedian: 0, inventoryValue: 0, inventoryCostCoveragePercent: 0, products: [] }),
    optional(ctx.call({ method: 'get', url: '/admin/analytics/customers/summary', params }), null),
    optional(ctx.call({ method: 'get', url: '/admin/analytics/customers/rfm', params: { asOf: ctx.params.to ?? undefined, limit: 100 } }), []),
  ])
  return { overview, dailyRevenue, comparison, byCategory, byPaymentMethod, products, customerSummary, rfmCustomers }
}

async function customers(ctx: Ctx): Promise<AdminCustomer[]> {
  const [users, orders] = await Promise.all([fetchAllPages<BeUser>(ctx, '/admin/users'), adminOrders(ctx)])
  return users.map((user) => mapCustomer(user, orders)).sort((a, b) => b.totalSpent - a.totalSpent)
}

async function setStatus(ctx: Ctx, match: RegExpMatchArray): Promise<AdminCustomer> {
  const [user, orders] = await Promise.all([ctx.call<BeUser>({ method: 'patch', url: `/admin/users/${match[1]}/status`, data: ctx.body }), adminOrders(ctx)])
  return mapCustomer(user, orders)
}

async function createReview(ctx: Ctx) {
  const { orderItemComponentId, orderItemId, ...rest } = ctx.body as {
    orderItemId?: string
    orderItemComponentId?: string
    rating: number
    title?: string
    comment?: string
    images?: Array<{ publicId: string; secureUrl: string }>
  }
  // BE chỉ đánh giá theo dòng đơn; thành phần trong set/hộp chưa có API.
  if (orderItemComponentId || !orderItemId) return notSupported('đánh giá thành phần trong set quà / hộp tùy chỉnh')
  const review = await ctx.call<BeReview>({ method: 'post', url: '/reviews', data: { orderItemId, ...rest } })
  return mapReview(review)
}

export const adminRoutes: Route[] = [
  {
    method: 'get',
    pattern: /^\/admin\/dashboard$/,
    handler: async (ctx) => {
      const [stats, orders] = await Promise.all([ctx.call<BeDashboardStats>({ method: 'get', url: '/admin/dashboard/stats' }), adminOrders(ctx)])
      return buildDashboard(stats, orders)
    },
  },
  { method: 'get', pattern: /^\/admin\/analytics$/, handler: analytics },
  { method: 'get', pattern: /^\/admin\/customers$/, handler: customers },
  { method: 'patch', pattern: /^\/admin\/customers\/([^/]+)\/status$/, handler: setStatus },
  {
    method: 'get',
    pattern: /^\/admin\/reviews$/,
    handler: async (ctx) => {
      const data = await ctx.call<{
        content: BeReview[]
        page: number
        size: number
        totalElements: number
        totalPages: number
        first: boolean
        last: boolean
      }>({
        method: 'get',
        url: '/admin/reviews',
        params: {
          page: ctx.params.page ?? 0,
          size: ctx.params.size ?? 20,
          sort: ctx.params.sort ?? 'createdAt,desc',
          ...(ctx.params.productId !== undefined && { productId: ctx.params.productId }),
          ...(ctx.params.userId !== undefined && { userId: ctx.params.userId }),
        },
      })
      return { ...data, content: data.content.map(mapAdminReview) }
    },
  },
  { method: 'delete', pattern: /^\/admin\/reviews\/([^/]+)$/, handler: (ctx, match) => ctx.call({ method: 'delete', url: `/admin/reviews/${match[1]}` }).then(() => ({})) },

  {
    method: 'get',
    pattern: /^\/products\/([^/]+)\/reviews$/,
    handler: async (ctx, match) => {
      const data = await ctx.call<{
        content: BeReview[]
        page: number
        size: number
        totalElements: number
        totalPages: number
        first: boolean
        last: boolean
      }>({
        method: 'get',
        url: `/reviews/product/${match[1]}`,
        params: {
          page: ctx.params.page ?? 0,
          size: ctx.params.size ?? 20,
          sort: ctx.params.sort ?? 'createdAt,desc',
          ...(ctx.params.rating !== undefined && { rating: ctx.params.rating }),
        },
      })
      return { ...data, content: data.content.map((review) => mapReview(review, match[1])) }
    },
  },
  { method: 'get', pattern: /^\/reviews\/mine$/, handler: async (ctx) => (await fetchAllPages<BeReview>(ctx, '/reviews/me')).map((review) => mapReview(review)) },
  { method: 'post', pattern: /^\/reviews$/, handler: createReview },
]
