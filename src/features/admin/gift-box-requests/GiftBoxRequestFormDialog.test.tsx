import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { AdminCustomer } from '@/features/admin/management/types'
import { adminApi } from '@/features/admin/api/adminApi'
import { productsApi } from '@/features/products/api/productsApi'
import { seedProducts } from '@/test/fixtures/seedData'
import { GiftBoxRequestFormDialog } from './GiftBoxRequestFormDialog'

vi.mock('@/features/admin/api/adminApi', () => ({ adminApi: { customers: vi.fn() } }))
vi.mock('@/features/products/api/productsApi', () => ({ productsApi: { list: vi.fn() } }))

const box = seedProducts.find((product) => product.productType === 'READY_MADE_GIFT_BOX')
const product = seedProducts.find((entry) => entry.productType === 'REGULAR')
const customer: AdminCustomer = {
  id: 'u1', fullName: 'Lan Anh', email: 'lan@example.com', phone: null, status: 'ACTIVE',
  orderCount: 0, totalSpent: 0, lastOrderAt: null,
}

describe('GiftBoxRequestFormDialog', () => {
  beforeEach(() => {
    vi.mocked(adminApi.customers).mockReset().mockResolvedValue([customer])
    vi.mocked(productsApi.list).mockReset().mockResolvedValue(seedProducts)
  })

  it('creates a request using selected customer, box variant and item quantity', async () => {
    if (!box || !product) throw new Error('Seed catalog is missing the required products.')
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<GiftBoxRequestFormDialog open isSaving={false} onSubmit={onSubmit} onClose={vi.fn()} />)

    await user.click(await screen.findByRole('combobox', { name: 'Khách hàng' }))
    await user.click(await screen.findByRole('option', { name: /Lan Anh/ }))
    await user.click(screen.getByRole('combobox', { name: 'Hộp quà' }))
    const boxOptions = await screen.findAllByRole('option', { name: new RegExp(box.name) })
    await user.click(boxOptions[0]!)
    await user.click(screen.getByRole('button', { name: 'Thêm sản phẩm' }))

    const itemSection = screen.getByRole('region', { name: 'Sản phẩm trong hộp' })
    await user.click(within(itemSection).getByRole('combobox', { name: 'Biến thể' }))
    const itemOptions = await screen.findAllByRole('option', { name: new RegExp(product.name) })
    await user.click(itemOptions[0]!)
    await user.click(screen.getByRole('button', { name: 'Lưu yêu cầu' }))

    expect(onSubmit).toHaveBeenCalledWith(
      {
        boxVariantId: box.variants[0]!.id,
        components: [],
        items: [{ productVariantId: product.variants[0]!.id, quantity: 1 }],
      },
      'u1',
    )
  })
})
