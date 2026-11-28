import { countPending, formatOverflow, formatVolumeUsed, getZaloLink } from './requestRules'
import type { GiftBoxRequest } from '@/features/gift-builder/types'

describe('requestRules', () => {
  it('formatOverflow', () => {
    expect(formatOverflow(0)).toBe('—')
    expect(formatOverflow(15)).toBe('+15%')
  })
  it('formatVolumeUsed', () => {
    expect(formatVolumeUsed(null)).toBe('—')
    expect(formatVolumeUsed(72.5)).toBe('72,5%')
  })
  it('getZaloLink', () => {
    expect(getZaloLink('090 123 4567')).toBe('https://zalo.me/0901234567')
    expect(getZaloLink(null)).toBeNull()
    expect(getZaloLink('12')).toBeNull()
  })
  it('countPending chỉ đếm PENDING', () => {
    const r = (reviewStatus: string) => ({ view: { reviewStatus } }) as unknown as GiftBoxRequest
    expect(countPending([r('PENDING'), r('APPROVED'), r('PENDING'), r('REJECTED')])).toBe(2)
  })
})
