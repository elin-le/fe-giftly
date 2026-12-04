import { draftFromView } from '@/features/gift-builder/giftBox'
import { entryOf, makeBox, makeGift } from '@/features/gift-builder/testUtils'
import { makeVariant } from '@/features/products/testUtils'
import { mapGiftBox } from './giftBoxMapper'

describe('mapGiftBox', () => {
  it('maps the backend capacity estimate without recalculating it', () => {
    const boxEntry = entryOf(makeBox())
    const capacityEstimate = {
      occupiedVolumeCm3: 125.5,
      capacityVolumeCm3: 100,
      fillPercentage: 125.5,
      complete: true,
    }

    const view = mapGiftBox(
      {
        id: 'config-1',
        boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
        items: [],
        totalPrice: boxEntry.variant.price,
        capacityEstimate,
      },
      new Map([[boxEntry.variant.id, boxEntry]]),
    )

    expect(view.capacityEstimate).toEqual(capacityEstimate)
  })

  it('retains catalog metadata needed to restore a draft after reload', () => {
    const boxEntry = entryOf(makeBox())
    const giftEntry = entryOf(makeGift({
      images: [{
        id: 'gift-image',
        imageUrl: 'https://images.example/gift.jpg',
        secureUrl: 'https://images.example/gift-secure.jpg',
        publicId: 'gift',
        isThumbnail: true,
        productVariantId: null,
      }],
      variants: [makeVariant({
        id: 'gv1',
        productId: 'g1',
        stockQuantity: 8,
        dimensions: { length: 10, width: 8, height: 5, unit: 'CM' },
        weight: { value: 250, unit: 'G' },
      })],
    }))

    const view = mapGiftBox(
      {
        id: 'config-1',
        boxProduct: { variantId: boxEntry.variant.id, name: boxEntry.product.name, price: boxEntry.variant.price },
        items: [{ id: 'line-1', variantId: giftEntry.variant.id, name: giftEntry.product.name, sku: giftEntry.variant.sku, price: giftEntry.variant.price, quantity: 2, subtotal: giftEntry.variant.price * 2 }],
        totalPrice: 200000,
      },
      new Map([
        [boxEntry.variant.id, boxEntry],
        [giftEntry.variant.id, giftEntry],
      ]),
    )

    const restored = draftFromView(view)
    expect(restored.box).toMatchObject({
      variantId: boxEntry.variant.id,
      imageUrl: null,
      inner: boxEntry.variant.giftBoxDetail?.inner,
      maxWeight: boxEntry.variant.giftBoxDetail?.maxWeight,
    })
    expect(restored.items[0]).toMatchObject({
      id: 'line-1',
      variantId: giftEntry.variant.id,
      quantity: 2,
      stockQuantity: 8,
      imageUrl: 'https://images.example/gift-secure.jpg',
      dimensions: { length: 10, width: 8, height: 5, unit: 'CM' },
      weight: { value: 250, unit: 'G' },
    })
  })
})
