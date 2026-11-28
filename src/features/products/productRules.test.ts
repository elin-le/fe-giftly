import { getDefaultVariant, getGalleryImages, getThumbnailUrl, isPurchasable, isSoldOut, isVisibleInStore } from './productRules'
import { makeProduct, makeVariant } from './testUtils'

const image = (id: string, overrides = {}) => ({
  id,
  imageUrl: `http://cdn/${id}.jpg`,
  secureUrl: `https://cdn/${id}.jpg`,
  publicId: id,
  isThumbnail: false,
  productVariantId: null,
  ...overrides,
})

describe('isPurchasable', () => {
  it('chỉ mua được khi đang bán và còn hàng', () => {
    expect(isPurchasable(makeProduct())).toBe(true)
    expect(isPurchasable(makeProduct({ stockQuantity: 0 }))).toBe(false)
    expect(isPurchasable(makeProduct({ status: 'OUT_OF_STOCK' }))).toBe(false)
    expect(isPurchasable(makeProduct({ status: 'DISCONTINUED' }))).toBe(false)
  })
})

describe('isVisibleInStore', () => {
  it('ẩn sản phẩm ngừng bán, vẫn hiện sản phẩm hết hàng', () => {
    expect(isVisibleInStore(makeProduct({ status: 'DISCONTINUED' }))).toBe(false)
    expect(isVisibleInStore(makeProduct({ status: 'OUT_OF_STOCK' }))).toBe(true)
    expect(isVisibleInStore(makeProduct())).toBe(true)
  })
})

describe('getThumbnailUrl', () => {
  it('ưu tiên ảnh thumbnail và dùng URL https', () => {
    const images = [image('a'), image('b', { isThumbnail: true })]
    expect(getThumbnailUrl({ images })).toBe('https://cdn/b.jpg')
  })

  it('không có thumbnail thì lấy ảnh đầu tiên', () => {
    expect(getThumbnailUrl({ images: [image('a'), image('b')] })).toBe('https://cdn/a.jpg')
  })

  it('ưu tiên thumbnail riêng của biến thể trước ảnh chung', () => {
    const images = [
      image('common', { isThumbnail: true }),
      image('variant', { isThumbnail: true, productVariantId: 'v1' }),
      image('other-variant', { isThumbnail: true, productVariantId: 'v2' }),
    ]
    expect(getThumbnailUrl({ images }, 'v1')).toBe('https://cdn/variant.jpg')
  })

  it('lùi về imageUrl khi secureUrl rỗng; không có ảnh thì undefined', () => {
    expect(getThumbnailUrl({ images: [image('a', { secureUrl: '' })] })).toBe('http://cdn/a.jpg')
    expect(getThumbnailUrl({ images: [] })).toBeUndefined()
  })
})

describe('isSoldOut', () => {
  it('hết hàng khi mọi biến thể hết hàng hoặc sản phẩm không còn bán', () => {
    expect(isSoldOut(makeProduct({ stockQuantity: 0 }))).toBe(true)
    expect(isSoldOut(makeProduct({ status: 'OUT_OF_STOCK' }))).toBe(true)
    expect(isSoldOut(makeProduct({ stockQuantity: 1 }))).toBe(false)
  })
})

describe('getDefaultVariant', () => {
  it('chọn biến thể mua được đầu tiên; nếu không có thì biến thể đầu tiên; không có biến thể thì undefined', () => {
    const out = makeVariant({ id: 'a', stockQuantity: 0 })
    const ok = makeVariant({ id: 'b', stockQuantity: 3 })
    expect(getDefaultVariant({ variants: [out, ok] })?.id).toBe('b')
    expect(getDefaultVariant({ variants: [out] })?.id).toBe('a')
    expect(getDefaultVariant({ variants: [] })).toBeUndefined()
  })
})

describe('getGalleryImages', () => {
  it('ảnh đại diện trước, rồi ảnh chung, rồi ảnh biến thể; bỏ ảnh trùng URL và ảnh rỗng', () => {
    const images = [
      image('own', { productVariantId: 'v1' }),
      image('shared'),
      image('dup', { secureUrl: 'https://cdn/shared.jpg' }),
      image('thumb', { isThumbnail: true, productVariantId: 'v1' }),
      image('blank', { imageUrl: '', secureUrl: '' }),
    ]
    expect(getGalleryImages({ images }).map((entry) => entry.id)).toEqual(['thumb', 'shared', 'own'])
  })

  it('không có ảnh thì trả mảng rỗng', () => {
    expect(getGalleryImages({ images: [] })).toEqual([])
  })
})
