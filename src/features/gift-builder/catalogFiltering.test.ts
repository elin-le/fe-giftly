import { entryOf, makeGift } from './testUtils'
import { filterCatalogEntries } from './catalogFiltering'

const candle = entryOf(makeGift({
  id: 'candle',
  name: 'Nến thơm',
  categoryId: 'home',
  variants: [{ ...makeGift().variants[0]!, sku: 'CANDLE-01' }],
}))
const tea = entryOf(makeGift({
  id: 'tea',
  name: 'Trà hoa',
  categoryId: 'food',
}))

describe('filterCatalogEntries', () => {
  it('tìm không phân biệt dấu theo tên, nhãn biến thể hoặc SKU', () => {
    expect(filterCatalogEntries([candle, tea], 'nen thom')).toEqual([candle])
    expect(filterCatalogEntries([candle, tea], 'candle-01')).toEqual([candle])
  })

  it('lọc theo danh mục, kết hợp được với tìm kiếm và bỏ qua khoảng trắng', () => {
    expect(filterCatalogEntries([candle, tea], '  ', 'food')).toEqual([tea])
    expect(filterCatalogEntries([candle, tea], 'hoa', 'food')).toEqual([tea])
    expect(filterCatalogEntries([candle, tea], 'khong co')).toEqual([])
  })
})
