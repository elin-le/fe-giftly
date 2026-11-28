import type { OrderStatus } from '@/features/orders/types'

export interface DailyPoint {
  /** YYYY-MM-DD (múi giờ UTC). */
  date: string
  revenue: number
  orders: number
  paymentCount?: number
}

export interface TopProduct {
  productId: string
  name: string
  units: number
  revenue: number
}

export interface LowStockVariant {
  variantId: string
  productId: string
  productName: string
  label: string | null
  sku: string
  stockQuantity: number
}

export interface DashboardStats {
  kpis: {
    revenue: number
    previousRevenue: number
    orders: number
    previousOrders: number
    averageOrderValue: number
    customers: number
    newCustomers: number
    pendingOrders: number
    pendingGiftBoxRequests: number
    lowStockVariants: number
  }
  revenueByDay: DailyPoint[]
  statusBreakdown: Array<{ status: OrderStatus; count: number }>
  topProducts: TopProduct[]
  lowStock: LowStockVariant[]
  recentOrders: Array<{ id: string; orderNumber: string; customerName: string; totalAmount: number; status: OrderStatus; orderedAt: string }>
}

export interface AdminAnalyticsOverview {
  from: string
  to: string
  totalRevenue: number
  averageOrderValue: number
  paidOrderCount: number
  totalOrderCount: number
  customerCount: number
}

export interface AdminDailyRevenue {
  date: string
  revenue: number
  paymentCount: number
  paidOrderCount: number
}

export interface AdminAnalytics {
  overview: AdminAnalyticsOverview
  dailyRevenue: AdminDailyRevenue[]
}
