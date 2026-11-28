import { describe, expect, it } from 'vitest'
import { mapProduct } from './productMapper'

describe('mapProduct', () => {
  it('giữ kích thước và khối lượng biến thể BE trả về để form sửa không xoá dữ liệu', () => {
    const mapped = mapProduct({
      id: 'p1',
      name: 'Sản phẩm',
      productType: 'REGULAR',
      status: 'AVAILABLE',
      variants: [{
        id: 'v1',
        sku: 'SKU-1',
        price: 100000,
        stockQuantity: 5,
        status: 'AVAILABLE',
        length: 10,
        width: 20,
        height: 30,
        dimensionUnit: 'cm',
        weight: 500,
        weightUnit: 'g',
      }],
    })

    expect(mapped.variants[0]).toMatchObject({
      dimensions: { length: 10, width: 20, height: 30, unit: 'CM' },
      weight: { value: 500, unit: 'G' },
    })
  })

  it('không dựng kích thước không đầy đủ hoặc có đơn vị không hỗ trợ', () => {
    const mapped = mapProduct({
      id: 'p1',
      name: 'Sản phẩm',
      productType: 'REGULAR',
      status: 'AVAILABLE',
      variants: [{
        id: 'v1',
        sku: 'SKU-1',
        price: 100000,
        stockQuantity: 5,
        status: 'AVAILABLE',
        length: 10,
        dimensionUnit: 'unknown',
        weight: 500,
        weightUnit: 'g',
      }],
    })

    expect(mapped.variants[0]).toMatchObject({ dimensions: null, weight: { value: 500, unit: 'G' } })
  })
})
