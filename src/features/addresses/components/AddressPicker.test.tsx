import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddressPicker } from './AddressPicker'

const addresses = [
  { id: 'a1', recipientName: 'Nguyễn An', phone: '0901234567', addressLine: '12 Lê Lợi', ward: null, district: 'Quận 1', city: 'TP.HCM', isDefault: true },
  { id: 'a2', recipientName: 'Trần Bình', phone: '0909876543', addressLine: '5 Nguyễn Huệ', ward: null, district: null, city: null, isDefault: false },
]

describe('AddressPicker', () => {
  it('lets the customer select a saved delivery address', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(<AddressPicker addresses={addresses} selectedId="a1" onSelect={onSelect} onCreated={vi.fn()} />)

    await user.click(screen.getByRole('radio', { name: /Trần Bình/ }))
    expect(onSelect).toHaveBeenCalledWith('a2')
  })
})
