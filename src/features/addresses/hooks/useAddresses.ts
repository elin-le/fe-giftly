import { useAsync } from '@/lib/useAsync'
import { addressesApi } from '../api/addressesApi'

export const useAddresses = (enabled = true) => useAsync(() => (enabled ? addressesApi.list() : Promise.resolve([])), [enabled])
