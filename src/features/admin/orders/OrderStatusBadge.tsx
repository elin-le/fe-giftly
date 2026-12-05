import Box from '@mui/material/Box'
import { alpha, useTheme } from '@mui/material/styles'
import { orderStatusColor } from '@/features/admin/orders/orderStatusColor'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/features/orders/types'

/**
 * Nhãn trạng thái đơn hàng, đủ tương phản ở cả chế độ sáng và tối:
 * nền tô theo màu trạng thái, chữ và viền dùng sắc sáng hơn khi ở chế độ tối.
 */
export function OrderStatusBadge({ status, size = 'medium' }: { status: OrderStatus; size?: 'small' | 'medium' }) {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const color = orderStatusColor(status)
  const tone =
    color === 'default'
      ? { main: theme.palette.grey[500], light: theme.palette.grey[300], dark: theme.palette.grey[800] }
      : theme.palette[color]

  const foreground = isDark ? tone.light : tone.dark
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: size === 'small' ? 1 : 1.5,
        py: size === 'small' ? 0.25 : 0.5,
        borderRadius: 999,
        border: 1.5,
        borderColor: alpha(tone.main, isDark ? 0.9 : 0.6),
        bgcolor: alpha(tone.main, isDark ? 0.32 : 0.16),
        color: foreground,
        fontWeight: 800,
        fontSize: size === 'small' ? 12 : 13,
        lineHeight: 1.4,
        whiteSpace: 'nowrap',
      }}
    >
      <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: foreground, flexShrink: 0 }} />
      {ORDER_STATUS_LABELS[status]}
    </Box>
  )
}