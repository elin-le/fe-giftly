
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import TextField from '@mui/material/TextField'
import { ProductThumb } from './productMedia'

export interface SearchOption {
  id: string
  label: string
  /** Chuỗi dùng để tìm kiếm (tên, SKU, email...). Mặc định dùng `label`. */
  searchText?: string
  /** Có khoá này (kể cả null) thì mỗi lựa chọn hiện ô ảnh. */
  imageUrl?: string | null
}

/** Bỏ dấu tiếng Việt (kể cả đ/Đ) và chữ hoa để tìm "ao" ra "áo", "dong" ra "đồng". */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

function filterOptions(options: SearchOption[], { inputValue }: { inputValue: string }): SearchOption[] {
  const tokens = normalizeSearch(inputValue).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return options
  return options.filter((option) => {
    const haystack = normalizeSearch(option.searchText ?? option.label)
    return tokens.every((token) => haystack.includes(token))
  })
}

interface SearchSelectProps {
  id: string
  label: string
  options: SearchOption[]
  value: string
  onChange: (id: string) => void
  size?: 'small' | 'medium'
  placeholder?: string
  loading?: boolean
  disabled?: boolean
}

/** Ô chọn có tìm kiếm (không phân biệt dấu / hoa thường, khớp nhiều từ). */
export function SearchSelect({
  id,
  label,
  options,
  value,
  onChange,
  size = 'medium',
  placeholder = 'Gõ để tìm…',
  loading = false,
  disabled = false,
}: SearchSelectProps) {
  const selected = options.find((option) => option.id === value) ?? null
  return (
    <Autocomplete<SearchOption>
      id={id}
      fullWidth
      size={size}
      disabled={disabled}
      loading={loading}
      options={options}
      value={selected}
      onChange={(_event, option) => onChange(option?.id ?? '')}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, current) => option.id === current.id}
      filterOptions={filterOptions}
      noOptionsText="Không tìm thấy kết quả"
      loadingText="Đang tải…"
      clearText="Xoá"
      openText="Mở"
      closeText="Đóng"
      renderOption={(props, option) => {
        const { key, ...optionProps } = props as typeof props & { key: string }
        return (
          <Box component="li" key={key} {...optionProps} sx={{ gap: 1.5, alignItems: 'center' }}>
            {'imageUrl' in option && <ProductThumb src={option.imageUrl ?? null} alt={option.label} size={36} />}
            <span>{option.label}</span>
          </Box>
        )
      }}
      renderInput={(params) => <TextField {...params} label={label} placeholder={placeholder} />}
    />
  )
}
