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
    })
  })

  it('hiển thị các chỉ số do BE trả và truy vấn theo from/to', async () => {
    render(<AnalyticsPage />)

    expect(await screen.findAllByText('1.250.000 ₫')).toHaveLength(2)
    expect(screen.getByText('375.000 ₫')).toBeInTheDocument()
    expect(screen.getByText('3 / 8')).toBeInTheDocument()
    expect(screen.getByText('6')).toBeInTheDocument()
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
