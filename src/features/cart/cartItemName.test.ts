import { getCartItemName } from './cartItemName'
import { makeVariantItem } from './testUtils'

describe('getCartItemName', () => {
  it('sản phẩm không có tuỳ chọn: tên sản phẩm', () => {
    expect(getCartItemName(makeVariantItem())).toBe('Nến thơm Hoa Nhài')
  })

  it('biến thể: kèm nhãn tuỳ chọn', () => {
    const item = makeVariantItem()
    item.variant.optionLabel = '200g'
    expect(getCartItemName(item)).toBe('Nến thơm Hoa Nhài (200g)')
  })
})
