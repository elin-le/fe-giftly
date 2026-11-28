import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resolveProducts } from '@/test/fixtures/catalog'
import { PRODUCT_IDS, seedCategories } from '@/test/fixtures/seedData'
import type { Product, ProductInput } from '@/features/products/types'
import { uploadsApi } from '@/features/products/api/uploadsApi'
import { notify } from '@/lib/notify'
import { ProductFormDialog } from './ProductFormDialog'

vi.mock('@/features/products/api/uploadsApi', () => ({ uploadsApi: { image: vi.fn() } }))
vi.mock('@/lib/notify', () => ({ notify: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() } }))

const products = resolveProducts()
const categories = seedCategories
const find = (id: string): Product => products.find((p) => p.id === id)!

function setup(product?: Product) {
  const onSubmit = vi.fn<(input: ProductInput) => void>()
  const onClose = vi.fn()
  const user = userEvent.setup()
  render(<ProductFormDialog open product={product} categories={categories} products={products} isSaving={false} onSubmit={onSubmit} onClose={onClose} />)
  return { user, onSubmit, onClose }
}

describe('ProductFormDialog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sửa giá của biến thể và gửi payload đầy đủ giữ nguyên id, chính sách, tuỳ chọn', async () => {
    const candle = find(PRODUCT_IDS.candle)
    const { user, onSubmit } = setup(candle)
    await user.click(screen.getAllByRole('button', { name: /CANDLE-100/ })[0]!)
    const price = screen.getAllByLabelText('Giá (₫)')[0]!
    await user.clear(price)
    await user.type(price, '199000')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
    const input = onSubmit.mock.calls[0]![0]
    expect(input.variants).toHaveLength(2)
    expect(input.variants[0]).toMatchObject({ id: candle.variants[0]!.id, price: 199000, optionValueIds: candle.variants[0]!.optionValueIds })
    expect(input.options).toHaveLength(1)
    expect(input.isCustomBoxEligible).toBe(true)
  })

  it('thiếu thông tin: không gửi, liệt kê từng mục còn thiếu và báo bằng thông báo', async () => {
    const { user, onSubmit } = setup()
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(onSubmit).not.toHaveBeenCalled()
    const summary = await screen.findByRole('alert')
    expect(within(summary).getByText('Tên sản phẩm')).toBeInTheDocument()
    expect(within(summary).getByText('Danh mục')).toBeInTheDocument()
    expect(within(summary).getByText(/Biến thể 1 › SKU/)).toBeInTheDocument()
    expect(notify.error).toHaveBeenCalledWith(expect.stringContaining('còn'), expect.objectContaining({ description: expect.stringContaining('Tên sản phẩm') }))
  })

  it('chỉ có một hộp thoại, không còn tab', () => {
    setup()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent).slice(0, 4)).toEqual(['1. Thông tin chung', '2. Ảnh sản phẩm', '3. Tuỳ chọn (màu, kích cỡ…)', '4. Biến thể (SKU, giá, tồn kho)'])
  })

  it('thêm tuỳ chọn Màu kèm điều chỉnh giá, gán cho biến thể và gửi optionValueIds', async () => {
    const { user, onSubmit } = setup()
    await user.type(screen.getByLabelText('Tên sản phẩm'), 'Gấu bông')
    await user.click(screen.getByRole('combobox', { name: 'Danh mục' }))
    await user.click(await screen.findByRole('option', { name: 'Quà tặng & phụ kiện' }))
    await user.click(screen.getByRole('button', { name: 'Thêm tuỳ chọn' }))
    await user.type(screen.getByLabelText('Tên tuỳ chọn'), 'Màu')
    await user.type(screen.getByLabelText('Giá trị'), 'Hồng')
    await user.type(screen.getByLabelText('Điều chỉnh giá (₫)'), '-3000')
    await user.type(screen.getByLabelText('SKU'), 'TED-PINK')
    await user.type(screen.getByLabelText('Giá (₫)'), '250000')
    await user.click(screen.getByRole('combobox', { name: 'Màu' }))
    await user.click(await screen.findByRole('option', { name: 'Hồng' }))
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    const input = onSubmit.mock.calls[0]![0]
    expect(input.options[0]).toMatchObject({ name: 'Màu', values: [{ value: 'Hồng', colorHex: null, priceAdjustment: -3000 }] })
    expect(input.variants[0]!.optionValueIds).toEqual([input.options[0]!.values[0]!.id])
  })

  it('điều chỉnh giá không phải số: không gửi và báo lỗi', async () => {
    const { user, onSubmit } = setup()
    await user.click(screen.getByRole('button', { name: 'Thêm tuỳ chọn' }))
    await user.type(screen.getByLabelText('Điều chỉnh giá (₫)'), 'abc')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(onSubmit).not.toHaveBeenCalled()
    expect(await screen.findByText('Điều chỉnh giá phải là số (có thể âm)')).toBeInTheDocument()
  })

  it('sửa sản phẩm: ô giá của biến thể là giá gốc, không phải giá cuối đã cộng điều chỉnh', async () => {
    const candle = find(PRODUCT_IDS.candle)
    const withFinal = { ...candle, variants: candle.variants.map((v) => ({ ...v, basePrice: 100000, price: 130000 })) }
    const { user } = setup(withFinal)
    await user.click(screen.getAllByRole('button', { name: /CANDLE-100/ })[0]!)
    expect(screen.getAllByLabelText('Giá (₫)')[0]).toHaveValue(100000)
  })

  it('hàng dễ hỏng cần không đổi trả và cọc ≥ 50%: báo lỗi trong thẻ Biến thể', async () => {
    const { user, onSubmit } = setup(find(PRODUCT_IDS.tea))
    await user.click(await screen.findByRole('switch', { name: 'Hàng dễ hỏng' }))
    await user.click(screen.getByRole('button', { name: 'Lưu' }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(await screen.findByText('Hàng dễ hỏng phải không đổi trả')).toBeInTheDocument()
    expect(screen.getByText('Hàng dễ hỏng cần đặt cọc tối thiểu 50%')).toBeInTheDocument()
  })

  it('set quà: hiện thành phần và nhóm tuỳ chọn của biến thể; hộp quà hiện lòng hộp', async () => {
    setup(find(PRODUCT_IDS.setBirthdaySage))
    expect(screen.getByText('Thành phần cố định (đã gồm trong giá set)')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Giấy gói')).toBeInTheDocument()
  })

  it('hộp quà hiện ô lòng hộp và tải trọng', async () => {
    setup(find(PRODUCT_IDS.boxWood))
    const section = screen.getByText(/Lòng hộp và tải trọng/).parentElement!
    expect(within(section).getByLabelText('Tải trọng tối đa')).toHaveValue(4)
  })

  it('ảnh: không có ô nhập đường dẫn, chỉ có nút tải từ thiết bị', () => {
    setup(find(PRODUCT_IDS.tea))
    expect(screen.queryByLabelText('Đường dẫn ảnh')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Thêm ảnh' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tải ảnh từ thiết bị' })).toBeInTheDocument()
  })

  it('đóng hộp thoại bằng nút Huỷ', async () => {
    const { user, onClose } = setup()
    await user.click(screen.getByRole('button', { name: 'Huỷ' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('ảnh: tải lên Cloudinary rồi gửi publicId + secureUrl; tệp sai loại bị báo lỗi và không tải lên', async () => {
    vi.mocked(uploadsApi.image).mockResolvedValue({ imageUrl: 'http://res.cloudinary.com/x/tea.png', secureUrl: 'https://res.cloudinary.com/x/tea.png', publicId: 'giftly/products/tea' })
    const { user, onSubmit } = setup(find(PRODUCT_IDS.tea))
    const input = screen.getByLabelText('Chọn ảnh từ thiết bị')
    const rawUser = userEvent.setup({ applyAccept: false })
    await rawUser.upload(input, new File(['x'], 'doc.pdf', { type: 'application/pdf' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Không dùng được doc.pdf', expect.objectContaining({ description: expect.stringContaining('Chỉ nhận ảnh') })))
    expect(uploadsApi.image).not.toHaveBeenCalled()

    await user.upload(input, new File([new Uint8Array(4)], 'tea.png', { type: 'image/png' }))
    await waitFor(() => expect(notify.success).toHaveBeenCalledWith('Đã tải lên 1 ảnh'))
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(onSubmit.mock.calls[0]![0].images).toContainEqual(expect.objectContaining({ secureUrl: 'https://res.cloudinary.com/x/tea.png', publicId: 'giftly/products/tea' }))
  })

  it('ảnh: Cloudinary lỗi thì báo lỗi và không thêm dòng ảnh', async () => {
    vi.mocked(uploadsApi.image).mockRejectedValue(new Error('Không kết nối được Cloudinary.'))
    const { user } = setup()
    await user.upload(screen.getByLabelText('Chọn ảnh từ thiết bị'), new File([new Uint8Array(4)], 'a.png', { type: 'image/png' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Tải a.png lên thất bại', expect.objectContaining({ description: expect.stringContaining('Cloudinary') })))
    expect(screen.queryByRole('radio', { name: 'Ảnh đại diện' })).not.toBeInTheDocument()
  })
})
