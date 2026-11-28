import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { makeVariant } from '@/features/products/testUtils'
import { chooseBox, EMPTY_DRAFT, toggleItem } from '../giftBox'
import { CATEGORIES, entryOf, makeAccessory, makeBox } from '../testUtils'
import type { GiftBoxDraft } from '../types'
import { DecorStep } from './DecorStep'

describe('DecorStep', () => {
  it('cho phép bỏ một phụ kiện rồi chọn phụ kiện khác', () => {
    const first = entryOf(makeAccessory({ id: 'ribbon-one', name: 'Ruy băng A' }))
    const second = entryOf(makeAccessory({ id: 'ribbon-two', name: 'Ruy băng B' }))
    const initialDraft = toggleItem(chooseBox(EMPTY_DRAFT, entryOf(makeBox())), first)

    function StatefulDecorStep() {
      const [draft, setDraft] = useState<GiftBoxDraft>(initialDraft)
      return (
        <DecorStep
          catalog={{ accessories: [first, second], cards: [] }}
          categories={CATEGORIES}
          draft={draft}
          onToggle={(entry) => setDraft((current) => toggleItem(current, entry))}
          onCardMessage={vi.fn()}
        />
      )
    }

    render(<StatefulDecorStep />)
    const group = screen.getByRole('group', { name: /Phụ kiện đóng gói/ })
    const firstOption = within(group).getByRole('button', { name: /Ruy băng A/ })
    const secondOption = within(group).getByRole('button', { name: /Ruy băng B/ })

    expect(firstOption).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(firstOption)
    expect(firstOption).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(secondOption)
    expect(secondOption).toHaveAttribute('aria-pressed', 'true')
  })

  it('nêu lý do khi phụ kiện không thể thêm vì vượt sức chứa', () => {
    const oversized = entryOf(makeAccessory({
      id: 'oversized-wrap',
      name: 'Phụ kiện quá khổ',
      variants: [makeVariant({
        id: 'oversized-wrap-v',
        productId: 'oversized-wrap',
        dimensions: { length: 100, width: 100, height: 100, unit: 'CM' },
      })],
    }))
    const draft = chooseBox(EMPTY_DRAFT, entryOf(makeBox()))

    render(
      <DecorStep
        catalog={{ accessories: [oversized], cards: [] }}
        categories={CATEGORIES}
        draft={draft}
        onToggle={vi.fn()}
        onCardMessage={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: /Phụ kiện quá khổ/ })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Lựa chọn này vượt quá sức chứa cho phép của hộp.')
  })
})
