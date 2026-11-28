import { renderHook } from '@testing-library/react'
import { notify } from '@/lib/notify'
import { useNotice } from './useNotice'

vi.mock('@/lib/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }))

describe('useNotice', () => {
  it('success và error chuyển tới thông báo dùng chung', () => {
    const { result } = renderHook(() => useNotice())
    result.current.success('Xong')
    result.current.error('Lỗi')
    expect(notify.success).toHaveBeenCalledWith('Xong')
    expect(notify.error).toHaveBeenCalledWith('Lỗi')
  })

  it('giữ tham chiếu ổn định giữa các lần render', () => {
    const { result, rerender } = renderHook(() => useNotice())
    const first = result.current
    rerender()
    expect(result.current).toBe(first)
  })
})
