import { render, screen } from '@testing-library/react'
import { GiftBuilderActionsProvider, type GiftBuilderActions } from '../GiftBuilderActionsContext'
import { FitMeter } from './FitMeter'

const actions = (capacityEstimate: GiftBuilderActions['capacityEstimate'], capacityEstimateStatus: GiftBuilderActions['capacityEstimateStatus']): GiftBuilderActions => ({
  removeItem: vi.fn().mockResolvedValue(undefined),
  removingVariantId: null,
  capacityEstimate,
  capacityEstimateStatus,
  clearAfterPurchase: vi.fn().mockResolvedValue(undefined),
})

describe('FitMeter', () => {
  it('displays the backend volume estimate and explains that it is not a packing simulation', () => {
    render(
      <GiftBuilderActionsProvider value={actions({
        occupiedVolumeCm3: 4400,
        capacityVolumeCm3: 4000,
        fillPercentage: 110,
        complete: true,
      }, 'ready')}>
        <FitMeter />
      </GiftBuilderActionsProvider>,
    )

    expect(screen.getByText('Ước tính độ đầy')).toBeInTheDocument()
    expect(screen.getByText(/4\.400 cm³ \/ 4\.000 cm³/)).toBeInTheDocument()
    expect(screen.getByText(/không mô phỏng cách xếp món/i)).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Ước tính độ đầy của hộp' })).toHaveAttribute('aria-valuenow', '100')
  })

  it('shows a Zalo contact when the backend estimate exceeds 100 percent', () => {
    render(
      <GiftBuilderActionsProvider value={actions({
        occupiedVolumeCm3: 5020,
        capacityVolumeCm3: 4000,
        fillPercentage: 125.5,
        complete: true,
      }, 'ready')}>
        <FitMeter />
      </GiftBuilderActionsProvider>,
    )

    expect(screen.getByText(/Vượt sức chứa ước tính: 125,5%/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Liên hệ cửa hàng qua Zalo/i })).toHaveAttribute('href', 'https://zalo.me/0839003848')
  })

  it('does not calculate an estimate when backend dimensions are incomplete', () => {
    render(
      <GiftBuilderActionsProvider value={actions({
        occupiedVolumeCm3: null,
        capacityVolumeCm3: 4000,
        fillPercentage: null,
        complete: false,
      }, 'ready')}>
        <FitMeter />
      </GiftBuilderActionsProvider>,
    )

    expect(screen.getByText(/Chưa đủ dữ liệu để ước tính độ đầy/)).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Zalo/i })).not.toBeInTheDocument()
  })

  it('shows a waiting state while the draft is being synchronized', () => {
    render(
      <GiftBuilderActionsProvider value={actions(null, 'pending')}>
        <FitMeter />
      </GiftBuilderActionsProvider>,
    )

    expect(screen.getByText(/Đang cập nhật ước tính từ máy chủ/)).toBeInTheDocument()
  })
})
