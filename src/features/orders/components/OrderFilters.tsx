import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { parseOrderFilters, type OrderFilterValues } from '../orderFilters'
import type { CustomerOrderFilters } from '../types'

interface OrderFiltersProps {
  onApply: (filters: CustomerOrderFilters) => void
}

const EMPTY_FILTERS: OrderFilterValues = {
  keyword: '',
  fromDate: '',
  toDate: '',
  minAmount: '',
  maxAmount: '',
}

export function OrderFilters({ onApply }: OrderFiltersProps) {
  const [values, setValues] = useState<OrderFilterValues>(EMPTY_FILTERS)
  const [error, setError] = useState<string | null>(null)
  const canReset = Object.values(values).some((value) => value.trim() !== '')

  const updateValue = (field: keyof OrderFilterValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const result = parseOrderFilters(values)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    onApply(result.query)
  }

  const reset = () => {
    setValues(EMPTY_FILTERS)
    setError(null)
    onApply({})
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-soft md:p-5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={values.keyword}
            onChange={(event) => updateValue('keyword', event.target.value)}
            placeholder="Tìm theo tên sản phẩm hoặc mã đơn"
            aria-label="Tìm sản phẩm hoặc mã đơn"
            className="pl-11"
          />
        </div>
        <Button type="submit" className="min-h-11 w-full sm:w-auto">
          Tìm đơn hàng
        </Button>
      </div>

      <details className="group rounded-2xl border border-border bg-surface-raised px-4">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-foreground marker:text-accent">
          Bộ lọc ngày và tổng tiền
        </summary>
        <div className="grid gap-3 pb-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor="orders-from-date">
            Từ ngày
            <Input
              id="orders-from-date"
              type="date"
              value={values.fromDate}
              onChange={(event) => updateValue('fromDate', event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'orders-filter-error' : undefined}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor="orders-to-date">
            Đến ngày
            <Input
              id="orders-to-date"
              type="date"
              value={values.toDate}
              onChange={(event) => updateValue('toDate', event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'orders-filter-error' : undefined}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor="orders-min-amount">
            Tổng tiền từ
            <Input
              id="orders-min-amount"
              type="number"
              min="0"
              step="1"
              value={values.minAmount}
              onChange={(event) => updateValue('minAmount', event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'orders-filter-error' : undefined}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium" htmlFor="orders-max-amount">
            Tổng tiền đến
            <Input
              id="orders-max-amount"
              type="number"
              min="0"
              step="1"
              value={values.maxAmount}
              onChange={(event) => updateValue('maxAmount', event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'orders-filter-error' : undefined}
            />
          </label>
        </div>
      </details>

      {error && <p id="orders-filter-error" role="alert" className="text-sm font-medium text-danger">{error}</p>}
      {canReset && (
        <button type="button" onClick={reset} className="min-h-10 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Xóa bộ lọc
        </button>
      )}
    </form>
  )
}
