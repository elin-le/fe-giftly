import { fireEvent, render, screen, within } from '@testing-library/react'
import { makeVariant } from '@/features/products/testUtils'
import { CATEGORIES, entryOf, makeBox } from '../testUtils'
import { BoxStep } from './BoxStep'
import { EMPTY_DRAFT } from '../giftBox'

describe('BoxStep', () => {
  it('phân trang hộp và cho chọn hộp ở trang sau', () => {
    const boxes = Array.from({ length: 13 }, (_, index) => {
      const id = `box-${index + 1}`
      return entryOf(makeBox({
        id,
        name: `Hộp ${index + 1}`,
        variants: [makeVariant({ id: `variant-${index + 1}`, productId: id })],
        images: [{
          id: `image-${index + 1}`,
          imageUrl: `https://cdn.example/${index + 1}.jpg`,
          secureUrl: `https://cdn.example/${index + 1}.jpg`,
          publicId: `box-${index + 1}`,
          isThumbnail: true,
          productVariantId: null,
        }],
      }))
    })
    const onSelect = vi.fn()
    render(<BoxStep boxes={boxes} categories={CATEGORIES} draft={EMPTY_DRAFT} onSelect={onSelect} />)

    const group = screen.getByRole('radiogroup', { name: 'Chọn hộp quà' })
    expect(within(group).getAllByRole('radio')).toHaveLength(12)
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))
    const lastPageBox = within(group).getByRole('radio')
    expect(lastPageBox).toHaveAccessibleName(/Hộp 13/)
    expect(within(lastPageBox).getByAltText('Hộp 13')).toHaveAttribute('src', 'https://cdn.example/13.jpg')
    fireEvent.click(lastPageBox)

    expect(onSelect).toHaveBeenCalledWith(boxes[12])
  })
})
