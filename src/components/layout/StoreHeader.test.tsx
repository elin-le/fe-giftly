import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { entryOf, makeGift } from '@/features/gift-builder/testUtils'
import { useGiftBuilderStore } from '@/features/gift-builder/giftBuilderStore'
import { StoreHeader } from './StoreHeader'

describe('StoreHeader', () => {
  beforeEach(() => useGiftBuilderStore.getState().reset())

  it('chỉ hiện liên kết hộp đang gom khi có bản nháp', () => {
    render(<MemoryRouter><StoreHeader /></MemoryRouter>)

    expect(screen.queryByRole('link', { name: /Xem hộp đang gom/ })).not.toBeInTheDocument()
  })

  it('đưa nút xem hộp đang gom lên header và mở Gift Builder', async () => {
    useGiftBuilderStore.getState().addItem(entryOf(makeGift()))
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/products']}>
        <Routes>
          <Route path="/products" element={<StoreHeader />} />
          <Route path="/builder" element={<p>Gift Builder</p>} />
        </Routes>
      </MemoryRouter>,
    )

    const draftLink = screen.getByRole('link', { name: 'Xem hộp đang gom, 1 món' })
    expect(draftLink).toHaveAttribute('href', '/builder?draft=1')
    await user.click(draftLink)

    expect(await screen.findByText('Gift Builder')).toBeInTheDocument()
  })
})
