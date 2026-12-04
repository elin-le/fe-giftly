import { fitsInsideBox, formatDimensions, formatWeight, toGrams } from './fit'

describe('đổi đơn vị', () => {
  it('khối lượng về gram', () => {
    expect(toGrams({ value: 1.5, unit: 'KG' })).toBe(1500)
    expect(toGrams({ value: 80, unit: 'G' })).toBe(80)
  })
})

describe('fitsInsideBox', () => {
  it('accepts rotation and converts dimensions to the same unit', () => {
    expect(fitsInsideBox(
      { length: 10, width: 20, height: 9, unit: 'CM' },
      { length: 22, width: 22, height: 10, unit: 'CM' },
    )).toBe(true)
    expect(fitsInsideBox(
      { length: 200, width: 100, height: 90, unit: 'MM' },
      { length: 22, width: 22, height: 10, unit: 'CM' },
    )).toBe(true)
  })

  it('rejects items that cannot fit in any orientation or contain invalid dimensions', () => {
    expect(fitsInsideBox(
      { length: 30, width: 30, height: 30, unit: 'CM' },
      { length: 22, width: 22, height: 10, unit: 'CM' },
    )).toBe(false)
    expect(fitsInsideBox(
      { length: Number.NaN, width: 1, height: 1, unit: 'CM' },
      { length: 22, width: 22, height: 10, unit: 'CM' },
    )).toBe(false)
  })
})

describe('định dạng', () => {
  it('kích thước và khối lượng', () => {
    expect(formatDimensions({ length: 22, width: 22, height: 10, unit: 'CM' })).toBe('22 × 22 × 10 cm')
    expect(formatWeight({ value: 2.5, unit: 'KG' })).toMatch(/2,5 kg/)
    expect(formatWeight({ value: 300, unit: 'G' })).toBe('300 g')
  })
})
