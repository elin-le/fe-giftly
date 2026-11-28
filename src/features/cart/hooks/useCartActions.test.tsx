import { renderHook } from '@testing-library/react'
import { ApiError } from '@/api/errors'
import { notify } from '@/lib/notify'
import { cartApi } from '../api/cartApi'
import { useCartStore } from '../cartStore'
import { makeCart } from '../testUtils'
import { useCartActions } from './useCartActions'

vi.mock('@/lib/notify', () => ({ notify: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }))

vi.mock('../api/cartApi', () => ({
  cartApi: { get: vi.fn(), addVariant: vi.fn(), setQuantity: vi.fn(), removeItem: vi.fn() },
}))


describe('useCartActions', () => {
  beforeEach(() => {
    Object.values(vi.mocked(cartApi)).forEach((fn) => fn.mockReset())
    useCartStore.getState().reset()
    vi.mocked(notify.success).mockClear()
    vi.mocked(notify.error).mockClear()
  })

  it('thêm sản phẩm thành công: trả về true và báo đã thêm', async () => {
    vi.mocked(cartApi.addVariant).mockResolvedValue(makeCart())
    const { result } = renderHook(() => useCartActions())

    await expect(result.current.addVariant('v1', 'Nến thơm')).resolves.toBe(true)
    expect(notify.success).toHaveBeenCalledWith('Đã thêm "Nến thơm" vào giỏ hàng')
  })

  it('vượt tồn kho: trả về false và hiện đúng thông điệp của server', async () => {
    vi.mocked(cartApi.addVariant).mockRejectedValue(new ApiError('"Nến thơm" chỉ còn 2 sản phẩm', 409))
    const { result } = renderHook(() => useCartActions())

    await expect(result.current.addVariant('v1', 'Nến thơm')).resolves.toBe(false)
    expect(notify.error).toHaveBeenCalledWith('"Nến thơm" chỉ còn 2 sản phẩm')
  })

  it('đổi số lượng thành công thì không làm phiền bằng thông báo', async () => {
    vi.mocked(cartApi.setQuantity).mockResolvedValue(makeCart())
    const { result } = renderHook(() => useCartActions())

    await expect(result.current.setQuantity('ci1', 2)).resolves.toBe(true)
    expect(notify.success).not.toHaveBeenCalled()
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('xoá dòng: báo đã xoá; lỗi mạng: báo lỗi', async () => {
    vi.mocked(cartApi.removeItem).mockResolvedValueOnce(makeCart()).mockRejectedValueOnce(new ApiError('Mất kết nối'))
    const { result } = renderHook(() => useCartActions())

    await result.current.removeItem('ci1')
    await result.current.removeItem('ci1')
    expect(notify.success).toHaveBeenCalledWith('Đã xoá khỏi giỏ hàng')
    expect(notify.error).toHaveBeenCalledWith('Mất kết nối')
  })
})
