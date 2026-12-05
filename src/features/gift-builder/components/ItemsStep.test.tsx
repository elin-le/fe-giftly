import { fireEvent, render, screen } from '@testing-library/react'
import { makeVariant } from '@/features/products/testUtils'
import { CATEGORIES, entryOf, makeBox, makeGift } from '../testUtils'
import { chooseBox, setItemQuantity } from '../giftBox'
import type { GiftBoxDraft } from '../types'
import { GiftBuilderActionsProvider } from '../GiftBuilderActionsContext'
import { ItemsStep } from './ItemsStep'

const draft: GiftBoxDraft = { box: null, items: [] }
const renderItemsStep = (props: Parameters<typeof ItemsStep>[0]) =>
  render(
    <GiftBuilderActionsProvider value={{
      removeItem: vi.fn().mockResolvedValue(undefined),
      removingVariantId: null,
      capacityEstimate: null,
      capacityEstimateStatus: 'unavailable',
      clearAfterPurchase: vi.fn().mockResolvedValue(undefined),
    }}>
      <ItemsStep {...props} />
    </GiftBuilderActionsProvider>,
  )

describe('ItemsStep', () => {
  it('phân trang danh sách món quà và vẫn hiện ảnh minh họa ở trang sau', () => {
    const items = Array.from({ length: 13 }, (_, index) => {
      const id = `gift-${index + 1}`
      return entryOf(makeGift({
        id,
        name: `Món ${index + 1}`,
        variants: [makeVariant({ id: `variant-${index + 1}`, productId: id })],
        images: [{
          id: `image-${index + 1}`,
          imageUrl: `https://cdn.example/${index + 1}.jpg`,
          secureUrl: `https://cdn.example/${index + 1}.jpg`,
          publicId: `gift-${index + 1}`,
          isThumbnail: true,
          productVariantId: null,
        }],
      }))
    })
    renderItemsStep({ items, categories: CATEGORIES, draft, onQuantityChange: vi.fn() })

    expect(screen.getByText('Món 1')).toBeInTheDocument()
    expect(screen.queryByText('Món 13')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))

    expect(screen.getByText('Món 13')).toBeInTheDocument()
    expect(screen.queryByText('Món 1')).not.toBeInTheDocument()
    expect(screen.getByAltText('Món 13')).toHaveAttribute('src', 'https://cdn.example/13.jpg')
  })

  it('lọc danh sách theo từ khóa không dấu và danh mục', () => {
    const tea = entryOf(makeGift({
      id: 'tea',
      name: 'Trà hoa',
      categoryId: CATEGORIES[1]!.id,
      variants: [makeVariant({ id: 'tea-v', productId: 'tea' })],
    }))
    const candle = entryOf(makeGift({
      id: 'candle',
      name: 'Nến thơm',
      categoryId: CATEGORIES[0]!.id,
      variants: [makeVariant({ id: 'candle-v', productId: 'candle' })],
    }))
    renderItemsStep({ items: [tea, candle], categories: CATEGORIES, draft, onQuantityChange: vi.fn() })

    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm trong danh sách custom' }), { target: { value: 'nen' } })
    expect(screen.getByText('Nến thơm')).toBeInTheDocument()
    expect(screen.queryByText('Trà hoa')).not.toBeInTheDocument()

    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm trong danh sách custom' }), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: CATEGORIES[1]!.name }))
    expect(screen.getByText('Trà hoa')).toBeInTheDocument()
    expect(screen.queryByText('Nến thơm')).not.toBeInTheDocument()
  })

  it('cho phép tăng số lượng khi món còn vừa hộp', () => {
    const gift = entryOf(makeGift())
    const selectedBoxDraft = chooseBox(draft, entryOf(makeBox()))
    const onQuantityChange = vi.fn()
    renderItemsStep({ items: [gift], categories: CATEGORIES, draft: selectedBoxDraft, onQuantityChange })

    const increaseButton = screen.getByRole('button', { name: 'Tăng Trà thảo mộc' })
    expect(increaseButton).toBeEnabled()
    fireEvent.click(increaseButton)

    expect(onQuantityChange).toHaveBeenCalledWith(gift, 1)
  })

  it('allows a quantity that raises the volume estimate above the box volume when each item fits', () => {
    const bulkyGift = entryOf(makeGift({
      name: 'Món cồng kềnh',
      variants: [makeVariant({
        id: 'bulky-variant',
        productId: 'g1',
        stockQuantity: 99,
        dimensions: { length: 20, width: 20, height: 9, unit: 'CM' },
      })],
    }))
    const selectedBox = entryOf(makeBox())
    const draftWithGift = setItemQuantity(chooseBox(draft, selectedBox), bulkyGift, 1)
    const onQuantityChange = vi.fn()

    renderItemsStep({ items: [bulkyGift], categories: CATEGORIES, draft: draftWithGift, onQuantityChange })

    const increaseButton = screen.getByRole('button', { name: 'Tăng Món cồng kềnh' })
    expect(increaseButton).toBeEnabled()

    fireEvent.click(increaseButton)
    expect(onQuantityChange).toHaveBeenCalledWith(bulkyGift, 2)
  })

  it('giải thích khi ngay cả một món cũng không vừa hộp đã chọn', () => {
    const oversizedGift = entryOf(makeGift({
      name: 'Món quá khổ',
      variants: [makeVariant({
        id: 'oversized-variant',
        productId: 'g1',
        stockQuantity: 5,
        dimensions: { length: 30, width: 30, height: 30, unit: 'CM' },
      })],
    }))
    const selectedBoxDraft = chooseBox(draft, entryOf(makeBox()))

    renderItemsStep({ items: [oversizedGift], categories: CATEGORIES, draft: selectedBoxDraft, onQuantityChange: vi.fn() })

    expect(screen.getByRole('button', { name: 'Tăng Món quá khổ' })).toBeDisabled()
    expect(screen.getByText('Món này vượt sức chứa cho phép của hộp đã chọn.')).toBeInTheDocument()
  })

  it('lists items that fit the selected box before oversized items without hiding them', () => {
    const oversizedGift = entryOf(makeGift({
      id: 'oversized',
      name: 'Món quá khổ',
      variants: [makeVariant({
        id: 'oversized-variant',
        productId: 'oversized',
        dimensions: { length: 30, width: 30, height: 30, unit: 'CM' },
      })],
    }))
    const fittingGifts = Array.from({ length: 12 }, (_, index) => {
      const id = `fitting-${index}`
      return entryOf(makeGift({
        id,
        name: `Món vừa hộp ${index + 1}`,
        variants: [makeVariant({
          id: `${id}-variant`,
          productId: id,
          dimensions: { length: 8, width: 8, height: 8, unit: 'CM' },
        })],
      }))
    })

    renderItemsStep({
      items: [oversizedGift, ...fittingGifts],
      categories: CATEGORIES,
      draft: chooseBox(draft, entryOf(makeBox())),
      onQuantityChange: vi.fn(),
    })

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12)
    expect(screen.queryByRole('heading', { name: 'Món quá khổ' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Trang sau' }))

    expect(screen.getByRole('heading', { name: 'Món quá khổ' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tăng Món quá khổ' })).toBeDisabled()
  })
})
