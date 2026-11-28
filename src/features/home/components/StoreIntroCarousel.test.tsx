import { fireEvent, render, screen } from '@testing-library/react'
import { StoreIntroCarousel } from './StoreIntroCarousel'

describe('StoreIntroCarousel', () => {
  it('rotates through store introduction panels with accessible controls', async () => {
    render(<StoreIntroCarousel />)

    expect(screen.getByRole('heading', { name: 'Quà tặng theo từng dịp' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Giới thiệu tiếp theo' }))
    expect(await screen.findByRole('heading', { name: 'Một lời nhắn, thật riêng' })).toBeInTheDocument()
  })
})
