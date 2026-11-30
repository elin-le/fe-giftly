import { apiClient } from '@/api/client'
import { ensureArray } from '@/api/ensureArray'
import type { Address, AddressInput, Commune, Province } from '../types'

export const addressesApi = {
  list: () => apiClient.get<unknown>('/addresses').then((res) => ensureArray<Address>(res.data)),
  create: (input: AddressInput) => apiClient.post<Address>('/addresses', input).then((res) => res.data),
  update: (id: string, input: Omit<AddressInput, 'isDefault'>) =>
    apiClient.put<Address>(`/addresses/${id}`, input).then((res) => res.data),
  setDefault: (id: string) => apiClient.put<Address>(`/addresses/${id}/set-default`).then((res) => res.data),
  remove: (id: string) => apiClient.delete(`/addresses/${id}`).then(() => undefined),
  provinces: () => apiClient.get<unknown>('/locations/provinces').then((res) => ensureArray<Province>(res.data)),
  communes: (provinceCode: string) =>
    apiClient.get<unknown>(`/locations/provinces/${provinceCode}/communes`).then((res) => ensureArray<Commune>(res.data)),
}
