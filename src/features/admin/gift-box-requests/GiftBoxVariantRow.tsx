import FormControl from '@mui/material/FormControl'
import IconButton from '@mui/material/IconButton'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { Delete } from 'lucide-react'

export interface GiftBoxVariantOption {
  id: string
  label: string
}

interface GiftBoxVariantRowProps {
  id: number
  variantId: string
  options: GiftBoxVariantOption[]
  quantity?: number
  onVariantChange: (variantId: string) => void
  onQuantityChange?: (quantity: number) => void
  onRemove: () => void
}

export function GiftBoxVariantRow({
  id,
  variantId,
  options,
  quantity,
  onVariantChange,
  onQuantityChange,
  onRemove,
}: GiftBoxVariantRowProps) {
  const isProduct = quantity !== undefined
  const labelId = `gift-box-variant-${id}`
  return (
    <Stack direction="row" spacing={1}>
      <FormControl fullWidth size="small">
        <InputLabel id={labelId}>Biến thể</InputLabel>
        <Select labelId={labelId} label="Biến thể" value={variantId} onChange={(event) => onVariantChange(event.target.value)}>
          {options.map((variant) => <MenuItem key={variant.id} value={variant.id}>{variant.label}</MenuItem>)}
        </Select>
      </FormControl>
      {isProduct && (
        <TextField
          type="number"
          label="SL"
          value={quantity}
          onChange={(event) => onQuantityChange?.(Number(event.target.value))}
          slotProps={{ htmlInput: { min: 1, 'aria-label': `Số lượng sản phẩm ${id}` } }}
          sx={{ width: 100 }}
        />
      )}
      <IconButton aria-label={isProduct ? 'Xóa sản phẩm' : 'Xóa phụ kiện'} onClick={onRemove}><Delete size={18} /></IconButton>
    </Stack>
  )
}
