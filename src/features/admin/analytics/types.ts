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
  comparison: AdminRevenueComparison | null
  byCategory: AdminRevenueByCategory[]
  byPaymentMethod: AdminRevenueByPayment[]
  products: AdminProductPerformance
  customerSummary: AdminCustomerSummary | null
  rfmCustomers: AdminRfmCustomer[]
}

export interface AdminRevenueComparison {
  period: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR'
  currentFrom: string
  currentTo: string
  previousFrom: string
  previousTo: string
  revenue: number
  previousRevenue: number
  revenueGrowthPercent: number | null
  netRevenue: number
  grossProfit: number | null
  grossProfitMarginPercent: number | null
  costCoveragePercent: number
  averageOrderValue: number
  paidOrderCount: number
}
export interface AdminRevenueByCategory {
  categoryId: string
  categoryName: string
  revenue: number
  unitsSold: number
}
export interface AdminRevenueByPayment {
  paymentMethod: 'COD' | 'ZALOPAY'
  revenue: number
  paymentCount: number
  paidOrderCount: number
}
export interface AdminProductPerformance {
  from: string
  to: string
  revenueMedian: number
  unitsSoldMedian: number
  inventoryValue: number
  inventoryCostCoveragePercent: number
  products: Array<{
    productId: string
    productName: string
    categoryId: string
    categoryName: string
    unitsSold: number
    paidOrderCount: number
    revenue: number
    grossProfit: number | null
    conversionRatePercent: number | null
    uniqueVisitors: number
    convertedVisitors: number
    currentStock: number
    inventoryValue: number
    stockTurnoverRate: number
    sellThroughRate: number
    performanceSegment: 'STARS' | 'PREMIUM' | 'POTENTIAL' | 'UNDERPERFORMERS'
    inventoryMetricsEstimated: boolean
  }>
}
export interface AdminCustomerSummary {
  from: string
  to: string
  newCustomers: number
  returningCustomers: number
  previousPeriodCustomers: number
  retainedCustomers: number
  retentionRatePercent: number
  averageCustomerLifetimeValue: number
  averagePurchaseFrequency: number
}
export interface AdminRfmCustomer {
  customerId: string
  lastPurchaseAt: string
  recencyDays: number
  frequency: number
  monetary: number
  recencyScore: number
  frequencyScore: number
  monetaryScore: number
  segment: string
}
