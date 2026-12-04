import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GiftBuilderActionsProvider } from '../GiftBuilderActionsContext'
import { entryOf, makeAccessory, makeCard, makeGift } from '../testUtils'
import { toBoxItem } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { DraftOverview } from './DraftOverview'

const draft: GiftBoxDraft = {
  box: null,
  items: [
    toBoxItem(entryOf(makeGift()), 1),
    toBoxItem(entryOf(makeAccessory()), 1),
    toBoxItem(entryOf(makeCard()), 1),
  ],
}

describe('DraftOverview', () => {
  it('lets customers remove gifts and components, and choose a gift box', () => {
    const removeItem = vi.fn().mockResolvedValue(undefined)
    const onChangeBox = vi.fn()

    render(
      <GiftBuilderActionsProvider value={{ removeItem, removingVariantId: null, capacityEstimate: null, capacityEstimateStatus: 'unavailable', clearAfterPurchase: vi.fn().mockResolvedValue(undefined) }}>
        <DraftOverview draft={draft} onContinue={vi.fn()} onChangeBox={onChangeBox} />
      </GiftBuilderActionsProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Xóa Trà thảo mộc khỏi hộp' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xóa Giấy kraft khỏi hộp' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xóa Thiệp viết tay khỏi hộp' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chọn hộp' }))

    expect(removeItem).toHaveBeenNthCalledWith(1, 'gv1')
    expect(removeItem).toHaveBeenCalledTimes(3)
    expect(onChangeBox).toHaveBeenCalledOnce()
  })

  it('disables removal while a gift is being removed', () => {
    render(
      <GiftBuilderActionsProvider value={{ removeItem: vi.fn(), removingVariantId: 'gv1', capacityEstimate: null, capacityEstimateStatus: 'unavailable', clearAfterPurchase: vi.fn().mockResolvedValue(undefined) }}>
        <DraftOverview draft={draft} onContinue={vi.fn()} onChangeBox={vi.fn()} />
      </GiftBuilderActionsProvider>,
    )

    expect(screen.getByRole('button', { name: 'Xóa Trà thảo mộc khỏi hộp' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Xóa Giấy kraft khỏi hộp' })).toBeDisabled()
  })
})
