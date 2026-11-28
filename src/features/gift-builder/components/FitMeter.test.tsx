import { render, screen } from '@testing-library/react'
import { makeVariant } from '@/features/products/testUtils'
import { entryOf, makeBox, makeGift } from '../testUtils'
import { toBoxChoice, toBoxItem } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { FitMeter } from './FitMeter'

const draftWithVolumeOverflow = (): GiftBoxDraft => {
  const box = makeBox({
    variants: [makeVariant({
      id: 'box-fit',
      productId: 'box-fit-product',
      giftBoxDetail: {
        inner: { length: 20, width: 20, height: 10, unit: 'CM' },
        maxWeight: { value: 4, unit: 'KG' },
      },
    })],
  })
  const gift = makeGift({
    variants: [makeVariant({
      id: 'gift-fit',
      productId: 'gift-fit-product',
      dimensions: { length: 20, width: 20, height: 11, unit: 'CM' },
      weight: { value: 580, unit: 'G' },
    })],
  })

  return {
    box: toBoxChoice(entryOf(box)),
    items: [toBoxItem(entryOf(gift), 1)],
  }
}

describe('FitMeter', () => {
  it('phân biệt vượt nhẹ cần xem xét với vượt giới hạn và hiển thị thể tích gây vượt', () => {
    render(<FitMeter draft={draftWithVolumeOverflow()} />)

    expect(screen.getByText('Cần xem xét')).toBeInTheDocument()
    expect(screen.queryByText('Vượt sức chứa')).not.toBeInTheDocument()
    expect(screen.getByText(/1\/30 món · 580 g \/ 4\.000 g · 4\.400 cm³ \/ 4\.000 cm³/)).toBeInTheDocument()
  })

  it('chỉ báo vượt sức chứa khi vượt cả dung sai xem xét', () => {
    const draft = draftWithVolumeOverflow()
    draft.items[0]!.dimensions = { length: 20, width: 20, height: 14, unit: 'CM' }
    render(<FitMeter draft={draft} />)

    expect(screen.getByText('Vượt sức chứa')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Độ đầy của hộp' })).toHaveAttribute('aria-valuetext', 'Vượt sức chứa')
  })
})
