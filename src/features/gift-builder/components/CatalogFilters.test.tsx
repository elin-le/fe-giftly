import { fireEvent, render, screen } from '@testing-library/react'
import { CATEGORIES, makeGift, entryOf } from '../testUtils'
import { CatalogFilters } from './CatalogFilters'

describe('CatalogFilters', () => {
  it('cho phép tìm nhanh và chọn danh mục', () => {
    const onSearchChange = vi.fn()
    const onCategoryChange = vi.fn()
    const entries = [
      entryOf(makeGift({ id: 'gift-food', categoryId: CATEGORIES[1]!.id })),
      entryOf(makeGift({ id: 'gift-home', categoryId: CATEGORIES[0]!.id })),
    ]
    render(
      <CatalogFilters
        entries={entries}
        categories={CATEGORIES}
        search=""
        onSearchChange={onSearchChange}
        activeCategoryId={undefined}
        onCategoryChange={onCategoryChange}
      />,
    )

    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm trong danh sách custom' }), { target: { value: 'trà' } })
    fireEvent.click(screen.getByRole('button', { name: CATEGORIES[1]!.name }))

    expect(onSearchChange).toHaveBeenCalledWith('trà')
    expect(onCategoryChange).toHaveBeenCalledWith(CATEGORIES[1]!.id)
  })
})
