import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ordersApi } from '@/features/orders/api/ordersApi'
import { seedOrders } from '@/test/fixtures/seedData'
import { ORDER_REOPEN_KEY } from './OrderDetailDialog'
import { AdminOrdersPage } from './AdminOrdersPage'

describe('AdminOrdersPage', () => {
  beforeEach(() => {
    sessionStorage.setItem(ORDER_REOPEN_KEY, seedOrders[0]!.id)
    vi.spyOn(ordersApi, 'list').mockResolvedValue([seedOrders[0]!])
  })

  afterEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  it('reopens the order detail after returning from a product page', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Đơn hàng GFT-0001')).toBeInTheDocument()
    expect(sessionStorage.getItem(ORDER_REOPEN_KEY)).toBeNull()
  })
})
