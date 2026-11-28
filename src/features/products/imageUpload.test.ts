import { MAX_IMAGE_BYTES, validateImageFile } from './imageUpload'

describe('validateImageFile', () => {
  it('nhận ảnh hợp lệ', () => expect(validateImageFile({ type: 'image/png', size: 1000 })).toBeNull())
  it('từ chối sai loại, rỗng, quá lớn', () => {
    expect(validateImageFile({ type: 'application/pdf', size: 1000 })).toMatch(/Chỉ nhận ảnh/)
    expect(validateImageFile({ type: 'image/png', size: 0 })).toMatch(/trống/)
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 })).toMatch(/quá lớn/)
    expect(validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES })).toBeNull()
  })
})
