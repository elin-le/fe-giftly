import { render, screen } from '@testing-library/react'
import { RatingStars } from './RatingStars'

describe('RatingStars', () => {
  it('chưa có đánh giá: vẫn hiện 5 sao chưa tô sáng cùng điểm 0.0 (0)', () => {
    const { container } = render(<RatingStars value={null} count={0} />)
    expect(screen.getByRole('img', { name: '0.0 trên 5 sao' })).toBeInTheDocument()
    expect(container.querySelectorAll('svg')).toHaveLength(5)
    expect(container.querySelectorAll('svg.fill-accent')).toHaveLength(0)
    expect(screen.getByText('0.0')).toBeInTheDocument()
    expect(screen.getByText('(0)')).toBeInTheDocument()
  })

  it('có đánh giá: tô sáng số sao làm tròn và hiện điểm trung bình', () => {
    const { container } = render(<RatingStars value={4.4} count={12} />)
    expect(container.querySelectorAll('svg.fill-accent')).toHaveLength(4)
    expect(screen.getByText('4.4')).toBeInTheDocument()
  })
})
