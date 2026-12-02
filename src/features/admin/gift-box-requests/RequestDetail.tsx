import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatDimensions, formatWeight } from '@/features/gift-builder/fit'
import type { GiftBoxRequest } from '@/features/gift-builder/types'
import { COMPONENT_ROLE_LABELS } from '@/features/products/types'
import { Money } from '../components/Money'
import { getImage, getProductHref, ProductNameLink, ProductThumb } from './productMedia'
import { getZaloLink } from './requestRules'

interface RequestDetailProps {
  request: GiftBoxRequest
  isBusy: boolean
  onApprove: () => void
  onReject: () => void
  onEdit: () => void
  onDelete: () => void
}

type Line = GiftBoxRequest['view']['items'][number]

/** Chi tiết một yêu cầu: hộp, từng món (kèm ảnh), lời nhắn, liên hệ khách và thao tác. */
export function RequestDetail({ request, isBusy, onApprove, onReject, onEdit, onDelete }: RequestDetailProps) {
  const { view, customer } = request
  const zalo = getZaloLink(customer.phone)
  const products = view.items.filter((line) => line.role === 'PRODUCT')
  const extras = view.items.filter((line) => line.role !== 'PRODUCT')

  return (
    <Box sx={(theme) => ({ p: 2.5, borderTop: 1, borderColor: 'divider', bgcolor: alpha(theme.palette.text.primary, 0.02) })}>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            {/* Hộp */}
            <Block title="Hộp quà">
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <ProductThumb src={getImage(view.box)} alt={view.box.productName} size={80} href={getProductHref(view.box)} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800 }}>
                    <ProductNameLink name={view.box.productName} href={getProductHref(view.box)} />
                  </Typography>
                  {view.box.optionLabel && <Typography variant="body2" color="text.secondary">{view.box.optionLabel}</Typography>}
                  <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.75, flexWrap: 'wrap' }}>
                    {request.inner && <Chip size="small" variant="outlined" label={`Lòng hộp ${formatDimensions(request.inner)}`} />}
                    {request.maxWeight && <Chip size="small" variant="outlined" label={`Tối đa ${formatWeight(request.maxWeight)}`} />}
                  </Stack>
                </Box>
              </Stack>
            </Block>

            {/* Sản phẩm */}
            <Block title={`Sản phẩm (${products.length})`}>
              {products.length === 0 ? (
                <Typography variant="body2" color="text.secondary">Chưa có sản phẩm nào.</Typography>
              ) : (
                <Stack spacing={1.5}>
                  {products.map((line, index) => <LineRow key={`${line.variantId}-${index}`} line={line} />)}
                </Stack>
              )}
            </Block>

            {/* Phụ kiện / thiệp */}
            {extras.length > 0 && (
              <Block title={`Phụ kiện / thiệp (${extras.length})`}>
                <Stack spacing={1.5}>
                  {extras.map((line, index) => <LineRow key={`${line.variantId}-${index}`} line={line} showRole />)}
                </Stack>
              </Block>
            )}
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2}>
            <Block title="Giá hộp">
              <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
                <Money amount={view.price} />
              </Typography>
            </Block>

            <Block title="Khách hàng">
              <Typography sx={{ fontWeight: 700 }}>{customer.fullName}</Typography>
              <Typography variant="body2">{customer.email}</Typography>
              {customer.phone && <Typography variant="body2">{customer.phone}</Typography>}
              {zalo && (
                <Button
                  size="small"
                  variant="outlined"
                  component={Link}
                  href={zalo}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ mt: 1 }}
                >
                  Nhắn Zalo
                </Button>
              )}
            </Block>

            {view.reviewNote && (
              <Alert severity="info" icon={false}>
                <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>Ghi chú duyệt</Typography>
                {view.reviewNote}
              </Alert>
            )}
          </Stack>
        </Grid>
      </Grid>

      {/* Thao tác */}
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 3, pt: 2, borderTop: 1, borderColor: 'divider' }}>
        {view.reviewStatus !== 'APPROVED' && (
          <Button variant="contained" color="success" disabled={isBusy} startIcon={<Check size={16} />} onClick={onApprove}>Duyệt</Button>
        )}
        {view.reviewStatus !== 'REJECTED' && (
          <Button variant="outlined" color="error" disabled={isBusy} startIcon={<X size={16} />} onClick={onReject}>Từ chối…</Button>
        )}
        <Box sx={{ flex: 1 }} />
        <Button variant="outlined" disabled={isBusy} startIcon={<Pencil size={16} />} onClick={onEdit}>Sửa cấu hình</Button>
        {!request.orderId && (
          <Button variant="text" color="error" disabled={isBusy} startIcon={<Trash2 size={16} />} onClick={onDelete}>Xóa yêu cầu</Button>
        )}
      </Stack>
    </Box>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800, lineHeight: 1.5, display: 'block', mb: 0.5 }}>
        {title}
      </Typography>
      <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}>{children}</Box>
    </Box>
  )
}

function LineRow({ line, showRole = false }: { line: Line; showRole?: boolean }) {
  const href = getProductHref(line)
  const roleLabel = (COMPONENT_ROLE_LABELS as Record<string, string>)[line.role] ?? line.role
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
      <ProductThumb src={getImage(line)} alt={line.productName} size={56} href={href} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            <ProductNameLink name={line.productName} href={href} />
          </Typography>
          {showRole && <Chip size="small" color="secondary" variant="outlined" label={roleLabel} sx={{ height: 20, fontSize: 11 }} />}
        </Stack>
        {line.optionLabel && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{line.optionLabel}</Typography>}
        {line.messageText && (
          <Box
            sx={(theme) => ({
              mt: 0.75,
              px: 1.25,
              py: 0.75,
              borderLeft: 3,
              borderColor: 'secondary.main',
              bgcolor: alpha(theme.palette.secondary.main, 0.08),
              borderRadius: '0 8px 8px 0',
            })}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>Lời nhắn</Typography>
            <Typography variant="body2" sx={{ fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>“{line.messageText}”</Typography>
          </Box>
        )}
      </Box>
      {line.quantity > 0 && <Chip size="small" label={`× ${line.quantity}`} sx={{ fontWeight: 800 }} />}
    </Stack>
  )
}