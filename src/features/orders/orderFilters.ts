import type { CustomerOrderFilters } from './types'

export interface OrderFilterValues {
  keyword: string
  fromDate: string
  toDate: string
  minAmount: string
  maxAmount: string
}

export type OrderFilterResult =
  | { ok: true; query: CustomerOrderFilters }
  | { ok: false; error: string }

const isValidDate = (value: string): boolean => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return month >= 1 && month <= 12 && day >= 1 && day <= (daysInMonth[month - 1] ?? 0)
}

const parseAmount = (value: string): number | null | undefined => {
  if (value.trim() === '') return undefined
  const amount = Number(value)
  return Number.isSafeInteger(amount) && amount >= 0 ? amount : null
}

export function parseOrderFilters(values: OrderFilterValues): OrderFilterResult {
  const keyword = values.keyword.trim()
  const { fromDate, toDate } = values

  if ((fromDate && !isValidDate(fromDate)) || (toDate && !isValidDate(toDate))) {
    return { ok: false, error: 'Ngày lọc không hợp lệ.' }
  }
  if (fromDate && toDate && fromDate > toDate) {
    return { ok: false, error: 'Khoảng ngày không hợp lệ.' }
  }

  const minAmount = parseAmount(values.minAmount)
  const maxAmount = parseAmount(values.maxAmount)
  if (minAmount === null || maxAmount === null) {
    return { ok: false, error: 'Tổng tiền phải là số không âm hợp lệ.' }
  }
  if (minAmount !== undefined && maxAmount !== undefined && minAmount > maxAmount) {
    return { ok: false, error: 'Khoảng tổng tiền không hợp lệ.' }
  }

  return {
    ok: true,
    query: {
      ...(keyword && { keyword }),
      ...(fromDate && { fromDate }),
      ...(toDate && { toDate }),
      ...(minAmount !== undefined && { minAmount }),
      ...(maxAmount !== undefined && { maxAmount }),
    },
  }
}
