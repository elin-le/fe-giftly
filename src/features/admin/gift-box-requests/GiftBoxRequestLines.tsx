import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Plus } from 'lucide-react'
import { GiftBoxVariantRow, type GiftBoxVariantOption } from './GiftBoxVariantRow'

export interface GiftBoxRequestLine {
  id: number
  productVariantId: string
  quantity: number
}

interface GiftBoxRequestLinesProps {
  title: string
  label: string
  addLabel: string
  rows: GiftBoxRequestLine[]
  options: GiftBoxVariantOption[]
  includeQuantity?: boolean
  onAdd: () => void
  onVariantChange: (id: number, variantId: string) => void
  onQuantityChange?: (id: number, quantity: number) => void
  onRemove: (id: number) => void
}

export function GiftBoxRequestLines({
  title,
  label,
  addLabel,
  rows,
  options,
  includeQuantity = false,
  onAdd,
  onVariantChange,
  onQuantityChange,
  onRemove,
}: GiftBoxRequestLinesProps) {
  return (
    <section aria-label={label}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
        <Button size="small" startIcon={<Plus size={16} />} onClick={onAdd}>{addLabel}</Button>
      </Stack>
      <Stack spacing={1}>
        {rows.map((row) => (
          <GiftBoxVariantRow
            key={row.id}
            id={row.id}
            variantId={row.productVariantId}
            options={options}
            quantity={includeQuantity ? row.quantity : undefined}
            onVariantChange={(variantId) => onVariantChange(row.id, variantId)}
            onQuantityChange={includeQuantity ? (quantity) => onQuantityChange?.(row.id, quantity) : undefined}
            onRemove={() => onRemove(row.id)}
          />
        ))}
      </Stack>
    </section>
  )
}
