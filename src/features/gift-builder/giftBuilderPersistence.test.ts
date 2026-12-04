import { EMPTY_DRAFT, chooseBox } from './giftBox'
import {
  clearGiftBoxPersistence,
  clearSavedGiftBoxId,
  readGiftBoxDraftCache,
  readSavedGiftBoxId,
  saveGiftBoxDraftCache,
  saveGiftBoxId,
} from './giftBuilderPersistence'
import { entryOf, makeBox } from './testUtils'

describe('giftBuilderPersistence', () => {
  beforeEach(() => localStorage.clear())

  it('lưu bản nháp riêng cho khách và từng tài khoản', () => {
    const guestDraft = chooseBox(EMPTY_DRAFT, entryOf(makeBox()))
    const userDraft = { ...guestDraft, items: [] }

    saveGiftBoxDraftCache(null, guestDraft)
    saveGiftBoxDraftCache('user-1', userDraft)

    expect(readGiftBoxDraftCache(null)).toEqual({ draft: guestDraft, invalid: false })
    expect(readGiftBoxDraftCache('user-1')).toEqual({ draft: userDraft, invalid: false })
    expect(readGiftBoxDraftCache('user-2')).toEqual({ draft: null, invalid: false })
  })

  it('bỏ cache sai cấu trúc và báo để giao diện thông tin cho người dùng', () => {
    localStorage.setItem('giftly:gift-builder:draft:guest', '{"box":"invalid","items":[]}')

    expect(readGiftBoxDraftCache(null)).toEqual({ draft: null, invalid: true })
    expect(localStorage.getItem('giftly:gift-builder:draft:guest')).toBeNull()
  })

  it('lưu và xoá ID cấu hình BE theo tài khoản', () => {
    saveGiftBoxId('user-1', 'config-1')

    expect(readSavedGiftBoxId('user-1')).toBe('config-1')
    expect(readSavedGiftBoxId('user-2')).toBeNull()

    clearSavedGiftBoxId('user-1')
    expect(readSavedGiftBoxId('user-1')).toBeNull()
  })

  it('xóa nháp hiện tại, nháp guest được di trú và ID cấu hình sau khi mua', () => {
    const draft = chooseBox(EMPTY_DRAFT, entryOf(makeBox()))
    saveGiftBoxDraftCache(null, draft)
    saveGiftBoxDraftCache('user-1', draft)
    saveGiftBoxId('user-1', 'config-1')
    saveGiftBoxId('user-2', 'other-config')

    clearGiftBoxPersistence('user-1')

    expect(readGiftBoxDraftCache('user-1')).toEqual({ draft: null, invalid: false })
    expect(readGiftBoxDraftCache(null)).toEqual({ draft: null, invalid: false })
    expect(readSavedGiftBoxId('user-1')).toBeNull()
    expect(readSavedGiftBoxId('user-2')).toBe('other-config')
  })
})
