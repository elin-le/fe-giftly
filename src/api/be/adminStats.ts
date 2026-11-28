import type { DashboardStats, DailyPoint, TopProduct } from '@/features/admin/analytics/types'
import type { Order, OrderStatus } from '@/features/orders/types'

export interface BeDashboardStats {
  totalProducts: number
  totalCategories: number
  totalOrders: number
  totalUsers: number
  totalReviews: number
  totalRevenue: number
  pendingOrders: number
  lowStockProducts: number
}

const NOT_REVENUE: OrderStatus[] = ['CANCELLED', 'RETURNED', 'FAILED']
const isRevenue = (order: Order): boolean => !NOT_REVENUE.includes(order.status)
const dayOf = (iso: string): string => iso.slice(0, 10)

function revenueByDay(orders: Order[], days: number, now: Date): DailyPoint[] {
  const points = new Map<string, DailyPoint>()
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getTime() - offset * 86_400_000).toISOString().slice(0, 10)
    points.set(date, { date, revenue: 0, orders: 0 })
  }
  for (const order of orders.filter(isRevenue)) {
    const point = points.get(dayOf(order.orderedAt))
    if (point) {
      point.revenue += order.totalAmount
      point.orders += 1
    }
  }
  return [...points.values()]
}

function topProducts(orders: Order[]): TopProduct[] {
  const totals = new Map<string, TopProduct>()
  for (const item of orders.filter(isRevenue).flatMap((order) => order.items)) {
    const productId = item.productId ?? item.productVariantId ?? item.id
    const entry = totals.get(productId) ?? { productId, name: item.itemNameSnapshot, units: 0, revenue: 0 }
    entry.units += item.quantity
    entry.revenue += item.subtotal
    totals.set(productId, entry)
  }
  return [...totals.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5)
}

/** Dashboard: số tổng lấy từ `/admin/dashboard/stats`, phần còn lại tính từ danh sách đơn BE trả về. */
export function buildDashboard(stats: BeDashboardStats, orders: Order[], now = new Date()): DashboardStats {
  const counts = new Map<OrderStatus, number>()
  for (const order of orders) counts.set(order.status, (counts.get(order.status) ?? 0) + 1)
  return {
    kpis: {
      revenue: stats.totalRevenue,
      previousRevenue: 0,
      orders: stats.totalOrders,
      previousOrders: 0,
      averageOrderValue: stats.totalOrders > 0 ? Math.round(stats.totalRevenue / stats.totalOrders) : 0,
      customers: stats.totalUsers,
      newCustomers: 0,
      pendingOrders: stats.pendingOrders,
      pendingGiftBoxRequests: 0,
      lowStockVariants: stats.lowStockProducts,
    },
    revenueByDay: revenueByDay(orders, 30, now),
    statusBreakdown: [...counts].map(([status, count]) => ({ status, count })),
    topProducts: topProducts(orders),
    lowStock: [],
    recentOrders: [...orders]
      .sort((a, b) => b.orderedAt.localeCompare(a.orderedAt))
      .slice(0, 6)
      .map((order) => ({ id: order.id, orderNumber: order.orderNumber, customerName: order.customer.fullName || order.customer.email, totalAmount: order.totalAmount, status: order.status, orderedAt: order.orderedAt })),
  }
}

