import type { Address } from './types'

/** "12 Lê Lợi, Bến Nghé, Quận 1, TP. Hồ Chí Minh" — bỏ qua phần trống. */
export const formatAddress = (address: Pick<Address, 'addressLine' | 'ward' | 'district' | 'city' | 'provinceName' | 'communeName'>): string =>
  [address.addressLine, address.communeName ?? address.ward, address.district, address.provinceName ?? address.city].filter(Boolean).join(', ')
