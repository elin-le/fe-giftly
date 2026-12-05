import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FloatingZaloButton } from './FloatingZaloButton'

describe('FloatingZaloButton', () => {
  it('links to the shop Zalo contact and is limited to mobile layouts', () => {
    render(
      <MemoryRouter>
        <FloatingZaloButton />
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', { name: 'Liên hệ với Giftly qua Zalo' })
    expect(link).toHaveAttribute('href', 'https://zalo.me/0839003848')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveClass('md:hidden')
  })
})
