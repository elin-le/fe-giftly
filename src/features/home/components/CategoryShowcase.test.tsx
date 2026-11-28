import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { Category } from '@/features/products/types'
import { CategoryShowcase } from './CategoryShowcase'

const categories: Category[] = Array.from({ length: 5 }, (_, index) => ({
  id: `category-${index + 1}`,
  name: `Danh mục ${index + 1}`,
  description: null,
}))

describe('CategoryShowcase', () => {
  it('shows a rotating subset instead of the full category list', () => {
    render(<MemoryRouter><CategoryShowcase categories={categories} isLoading={false} /></MemoryRouter>)

    expect(screen.getAllByRole('link', { name: /Danh mục/ })).toHaveLength(4)
    expect(screen.queryByRole('link', { name: /Danh mục 5/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Danh mục tiếp theo' }))

    expect(screen.queryByRole('link', { name: /Danh mục 1/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Danh mục 5/ })).toHaveAttribute('href', '/products?categoryId=category-5')
  })

  it('uses the single category image as a decorative card background', () => {
    render(<MemoryRouter><CategoryShowcase categories={[{ ...categories[0]!, image: { publicId: 'c1', secureUrl: '/category.jpg' } }]} isLoading={false} /></MemoryRouter>)

    expect(screen.getByRole('presentation')).toHaveAttribute('src', '/category.jpg')
  })
})
