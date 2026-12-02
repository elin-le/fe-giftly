import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { Delete } from 'lucide-react'
import { SearchSelect, type SearchOption } from './SearchSelect'

export type GiftBoxVariantOption = SearchOption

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
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
      <SearchSelect
        id={`gift-box-variant-${id}`}
        label="Biến thể"
        placeholder="Tìm theo tên sản phẩm, biến thể, SKU…"
        size="small"
        options={options}
        value={variantId}
        onChange={onVariantChange}
      />
      {isProduct && (
        <TextField
          type="number"
          size="small"
          label="SL"
          value={quantity}
          onChange={(event) => onQuantityChange?.(Number(event.target.value))}
          slotProps={{ htmlInput: { min: 1, 'aria-label': `Số lượng sản phẩm ${id}` } }}
          sx={{ width: 100, flexShrink: 0 }}
        />
      )}
      <IconButton aria-label={isProduct ? 'Xóa sản phẩm' : 'Xóa phụ kiện'} onClick={onRemove} sx={{ mt: 0.25 }}>
        <Delete size={18} />
      </IconButton>
    </Stack>
  )
}