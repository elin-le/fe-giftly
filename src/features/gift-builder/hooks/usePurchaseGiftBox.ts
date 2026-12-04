import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toApiError } from '@/api/errors'
import { useAuthGate } from '@/features/auth/hooks/useAuthGate'
import { useAddresses } from '@/features/addresses/hooks/useAddresses'
import type { Address } from '@/features/addresses/types'
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore'
import { notify } from '@/lib/notify'
import { getVisitorId } from '@/lib/visitor'
import { giftBoxApi } from '../api/giftBoxApi'
import { useGiftBuilderStore } from '../giftBuilderStore'
import { useGiftBuilderActions } from '../GiftBuilderActionsContext'
import { toPayload } from '../giftBox'

export function usePurchaseGiftBox() {
  const { clearAfterPurchase } = useGiftBuilderActions()
  const navigate = useNavigate()
  const requireAuth = useAuthGate()
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const addressQuery = useAddresses(isAuthenticated)
  const [createdAddresses, setCreatedAddresses] = useState<Address[]>([])
  const [pickedAddressId, setPickedAddressId] = useState<string | null>(null)
  const [savedConfig, setSavedConfig] = useState<{ id: string; signature: string } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addresses = [...(addressQuery.data ?? []).filter((address) => !createdAddresses.some((created) => created.id === address.id)), ...createdAddresses]
  const defaultAddressId = addresses.find((address) => address.isDefault)?.id ?? addresses[0]?.id ?? null
  const selectedAddressId = addresses.some((address) => address.id === pickedAddressId) ? pickedAddressId : defaultAddressId
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId) ?? null

  const addAddress = (address: Address) => {
    setCreatedAddresses((list) => [...list, address])
    setPickedAddressId(address.id)
  }

  const submit = () =>
    requireAuth('Vui lòng đăng nhập để đặt mua hộp quà tùy chỉnh.', () => {
      const { draft } = useGiftBuilderStore.getState()
      const payload = toPayload(draft)
      if (!payload || !selectedAddress || isSubmitting) return

      const addressId = selectedAddress.id
      const signature = JSON.stringify(payload)
      setIsSubmitting(true)
      setError(null)

      const purchase = async () => {
        const config = savedConfig?.signature === signature ? savedConfig : await giftBoxApi.create(payload)
        if (savedConfig?.signature !== signature) setSavedConfig({ id: config.id, signature })
        const order = await giftBoxApi.purchase(config.id, addressId, getVisitorId())
        await clearAfterPurchase()
        setSavedConfig(null)
        notify.success(`Đã tạo đơn hàng ${order.orderNumber}`)
        navigate('/orders', { state: { createdOrderId: order.id } })
      }

      void purchase()
        .catch((cause: unknown) => setError(toApiError(cause).message))
        .finally(() => setIsSubmitting(false))
    })

  return {
    isAuthenticated,
    addresses,
    selectedAddressId,
    selectAddress: setPickedAddressId,
    addAddress,
    addressesLoading: addressQuery.isLoading,
    addressesError: addressQuery.error,
    reloadAddresses: addressQuery.reload,
    isSubmitting,
    error,
    submit,
  }
}
