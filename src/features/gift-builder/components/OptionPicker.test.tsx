import { fireEvent, render, screen, within } from '@testing-library/react'
import { makeVariant } from '@/features/products/testUtils'
import { CATEGORIES, entryOf, makeAccessory } from '../testUtils'
import { OptionPicker } from './OptionPicker'

describe('OptionPicker', () => {
  it('phân trang phụ kiện và giữ lựa chọn có thể bật ở trang sau', () => {
    const entries = Array.from({ length: 13 }, (_, index) => {
      const id = `accessory-${index + 1}`
      return entryOf(makeAccessory({
        id,
        name: `Phụ kiện ${index + 1}`,
        variants: [makeVariant({ id: `variant-${index + 1}`, productId: id })],
        images: [{
          id: `image-${index + 1}`,
          imageUrl: `https://cdn.example/${index + 1}.jpg`,
          secureUrl: `https://cdn.example/${index + 1}.jpg`,
          publicId: `accessory-${index + 1}`,
          isThumbnail: true,
          productVariantId: null,
        }],
      }))
    })
    const onToggle = vi.fn()
    render(
      <OptionPicker
        label="Phụ kiện đóng gói"
        entries={entries}
        categories={CATEGORIES}
        selectedIds={new Set()}
        getPrice={() => 0}
        onToggle={onToggle}
      />,
    )

    const group = screen.getByRole('group', { name: /Phụ kiện đóng gói/ })
    const options = within(group).getByRole('list')
    expect(within(options).getAllByRole('button')).toHaveLength(12)
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
    const lastPageOption = within(options).getByRole('button')
    expect(lastPageOption).toHaveAccessibleName(/Phụ kiện 13/)
    expect(within(lastPageOption).getByAltText('Phụ kiện 13')).toHaveAttribute('src', 'https://cdn.example/13.jpg')
    fireEvent.click(lastPageOption)

    expect(onToggle).toHaveBeenCalledWith(entries[12])
  })
})
