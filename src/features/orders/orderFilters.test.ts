import { describe, expect, it } from 'vitest'
import { parseOrderFilters } from './orderFilters'

describe('parseOrderFilters', () => {
  it('trims the keyword and omits blank filters', () => {
    expect(parseOrderFilters({
      keyword: '  Nến thơm  ',
      fromDate: '',
      toDate: '',
      minAmount: '',
      maxAmount: '',
    })).toEqual({ ok: true, query: { keyword: 'Nến thơm' } })
  })

  it('rejects invalid calendar dates and reversed date ranges', () => {
    expect(parseOrderFilters({
      keyword: '',
      fromDate: '2026-02-30',
      toDate: '',
      minAmount: '',
      maxAmount: '',
    })).toEqual({ ok: false, error: 'Ngày lọc không hợp lệ.' })

    expect(parseOrderFilters({
      keyword: '',
      fromDate: '2026-11-30',
      toDate: '2026-11-01',
      minAmount: '',
      maxAmount: '',
    })).toEqual({ ok: false, error: 'Khoảng ngày không hợp lệ.' })
  })

  it('accepts zero amounts but rejects negative, non-finite, and reversed amounts', () => {
    expect(parseOrderFilters({
      keyword: '',
      fromDate: '',
      toDate: '',
      minAmount: '0',
      maxAmount: '0',
    })).toEqual({ ok: true, query: { minAmount: 0, maxAmount: 0 } })

    for (const { minAmount, maxAmount } of [
      { minAmount: '-1', maxAmount: '' },
      { minAmount: 'Infinity', maxAmount: '' },
      { minAmount: '10.5', maxAmount: '' },
      { minAmount: '500', maxAmount: '100' },
    ]) {
      expect(parseOrderFilters({
        keyword: '',
        fromDate: '',
        toDate: '',
        minAmount,
        maxAmount,
      })).toMatchObject({ ok: false })
    }
  })
})
