import type { Cart, AddCartItemPayload } from '@/features/cart/types'
import type { Address } from '@/features/addresses/types'
import { useAuthStore } from '@/stores/authStore'
import { mapCart, type BeCart } from '../cartMapper'
import { indexVariants, loadCatalog } from '../catalogIndex'
import { mapGiftBox, toBeGiftBoxBody, type BeGiftBox } from '../giftBoxMapper'
import { fetchAllPages, type Ctx } from '../http'
import { mapAdminGiftBoxRequest, type BeAdminGiftBoxRequest } from '../adminGiftBoxRequestMapper'
import type { CustomerOrdersQuery, CustomerOrdersPage, Order, PaymentMethod } from '@/features/orders/types'
import { mapAddress, mapOrder, type BeAddress, type BeOrder } from '../orderMapper'
import { mapPayment, type BePayment } from '../paymentMapper'
import { notSupported } from '../unsupported'
import type { GiftBoxPayload } from '@/features/gift-builder/types'
import type { Route } from './types'

const owner = () => useAuthStore.getState().user ?? undefined

async function cartOf(ctx: Ctx, request: Parameters<Ctx['call']>[0]): Promise<Cart> {
  const [raw, products] = await Promise.all([ctx.call<BeCart>(request), loadCatalog(ctx)])
  return mapCart(raw, indexVariants(products))
}

function addItem(ctx: Ctx): Promise<Cart> {
  const payload = ctx.body as AddCartItemPayload
  if (typeof payload.productVariantId !== 'string' || payload.productVariantId.length === 0) {
    return notSupported('thêm hộp quà tùy chỉnh vào giỏ hàng')
  }
  // Lựa chọn của set quà (`selections`) chưa được BE nhận nên không gửi.
  return cartOf(ctx, { method: 'post', url: '/cart/items', data: { productVariantId: payload.productVariantId, quantity: payload.quantity } })
}

const withPayments = (ctx: Ctx) => async (order: Order): Promise<Order> => {
  if (order.payments.length > 0) return order
  const payments = await ctx.call<BePayment[]>({ method: 'get', url: `/payments/order/${order.id}` })
  return { ...order, payments: payments.map(mapPayment) }
}

async function myOrders(ctx: Ctx): Promise<CustomerOrdersPage> {
  const queryKeys: Array<keyof CustomerOrdersQuery> = [
    'cursor',
    'pageSize',
    'keyword',
    'date',
    'fromDate',
    'toDate',
    'amount',
    'minAmount',
    'maxAmount',
  ]
  const params = Object.fromEntries(
    queryKeys.flatMap((key) => ctx.params[key] === undefined ? [] : [[key, ctx.params[key]]]),
  )
  const page = await ctx.call<Omit<CustomerOrdersPage, 'orders'> & { orders: BeOrder[] }>({
    method: 'get',
    url: '/orders',
    params,
  })
  const orders = await Promise.all(page.orders.map((order) => withPayments(ctx)(mapOrder(order, owner()))))
  return { ...page, orders }
}

/** BE tạo đơn bằng `addressId`, rồi thanh toán là một lời gọi riêng (`POST /payments`). */
async function placeOrder(ctx: Ctx): Promise<Order> {
  const { addressId, paymentMethod, visitorId } = ctx.body as { addressId: string; paymentMethod: PaymentMethod; visitorId?: string }
  const order = mapOrder(await ctx.call<BeOrder>({ method: 'post', url: '/orders', data: { addressId, ...(visitorId ? { visitorId } : {}) } }), owner())
  const payment = await ctx.call<BePayment>({ method: 'post', url: '/payments', data: { orderId: order.id, paymentMethod } })
  return { ...order, payments: [mapPayment(payment)] }
}

async function adminGiftBoxRequests(ctx: Ctx) {
  const params: Record<string, unknown> = {
    page: ctx.params.page ?? 0,
    size: ctx.params.size ?? 20,
  }
  if (typeof ctx.params.status === 'string') params.status = ctx.params.status
  const [page, catalog] = await Promise.all([
    ctx.call<{
      content: BeAdminGiftBoxRequest[]
      page: number
      size: number
      totalElements: number
      totalPages: number
      first: boolean
      last: boolean
    }>({
      method: 'get',
      url: '/admin/gift-box-requests',
      params,
    }),
    loadCatalog(ctx),
  ])
  const variants = indexVariants(catalog)
  return { ...page, content: page.content.map((request) => mapAdminGiftBoxRequest(request, variants)) }
}

async function mutateAdminGiftBoxRequest(ctx: Ctx, id: string | undefined, method: 'get' | 'post' | 'put' | 'patch') {
  const [raw, catalog] = await Promise.all([
    ctx.call<BeAdminGiftBoxRequest>({
      method,
      url: method === 'post' ? '/admin/gift-box-requests' : `/admin/gift-box-requests/${id}${method === 'patch' ? '/review' : ''}`,
      ...(method !== 'get' && { data: ctx.body }),
    }),
    loadCatalog(ctx),
  ])
  return mapAdminGiftBoxRequest(raw, indexVariants(catalog))
}

const addresses = async (ctx: Ctx): Promise<Address[]> => (await ctx.call<BeAddress[]>({ method: 'get', url: '/addresses' })).map(mapAddress)
const createAddress = async (ctx: Ctx): Promise<Address> => mapAddress(await ctx.call<BeAddress>({ method: 'post', url: '/addresses', data: ctx.body }))

export const commerceRoutes: Route[] = [
  { method: 'get', pattern: /^\/cart$/, handler: (ctx) => cartOf(ctx, { method: 'get', url: '/cart' }) },
  { method: 'post', pattern: /^\/cart\/items$/, handler: addItem },
  {
    method: 'patch',
    pattern: /^\/cart\/items\/([^/]+)$/,
    handler: (ctx, match) => cartOf(ctx, { method: 'put', url: `/cart/items/${match[1]}`, data: { quantity: (ctx.body as { quantity: number }).quantity } }),
  },
  { method: 'delete', pattern: /^\/cart\/items\/([^/]+)$/, handler: (ctx, match) => cartOf(ctx, { method: 'delete', url: `/cart/items/${match[1]}` }) },

  { method: 'post', pattern: /^\/orders$/, handler: placeOrder },
  { method: 'get', pattern: /^\/orders\/mine$/, handler: myOrders },
  { method: 'get', pattern: /^\/orders$/, handler: async (ctx) => (await fetchAllPages<BeOrder>(ctx, '/admin/orders')).map((order) => mapOrder(order)) },
  {
    method: 'patch',
    pattern: /^\/orders\/([^/]+)\/status$/,
    handler: async (ctx, match) => mapOrder(await ctx.call<BeOrder>({ method: 'patch', url: `/admin/orders/${match[1]}/status`, data: ctx.body })),
  },

  { method: 'get', pattern: /^\/addresses$/, handler: addresses },
  { method: 'post', pattern: /^\/addresses$/, handler: createAddress },
  {
    method: 'get',
    pattern: /^\/addresses\/([^/]+)$/,
    handler: async (ctx, match) => mapAddress(await ctx.call<BeAddress>({ method: 'get', url: `/addresses/${match[1]}` })),
  },
  {
    method: 'put',
    pattern: /^\/addresses\/([^/]+)\/set-default$/,
    handler: async (ctx, match) => mapAddress(await ctx.call<BeAddress>({ method: 'put', url: `/addresses/${match[1]}/set-default` })),
  },
  {
    method: 'put',
    pattern: /^\/addresses\/([^/]+)$/,
    handler: async (ctx, match) => mapAddress(await ctx.call<BeAddress>({ method: 'put', url: `/addresses/${match[1]}`, data: ctx.body })),
  },
  {
    method: 'delete',
    pattern: /^\/addresses\/([^/]+)$/,
    handler: async (ctx, match) => {
      await ctx.call({ method: 'delete', url: `/addresses/${match[1]}` })
      return undefined
    },
  },
  {
    method: 'get',
    pattern: /^\/locations\/provinces$/,
    handler: (ctx) => ctx.call({ method: 'get', url: '/locations/provinces' }),
  },
  {
    method: 'get',
    pattern: /^\/locations\/provinces\/([^/]+)\/communes$/,
    handler: (ctx, match) => ctx.call({ method: 'get', url: `/locations/provinces/${match[1]}/communes` }),
  },

  {
    method: 'post',
    pattern: /^\/gift-box-configs$/,
    handler: async (ctx) => {
      const products = await loadCatalog(ctx)
      const raw = await ctx.call<BeGiftBox>({
        method: 'post',
        url: '/gift-boxes',
        data: toBeGiftBoxBody(ctx.body as GiftBoxPayload, indexVariants(products)),
      })
      return mapGiftBox(raw, indexVariants(products))
    },
  },
  {
    method: 'get',
    pattern: /^\/gift-box-configs\/([^/]+)$/,
    handler: async (ctx, match) => {
      const [raw, products] = await Promise.all([ctx.call<BeGiftBox>({ method: 'get', url: `/gift-boxes/${match[1]}` }), loadCatalog(ctx)])
      return mapGiftBox(raw, indexVariants(products))
    },
  },
  {
    method: 'put',
    pattern: /^\/gift-box-configs\/([^/]+)$/,
    handler: async (ctx, match) => {
      const products = await loadCatalog(ctx)
      const raw = await ctx.call<BeGiftBox>({
        method: 'put',
        url: `/gift-boxes/${match[1]}`,
        data: toBeGiftBoxBody(ctx.body as GiftBoxPayload, indexVariants(products)),
      })
      return mapGiftBox(raw, indexVariants(products))
    },
  },
  {
    method: 'delete',
    pattern: /^\/gift-boxes\/([^/]+)\/items\/([^/]+)$/,
    handler: async (ctx, match) => {
      const [raw, products] = await Promise.all([
        ctx.call<BeGiftBox>({ method: 'delete', url: `/gift-boxes/${match[1]}/items/${match[2]}` }),
        loadCatalog(ctx),
      ])
      return mapGiftBox(raw, indexVariants(products))
    },
  },
  {
    method: 'delete',
    pattern: /^\/gift-boxes\/([^/]+)\/components\/([^/]+)$/,
    handler: async (ctx, match) => {
      await ctx.call({ method: 'delete', url: `/gift-boxes/${match[1]}/components/${match[2]}` })
      return undefined
    },
  },
  {
    method: 'post',
    pattern: /^\/gift-boxes\/([^/]+)\/purchase$/,
    handler: async (ctx, match) => {
      const { addressId, quantity, visitorId } = ctx.body as { addressId: string; quantity: number; visitorId?: string }
      const order = await ctx.call<BeOrder>({
        method: 'post',
        url: `/gift-boxes/${match[1]}/purchase`,
        data: { addressId, quantity, ...(visitorId ? { visitorId } : {}) },
      })
      return mapOrder(order, owner())
    },
  },
  { method: 'get', pattern: /^\/admin\/gift-box-requests$/, handler: adminGiftBoxRequests },
  { method: 'post', pattern: /^\/admin\/gift-box-requests$/, handler: (ctx) => mutateAdminGiftBoxRequest(ctx, undefined, 'post') },
  { method: 'get', pattern: /^\/admin\/gift-box-requests\/([^/]+)$/, handler: (ctx, match) => mutateAdminGiftBoxRequest(ctx, match[1], 'get') },
  { method: 'put', pattern: /^\/admin\/gift-box-requests\/([^/]+)$/, handler: (ctx, match) => mutateAdminGiftBoxRequest(ctx, match[1], 'put') },
  { method: 'patch', pattern: /^\/admin\/gift-box-requests\/([^/]+)\/review$/, handler: (ctx, match) => mutateAdminGiftBoxRequest(ctx, match[1], 'patch') },
  { method: 'delete', pattern: /^\/admin\/gift-box-requests\/([^/]+)$/, handler: (ctx, match) => ctx.call({ method: 'delete', url: `/admin/gift-box-requests/${match[1]}` }).then(() => ({})) },
]
