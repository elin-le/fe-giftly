import { getCatalogPage, getCatalogPageCount } from './catalogPagination'

describe('phân trang danh mục Gift Builder', () => {
  it('tính trang cuối chính xác và không bỏ sót lựa chọn', () => {
    const entries = Array.from({ length: 13 }, (_, index) => `Món ${index + 1}`)

    expect(getCatalogPageCount(entries.length)).toBe(2)
    expect(getCatalogPage(entries, 0)).toHaveLength(12)
    expect(getCatalogPage(entries, 1)).toEqual(['Món 13'])
  })

  it('trả danh sách rỗng an toàn khi catalog không có lựa chọn', () => {
    expect(getCatalogPageCount(0)).toBe(0)
    expect(getCatalogPage([], 0)).toEqual([])
  })
})
