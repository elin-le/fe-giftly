import { fireEvent, render, screen } from '@testing-library/react'
import type { Order } from '@/features/orders/types'
import { OrderStatusDialog } from './OrderStatusDialog'

const order: Order = {
  id: 'o1',
  userId: 'u1',
  customer: { id: 'u1', fullName: 'An', email: 'an@example.com' },
  address: { id: 'a1', recipientName: 'An', phone: '0901234567', addressLine: '12 Lê Lợi', ward: null, district: null, city: null, isDefault: true },
  orderNumber: 'GFT-0001',
  subtotal: 100000,
  shippingFee: 0,
  totalAmount: 100000,
  requiredAdvanceAmount: null,
  status: 'PENDING_CONFIRMATION',
  orderedAt: '2026-11-27T00:00:00Z',
  items: [],
  payments: [],
}

describe('OrderStatusDialog', () => {
  it('only offers allowed next states and confirms the selected transition', () => {
    const onConfirm = vi.fn()
    render(<OrderStatusDialog order={order} isSubmitting={false} onClose={vi.fn()} onConfirm={onConfirm} />)

    expect(screen.getByRole('radio', { name: 'Đã xác nhận' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Đã huỷ' })).toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: 'Đang xử lý' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Đã xác nhận' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }))
    expect(onConfirm).toHaveBeenCalledWith(order, 'CONFIRMED')
  })

  it('does not let terminal orders be changed', () => {
    render(<OrderStatusDialog order={{ ...order, status: 'COMPLETED' }} isSubmitting={false} onClose={vi.fn()} onConfirm={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('trạng thái cuối')
    expect(screen.getByRole('button', { name: 'Xác nhận' })).toBeDisabled()
  })
})
