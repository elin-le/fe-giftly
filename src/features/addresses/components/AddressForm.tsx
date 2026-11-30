import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toApiError } from '@/api/errors'
import { Button } from '@/components/ui/button'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { addressesApi } from '../api/addressesApi'
import { addressSchema, toAddressInput, type AddressFormOutput, type AddressFormValues } from '../addressSchema'
import type { Address } from '../types'
import type { Commune, Province } from '../types'

interface AddressFormProps {
  /** Địa chỉ đầu tiên của người dùng luôn là mặc định. */
  isFirstAddress: boolean
  onCreated: (address: Address) => void
  onCancel?: () => void
}

export function AddressForm({ isFirstAddress, onCreated, onCancel }: AddressFormProps) {
  const [serverError, setServerError] = useState<string | null>(null)
  const [provinces, setProvinces] = useState<Province[]>([])
  const [communes, setCommunes] = useState<Commune[]>([])
  const [communeSearch, setCommuneSearch] = useState('')
  const [provinceSearch, setProvinceSearch] = useState('')
  const [locationError, setLocationError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormValues, unknown, AddressFormOutput>({
    resolver: zodResolver(addressSchema),
    defaultValues: { recipientName: '', phone: '', addressLine: '', provinceCode: '', communeCode: '', isDefault: isFirstAddress },
  })
  const provinceCode = watch('provinceCode')

  useEffect(() => {
    void addressesApi.provinces().then(setProvinces).catch((error) => setLocationError(toApiError(error).message))
  }, [])

  useEffect(() => {
    if (!provinceCode) {
      setCommunes([])
      resetField('communeCode')
      return
    }
    setLocationError(null)
    void addressesApi.communes(provinceCode)
      .then(setCommunes)
      .catch((error) => setLocationError(toApiError(error).message))
  }, [provinceCode, resetField])

  const filteredProvinces = useMemo(
    () => provinces.filter((province) => province.fullName.toLocaleLowerCase('vi').includes(provinceSearch.trim().toLocaleLowerCase('vi'))),
    [provinces, provinceSearch],
  )
  const filteredCommunes = useMemo(
    () => communes.filter((commune) => commune.name.toLocaleLowerCase('vi').includes(communeSearch.trim().toLocaleLowerCase('vi'))),
    [communes, communeSearch],
  )

  const selectProvince = (name: string) => {
    setProvinceSearch(name)
    const province = provinces.find((item) => item.fullName === name || item.name === name)
    setValue('provinceCode', province?.code ?? '', { shouldValidate: true })
    setValue('communeCode', '')
    setCommuneSearch('')
  }

  const selectCommune = (name: string) => {
    setCommuneSearch(name)
    const commune = communes.find((item) => item.name === name)
    setValue('communeCode', commune?.code ?? '', { shouldValidate: true })
  }

  const submit = async (values: AddressFormOutput) => {
    setServerError(null)
    try {
      onCreated(await addressesApi.create(toAddressInput(values)))
    } catch (error) {
      setServerError(toApiError(error).message)
    }
  }

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(submit)(event)} aria-label="Thêm địa chỉ mới" className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="recipientName" label="Người nhận" required error={errors.recipientName?.message}>
          <Input id="recipientName" autoComplete="name" {...register('recipientName')} />
        </FormField>
        <FormField id="phone" label="Số điện thoại" required error={errors.phone?.message}>
          <Input id="phone" type="tel" inputMode="tel" autoComplete="tel" {...register('phone')} />
        </FormField>
      </div>
      <FormField id="addressLine" label="Số nhà, tên đường" required error={errors.addressLine?.message}>
        <Input id="addressLine" autoComplete="street-address" {...register('addressLine')} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="provinceCode" label="Tỉnh/thành phố" required error={errors.provinceCode?.message}>
          <div>
            <Input
              id="provinceCode"
              list="giftly-provinces"
              value={provinceSearch}
              placeholder="Tìm tỉnh/thành..."
              onChange={(event) => selectProvince(event.target.value)}
            />
            <datalist id="giftly-provinces">
              {filteredProvinces.map((province) => (
                <option key={province.code} value={province.fullName}>
                  {province.fullName}
                </option>
              ))}
            </datalist>
          </div>
        </FormField>
        <FormField id="communeCode" label="Phường/xã" required error={errors.communeCode?.message}>
          <div>
            <Input
              id="communeCode"
              list="giftly-communes"
              value={communeSearch}
              placeholder={provinceCode ? 'Tìm phường/xã...' : 'Chọn tỉnh/thành trước'}
              disabled={!provinceCode}
              onChange={(event) => selectCommune(event.target.value)}
            />
            <datalist id="giftly-communes">
              {filteredCommunes.map((commune) => (
                <option key={commune.code} value={commune.name}>
                  {commune.name}
                </option>
              ))}
            </datalist>
          </div>
        </FormField>
      </div>
      {locationError && <p role="alert" className="text-sm text-danger">{locationError}</p>}
      {!isFirstAddress && (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="size-4 accent-primary" {...register('isDefault')} /> Đặt làm địa chỉ mặc định
        </label>
      )}
      {serverError && (
        <p role="alert" className="rounded-2xl bg-danger/10 p-3 text-sm text-danger">
          {serverError}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
            Huỷ
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Đang lưu…' : 'Lưu địa chỉ'}
        </Button>
      </div>
    </form>
  )
}
