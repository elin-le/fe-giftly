import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { adminApi } from '../api/adminApi'
import { AnalyticsPage } from './AnalyticsPage'

vi.mock('../api/adminApi', () => ({ adminApi: { analytics: vi.fn() } }))

describe('AnalyticsPage', () => {
  beforeEach(() => {
    vi.mocked(adminApi.analytics).mockReset().mockResolvedValue({
      overview: {
        from: '2026-11-01',
        to: '2026-11-28',
        totalRevenue: 1250000,
        averageOrderValue: 375000,
        paidOrderCount: 3,
        totalOrderCount: 8,
        customerCount: 6,
      },
      dailyRevenue: [{ date: '2026-11-01', revenue: 1250000, paymentCount: 3, paidOrderCount: 3 }],
      comparison: {
        period: 'MONTH',
        currentFrom: '2026-11-01',
        currentTo: '2026-11-28',
        previousFrom: '2026-10-01',
        previousTo: '2026-10-28',
        revenue: 1250000,
        previousRevenue: 1000000,
        revenueGrowthPercent: 25,
        netRevenue: 1250000,
        grossProfit: 420000,
        grossProfitMarginPercent: 33.6,
        costCoveragePercent: 100,
        averageOrderValue: 375000,
        paidOrderCount: 3,
      },
      byCategory: [],
      byPaymentMethod: [],
      products: {
        from: '2026-11-01',
        to: '2026-11-28',
        revenueMedian: 0,
        unitsSoldMedian: 0,
        inventoryValue: 0,
        inventoryCostCoveragePercent: 0,
        products: [],
      },
      customerSummary: {
        from: '2026-11-01',
        to: '2026-11-28',
        newCustomers: 6,
        returningCustomers: 0,
        previousPeriodCustomers: 0,
        retainedCustomers: 0,
        retentionRatePercent: 0,
        averageCustomerLifetimeValue: 0,
        averagePurchaseFrequency: 0,
      },
      rfmCustomers: [],
    })
  })

  it('hiển thị các chỉ số do BE trả và truy vấn theo from/to', async () => {
    render(<AnalyticsPage />)

    expect(await screen.findAllByText('1.250.000 ₫')).toHaveLength(2)
    expect(screen.getByText('375.000 ₫')).toBeInTheDocument()
    expect(screen.getByText('3 / 8')).toBeInTheDocument()
    expect(screen.getAllByText('6').length).toBeGreaterThanOrEqual(1)
    await waitFor(() => expect(adminApi.analytics).toHaveBeenCalledWith(expect.any(String), expect.any(String)))
  })

  it('không truy vấn khi khoảng ngày không hợp lệ', async () => {
    render(<AnalyticsPage />)
    await waitFor(() => expect(adminApi.analytics).toHaveBeenCalledTimes(1))

    fireEvent.change(screen.getByLabelText('Từ ngày'), { target: { value: '9999-12-31' } })

    expect(await screen.findByText('Ngày bắt đầu không được sau ngày kết thúc.')).toBeInTheDocument()
    expect(adminApi.analytics).toHaveBeenCalledTimes(1)
  })
})
