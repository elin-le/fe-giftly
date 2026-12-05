import { render, screen } from '@testing-library/react'
import { getProductHref, ProductNameLink } from './productMedia'

describe('product detail links', () => {
  it('links admin gift box request products to the storefront detail route', () => {
    render(<ProductNameLink name="Hộp S" href={getProductHref({ productId: 'product-1' })} />)

    expect(screen.getByRole('link', { name: 'Hộp S' })).toHaveAttribute('href', '/products/product-1')
  })
})
