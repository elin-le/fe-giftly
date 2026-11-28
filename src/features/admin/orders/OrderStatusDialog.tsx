import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { getNextStatuses } from '@/features/orders/orderStatus'
import { ORDER_STATUS_LABELS, type Order, type OrderStatus } from '@/features/orders/types'

interface OrderStatusDialogProps {
  order: Order | null
  isSubmitting: boolean
  onClose: () => void
  onConfirm: (order: Order, status: OrderStatus) => void
}

export function OrderStatusDialog({ order, isSubmitting, onClose, onConfirm }: OrderStatusDialogProps) {
  const [nextStatus, setNextStatus] = useState<OrderStatus | null>(null)
  const nextStatuses = order ? getNextStatuses(order.status) : []

  const canConfirm = order !== null && nextStatus !== null && nextStatuses.includes(nextStatus)

  return (
    <Dialog open={order !== null} onClose={isSubmitting ? undefined : onClose} fullWidth maxWidth="xs">
      {order && (
        <>
          <DialogTitle>Cập nhật trạng thái · {order.orderNumber}</DialogTitle>
          <DialogContent>
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Trạng thái hiện tại: <strong>{ORDER_STATUS_LABELS[order.status]}</strong>
              </Typography>
              {nextStatuses.length > 0 ? (
                <RadioGroup
                  aria-label="Trạng thái kế tiếp"
                  value={nextStatus ?? ''}
                  onChange={(_, value: string) => {
                    const matched = nextStatuses.find((status) => status === value)
                    if (matched) setNextStatus(matched)
                  }}
                >
                  {nextStatuses.map((status) => (
                    <FormControlLabel key={status} value={status} control={<Radio />} label={ORDER_STATUS_LABELS[status]} />
                  ))}
                </RadioGroup>
              ) : (
                <Typography role="status" variant="body2">
                  Đơn hàng đã ở trạng thái cuối, không thể cập nhật thêm.
                </Typography>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={onClose} disabled={isSubmitting}>Huỷ</Button>
            <Button
              variant="contained"
              disabled={!canConfirm || isSubmitting}
              onClick={() => {
                if (order && nextStatus && getNextStatuses(order.status).includes(nextStatus)) onConfirm(order, nextStatus)
              }}
            >
              {isSubmitting ? 'Đang cập nhật…' : 'Xác nhận'}
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}
