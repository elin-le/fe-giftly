import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { makeVariant } from '../testUtils'
import { VariantPicker } from './VariantPicker'

const variants = [
  makeVariant({ id: 'a', sku: 'CANDLE-100', price: 120000, stockQuantity: 4 }),
  makeVariant({ id: 'b', sku: 'CANDLE-200', price: 180000, stockQuantity: 0 }),
]

describe('VariantPicker', () => {
  it('liệt kê đủ mọi biến thể với giá và tồn kho, đánh dấu biến thể đang chọn', () => {
    render(<VariantPicker product={{ options: [], variants }} selectedId="a" onSelect={vi.fn()} />)
    expect(screen.getAllByRole('radio')).toHaveLength(2)
    expect(screen.getByRole('radio', { name: /CANDLE-100/ })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: /CANDLE-100/ })).toHaveTextContent('Còn 4')
    expect(screen.getByRole('radio', { name: /CANDLE-200/ })).toHaveTextContent('Hết hàng')
  })

  it('gọi onSelect với id biến thể được bấm, kể cả biến thể hết hàng', async () => {
    const onSelect = vi.fn()
    render(<VariantPicker product={{ options: [], variants }} selectedId="a" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('radio', { name: /CANDLE-200/ }))
    expect(onSelect).toHaveBeenCalledWith('b')
  })

  it('dùng giá trị tuỳ chọn làm nhãn khi biến thể có', () => {
    const options = [{ id: 'o', name: 'Màu', displayOrder: 0, values: [{ id: 'ov', value: 'Hồng', colorHex: null, priceAdjustment: 0 }] }]
    render(<VariantPicker product={{ options, variants: [makeVariant({ id: 'a', sku: 'X', optionValueIds: ['ov'] })] }} selectedId="a" onSelect={vi.fn()} />)
    expect(screen.getByRole('radio', { name: /Hồng/ })).toBeInTheDocument()
  })
})
