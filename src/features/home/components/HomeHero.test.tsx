import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomeHero } from './HomeHero'

describe('HomeHero', () => {
  it('keeps the store CTA distinguishable from the hero in dark mode', () => {
    render(<MemoryRouter><HomeHero /></MemoryRouter>)

    const link = screen.getByRole('link', { name: /Khám phá cửa hàng/ })
    expect(link).toHaveClass('dark:bg-surface-raised', 'dark:text-foreground')
  })
})
