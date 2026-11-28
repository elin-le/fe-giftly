import { render, screen } from '@testing-library/react'
import { makeProduct, makeVariant } from '../testUtils'
import { VariantSpecs } from './VariantSpecs'

describe('VariantSpecs', () => {
  it('hiển thị đầy đủ thông tin của biến thể được chọn', () => {
    const variant = makeVariant({
      sku: 'BOX-RED',
      price: 250000,
      stockQuantity: 4,
      status: 'AVAILABLE',
      dimensions: { length: 20, width: 15, height: 10, unit: 'CM' },
      weight: { value: 500, unit: 'G' },
      optionValueIds: ['red'],
      policy: { isPerishable: true, shelfLifeHours: 48, returnPolicy: 'NO_RETURN', advancePaymentPercent: 50 },
      giftBoxDetail: {
        inner: { length: 18, width: 13, height: 8, unit: 'CM' },
        maxWeight: { value: 2, unit: 'KG' },
      },
    })
    const product = makeProduct({
      productType: 'READY_MADE_GIFT_BOX',
      options: [{ id: 'color', name: 'Màu', displayOrder: 0, values: [{ id: 'red', value: 'Đỏ', colorHex: null, priceAdjustment: 0 }] }],
      variants: [variant],
    })

    render(<VariantSpecs product={product} variant={variant} />)

    expect(screen.getByText('BOX-RED')).toBeInTheDocument()
    expect(screen.getByText('Đỏ')).toBeInTheDocument()
    expect(screen.getByText(/250\.000/)).toBeInTheDocument()
    expect(screen.getByText('4')).toBeInTheDocument()
    expect(screen.getByText('Đang bán')).toBeInTheDocument()
    expect(screen.getByText('20 × 15 × 10 cm')).toBeInTheDocument()
    expect(screen.getByText('500 g')).toBeInTheDocument()
    expect(screen.getByText('18 × 13 × 8 cm')).toBeInTheDocument()
    expect(screen.getByText('2 kg')).toBeInTheDocument()
    expect(screen.getByText('48 giờ')).toBeInTheDocument()
    expect(screen.getByText('Không đổi trả')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
  })

  it('hiển thị trường nullable khi BE chưa trả dữ liệu', () => {
    const variant = makeVariant()
    const product = makeProduct({ variants: [variant] })

    render(<VariantSpecs product={product} variant={variant} />)

    expect(screen.getAllByText('Chưa cập nhật')).toHaveLength(2)
    expect(screen.getAllByText('Không áp dụng')).toHaveLength(4)
  })
})
