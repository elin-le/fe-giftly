export interface Address {
  id: string
  recipientName: string
  phone: string
  addressLine: string
  ward: string | null
  district: string | null
  city: string | null
  isDefault: boolean
  provinceCode?: string | null
  provinceName?: string | null
  communeCode?: string | null
  communeName?: string | null
}

export interface Province {
  code: string
  name: string
  fullName: string
  type: string
  communeCount: number
}

export interface Commune {
  code: string
  name: string
  type: string
  provinceCode: string
  provinceName: string
  postalCode: string | null
}

export interface AddressInput {
  recipientName: string
  phone: string
  addressLine: string
  provinceCode: string
  communeCode: string
  isDefault?: boolean
}
