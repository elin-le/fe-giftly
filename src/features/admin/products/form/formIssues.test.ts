import { collectFormIssues } from './formIssues'

describe('collectFormIssues', () => {
  it('trả rỗng khi không có lỗi', () => expect(collectFormIssues({})).toEqual([]))

  it('liệt kê lỗi trường chung với nhãn tiếng Việt', () => {
    const issues = collectFormIssues({ name: { type: 'too_small', message: 'Tên sản phẩm tối thiểu 2 ký tự' }, categoryId: { type: 'x', message: 'Vui lòng chọn danh mục' } })
    expect(issues).toEqual([
      { path: 'name', section: 'general', label: 'Tên sản phẩm', message: 'Tên sản phẩm tối thiểu 2 ký tự' },
      { path: 'categoryId', section: 'general', label: 'Danh mục', message: 'Vui lòng chọn danh mục' },
    ])
  })

  it('đánh số biến thể từ 1 và gắn đúng mục', () => {
    const issues = collectFormIssues({ variants: [undefined, { price: { type: 'x', message: 'Giá phải là số' }, sku: { type: 'x', message: 'SKU không được để trống' } }] } as never)
    expect(issues.map((i) => [i.label, i.section])).toEqual([['Biến thể 2 › Giá', 'variants'], ['Biến thể 2 › SKU', 'variants']])
  })

  it('lỗi ở chính mảng (vd. thiếu biến thể) cũng được báo', () => {
    expect(collectFormIssues({ variants: { message: 'Sản phẩm cần ít nhất một biến thể', type: 'x' } } as never)).toMatchObject([{ section: 'variants', label: 'Biến thể' }])
  })

  it('gộp lỗi trùng của một ảnh (thiếu publicId và secureUrl)', () => {
    const e = { images: [{ secureUrl: { type: 'x', message: 'Ảnh chưa được tải lên Cloudinary' }, publicId: { type: 'x', message: 'Ảnh chưa được tải lên Cloudinary' } }] } as never
    expect(collectFormIssues(e)).toHaveLength(1)
  })
})
