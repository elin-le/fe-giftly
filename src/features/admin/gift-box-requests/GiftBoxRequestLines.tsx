import Box from '@mui/material/Box'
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
    <Box component="section" aria-label={label} sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography sx={{ fontWeight: 700 }}>
          {title} <Typography component="span" color="text.secondary">({rows.length})</Typography>
        </Typography>
        <Button size="small" variant="outlined" startIcon={<Plus size={16} />} onClick={onAdd}>{addLabel}</Button>
      </Stack>
      {rows.length === 0 ? (
        <Typography variant="body2" color="text.secondary">Chưa có mục nào.</Typography>
      ) : (
        <Stack spacing={1.5}>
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
      )}
    </Box>
  )
}