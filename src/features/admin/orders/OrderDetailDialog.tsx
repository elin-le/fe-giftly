import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { formatAddress } from '@/features/addresses/formatAddress'
import { isItemNoReturn } from '@/features/orders/orderRules'
import { getNextStatuses } from '@/features/orders/orderStatus'
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STAGE_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
} from '@/features/orders/types'
import { COMPONENT_ROLE_LABELS, MESSAGE_RENDERING_LABELS } from '@/features/products/types'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { OrderStatusBadge } from './OrderStatusBadge'
import { OrderProductThumb, ProductNameLink, resolveLine, type ProductLookup } from './orderProducts'

type OrderItem = Order['items'][number]
type OrderComponent = OrderItem['components'][number]

interface OrderDetailDialogProps {
  order: Order | null
  lookup: ProductLookup
  onClose: () => void
  /** Nếu truyền vào, hiện nút "Duyệt đơn" / "Cập nhật trạng thái" ngay trong hộp thoại. */
  onChangeStatus?: (order: Order) => void
}

/** Lưu id đơn trước khi sang trang sản phẩm để quay lại thì mở lại đúng đơn đó. */
export const ORDER_REOPEN_KEY = 'adminOrders.reopenOrderId'

function variantText(variant: Record<string, string> | null | undefined): string {
  return variant ? Object.values(variant).join(' · ') : ''
}

export function OrderDetailDialog({ order, lookup, onClose, onChangeStatus }: OrderDetailDialogProps) {
  return (
    <Dialog open={order !== null} onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      {/* key: mỗi đơn mở ra đều bắt đầu ở trạng thái thu gọn */}
      {order && <OrderDetailBody key={order.id} order={order} lookup={lookup} onClose={onClose} onChangeStatus={onChangeStatus} />}
    </Dialog>
  )
}

function OrderDetailBody({
  order,
  lookup,
  onClose,
  onChangeStatus,
}: {
  order: Order
  lookup: ProductLookup
  onClose: () => void
  onChangeStatus?: (order: Order) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const canChangeStatus = onChangeStatus !== undefined && getNextStatuses(order.status).length > 0
  const isPending = order.status === 'PENDING_CONFIRMATION'
  const showAdvance = order.requiredAdvanceAmount !== null && order.requiredAdvanceAmount > 0

  return (
    <>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          <Typography variant="h6" component="span" sx={{ fontWeight: 800 }}>
            Đơn hàng {order.orderNumber}
          </Typography>
          <OrderStatusBadge status={order.status} />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 400, mt: 0.5 }}>
          Đặt lúc {formatDateTime(order.orderedAt)}
        </Typography>
      </DialogTitle>

      <DialogContent
        dividers
        sx={{ bgcolor: (theme) => alpha(theme.palette.text.primary, 0.02) }}
        onClickCapture={(event) => {
          if ((event.target as HTMLElement).closest('a[data-product-link]')) {
            try {
              sessionStorage.setItem(ORDER_REOPEN_KEY, order.id)
            } catch {
              /* bỏ qua nếu trình duyệt chặn sessionStorage */
            }
          }
        }}
      >
        <Stack spacing={2.5}>
          {/* Thông tin chính */}
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 6, md: 3 }}>
              <Tile label="Khách hàng">
                <Typography sx={{ fontWeight: 700 }} noWrap>{order.customer.fullName}</Typography>
              </Tile>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Tile label="Người nhận">
                <Typography sx={{ fontWeight: 700 }} noWrap>{order.address.recipientName}</Typography>
                <Typography variant="caption" color="text.secondary">{order.address.phone}</Typography>
              </Tile>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Tile label="Thanh toán">
                {order.payments.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">Chưa thanh toán</Typography>
                ) : (
                  order.payments.slice(0, 2).map((payment) => (
                    <Typography key={payment.id} variant="body2" sx={{ fontWeight: 600 }} noWrap>
                      {PAYMENT_STAGE_LABELS[payment.paymentStage]}: {PAYMENT_STATUS_LABELS[payment.paymentStatus]}
                    </Typography>
                  ))
                )}
              </Tile>
            </Grid>
            <Grid size={{ xs: 6, md: 3 }}>
              <Tile label="Tổng cộng" highlight>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1.3 }}>
                  {formatCurrency(order.totalAmount)}
                </Typography>
              </Tile>
            </Grid>
          </Grid>

          {/* Sản phẩm */}
          <Section title={`Sản phẩm (${order.items.length})`}>
            <Stack spacing={2} divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
              {order.items.map((item) => (
                <ItemRow key={item.id} item={item} lookup={lookup} expanded={expanded} />
              ))}
            </Stack>
          </Section>

          <Button
            fullWidth
            variant="outlined"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            endIcon={<ExpandMoreIcon sx={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />}
          >
            {expanded ? 'Thu gọn' : 'Xem thêm chi tiết'}
          </Button>

          {/* Thông tin chi tiết */}
          <Collapse in={expanded} unmountOnExit>
            <Stack spacing={2.5}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Section title="Khách hàng" fill>
                    <Stack spacing={1}>
                      <Field label="Họ tên" value={order.customer.fullName} />
                      <Field label="Email" value={order.customer.email} />
                      <Field label="Mã khách hàng" value={order.customer.id} />
                    </Stack>
                  </Section>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Section title="Giao hàng" fill>
                    <Stack spacing={1}>
                      <Field label="Người nhận" value={order.address.recipientName} />
                      <Field label="Điện thoại" value={order.address.phone} />
                      <Field label="Địa chỉ" value={formatAddress(order.address)} />
                    </Stack>
                  </Section>
                </Grid>
              </Grid>

              <Section title={`Thanh toán (${order.payments.length})`}>
                {order.payments.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">Chưa có thông tin thanh toán</Typography>
                ) : (
                  <Stack spacing={1.5} divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                    {order.payments.map((payment) => (
                      <Stack key={payment.id} spacing={0.75}>
                        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {PAYMENT_STAGE_LABELS[payment.paymentStage]}
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 800 }}>{formatCurrency(payment.amount)}</Typography>
                        </Stack>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                          <Chip size="small" label={PAYMENT_STATUS_LABELS[payment.paymentStatus]} variant="outlined" />
                          <Typography variant="caption" color="text.secondary">
                            {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                            {payment.paidAt ? ` · thanh toán lúc ${formatDateTime(payment.paidAt)}` : ''}
                          </Typography>
                        </Stack>
                        {payment.checkoutUrl && (
                          <Link href={payment.checkoutUrl} target="_blank" rel="noopener noreferrer" variant="caption" sx={{ wordBreak: 'break-all' }}>
                            {payment.checkoutUrl}
                          </Link>
                        )}
                      </Stack>
                    ))}
                  </Stack>
                )}
              </Section>

              <Section title="Tổng kết">
                <Stack spacing={1}>
                  <Field label="Tạm tính" value={formatCurrency(order.subtotal)} />
                  <Field label="Phí vận chuyển" value={formatCurrency(order.shippingFee)} />
                  {showAdvance && <Field label="Đặt cọc yêu cầu" value={formatCurrency(order.requiredAdvanceAmount ?? 0)} />}
                  <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
                    <Field label="Tổng cộng" value={formatCurrency(order.totalAmount)} strong />
                  </Box>
                </Stack>
              </Section>
            </Stack>
          </Collapse>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose}>Đóng</Button>
        {canChangeStatus && (
          <Button variant="contained" color={isPending ? 'warning' : 'primary'} onClick={() => onChangeStatus?.(order)}>
            {isPending ? 'Duyệt đơn' : 'Cập nhật trạng thái'}
          </Button>
        )}
      </DialogActions>
    </>
  )
}

/* ---------- sản phẩm & thành phần ---------- */

function ItemRow({ item, lookup, expanded }: { item: OrderItem; lookup: ProductLookup; expanded: boolean }) {
  const own = resolveLine(lookup, item)
  const isGiftBox = Boolean(item.giftBoxConfigId)
  const firstComponent = item.components[0]
  // Hộp tuỳ chỉnh không có trang riêng: lấy ảnh món đầu tiên làm ảnh đại diện (không gắn link).
  const main =
    !own.image && !own.productId && firstComponent
      ? { ...resolveLine(lookup, firstComponent), href: null }
      : own
  const variant = variantText(item.variantSnapshot)
  const policies = [
    isItemNoReturn(item) && 'Không đổi trả',
    item.requiredAdvanceAmount !== null &&
      `Đặt cọc ${item.advancePaymentPercentSnapshot}% (${formatCurrency(item.requiredAdvanceAmount)})`,
  ].filter(Boolean) as string[]

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
      <OrderProductThumb
        src={main.image}
        alt={item.itemNameSnapshot}
        size={80}
        href={main.href}
        productId={main.productId}
        variantId={main.variantId}
      />

      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          <Typography sx={{ fontWeight: 700 }}>
            <ProductNameLink name={item.itemNameSnapshot} href={own.href} />{' '}
            <Typography component="span" color="text.secondary">× {item.quantity}</Typography>
          </Typography>
          {isGiftBox && <Chip size="small" color="secondary" label="Hộp quà tuỳ chỉnh" />}
        </Stack>
        {variant && <Typography variant="body2" color="text.secondary">{variant}</Typography>}

        {/* Thu gọn: dải ảnh các món bên trong hộp, bấm vào từng món để xem sản phẩm */}
        {isGiftBox && !expanded && item.components.length > 0 && (
          <ComponentStrip components={item.components} lookup={lookup} />
        )}

        {/* Mở rộng: thông tin chi tiết */}
        {expanded && (
          <Stack spacing={1} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {[item.skuSnapshot && `SKU: ${item.skuSnapshot}`, `Đơn giá: ${formatCurrency(item.unitPrice)}`].filter(Boolean).join(' · ')}
            </Typography>
            {policies.length > 0 && (
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
                {policies.map((policy) => (
                  <Chip key={policy} size="small" color="warning" variant="outlined" label={policy} />
                ))}
              </Stack>
            )}
            {item.components.length > 0 && (
              <Box sx={{ pt: 0.5 }}>
                <Typography variant="overline" sx={{ fontWeight: 800, lineHeight: 1.6, display: 'block' }}>
                  {isGiftBox ? 'Bên trong hộp' : 'Thành phần'} ({item.components.length})
                </Typography>
                <Stack spacing={1}>
                  {item.components.map((component) => (
                    <ComponentCard key={component.id} component={component} lookup={lookup} />
                  ))}
                </Stack>
              </Box>
            )}
            {isGiftBox && item.components.length === 0 && (
              <Typography variant="body2" color="text.secondary">Đơn này không có thông tin thành phần bên trong hộp.</Typography>
            )}
          </Stack>
        )}
      </Box>

      <Typography sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{formatCurrency(item.subtotal)}</Typography>
    </Stack>
  )
}

function ComponentStrip({ components, lookup }: { components: OrderComponent[]; lookup: ProductLookup }) {
  const shown = components.slice(0, 6)
  const rest = components.length - shown.length
  return (
    <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 1, flexWrap: 'wrap', alignItems: 'center' }}>
      {shown.map((component) => {
        const line = resolveLine(lookup, component)
        return (
          <Tooltip key={component.id} title={component.productNameSnapshot}>
            <Box component="span" sx={{ display: 'inline-flex' }}>
              <OrderProductThumb
                src={line.image}
                alt={component.productNameSnapshot}
                size={44}
                href={line.href}
                productId={line.productId}
                variantId={line.variantId}
              />
            </Box>
          </Tooltip>
        )
      })}
      {rest > 0 && <Chip size="small" label={`+${rest}`} />}
    </Stack>
  )
}

function ComponentCard({ component: c, lookup }: { component: OrderComponent; lookup: ProductLookup }) {
  const line = resolveLine(lookup, c)
  const variant = variantText(c.variantSnapshot)
  const policies = [
    c.returnPolicySnapshot === 'NO_RETURN' && 'Không đổi trả',
    c.isPerishableSnapshot && `Hàng dễ hỏng${c.shelfLifeHoursSnapshot ? ` · dùng trong ${c.shelfLifeHoursSnapshot} giờ` : ''}`,
    c.advancePaymentPercentSnapshot !== null && `Đặt cọc ${c.advancePaymentPercentSnapshot}%`,
  ].filter(Boolean) as string[]

  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={(theme) => ({
        p: 1.5,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: alpha(theme.palette.secondary.main, 0.06),
        alignItems: 'flex-start',
      })}
    >
      <OrderProductThumb
        src={line.image}
        alt={c.productNameSnapshot}
        size={56}
        href={line.href}
        productId={line.productId}
        variantId={line.variantId}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          {c.componentRole && (
            <Chip size="small" variant="outlined" label={COMPONENT_ROLE_LABELS[c.componentRole]} sx={{ height: 20, fontSize: 11 }} />
          )}
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            <ProductNameLink name={c.productNameSnapshot} href={line.href} />
            {variant ? ` (${variant})` : ''}
            {c.quantity > 1 ? ` × ${c.quantity}` : ''}
          </Typography>
          {c.isComplimentary && <Chip size="small" color="success" label="Miễn phí" sx={{ height: 20, fontSize: 11 }} />}
        </Stack>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {[c.skuSnapshot && `SKU: ${c.skuSnapshot}`, `Đơn giá: ${formatCurrency(c.unitPrice)}`].filter(Boolean).join(' · ')}
        </Typography>

        {c.messageText && (
          <Box
            sx={(theme) => ({
              mt: 0.75,
              px: 1.25,
              py: 0.75,
              borderLeft: 3,
              borderColor: 'secondary.main',
              bgcolor: alpha(theme.palette.secondary.main, 0.12),
              borderRadius: '0 8px 8px 0',
            })}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              Lời nhắn{c.messageRenderingMethod ? ` · ${MESSAGE_RENDERING_LABELS[c.messageRenderingMethod]}` : ''}
            </Typography>
            <Typography variant="body2" sx={{ fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
              “{c.messageText}”
            </Typography>
          </Box>
        )}

        {policies.length > 0 && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}>
            {policies.map((policy) => (
              <Chip key={policy} size="small" color="warning" variant="outlined" label={policy} sx={{ height: 20, fontSize: 11 }} />
            ))}
          </Stack>
        )}
      </Box>
    </Stack>
  )
}

/* ---------- khối giao diện nhỏ ---------- */

function Tile({ label, highlight = false, children }: { label: string; highlight?: boolean; children: ReactNode }) {
  return (
    <Box
      sx={(theme) => ({
        height: '100%',
        p: 1.5,
        borderRadius: 2,
        border: 1,
        borderColor: highlight ? alpha(theme.palette.primary.main, 0.5) : 'divider',
        bgcolor: highlight ? alpha(theme.palette.primary.main, 0.08) : 'background.paper',
        minWidth: 0,
      })}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.25 }}>
        {label}
      </Typography>
      {children}
    </Box>
  )
}

function Section({ title, children, fill = false }: { title: string; children: ReactNode; fill?: boolean }) {
  return (
    <Box sx={{ height: fill ? '100%' : undefined }}>
      <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800, lineHeight: 1.5, display: 'block', mb: 0.75 }}>
        {title}
      </Typography>
      <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper', height: fill ? 'calc(100% - 28px)' : undefined }}>
        {children}
      </Box>
    </Box>
  )
}

/** Một dòng "nhãn: giá trị" dễ đọc: nhãn mờ bên trái, giá trị đậm bên phải. */
function Field({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{label}</Typography>
      <Typography
        variant={strong ? 'subtitle1' : 'body2'}
        sx={{ fontWeight: strong ? 800 : 600, textAlign: 'right', wordBreak: 'break-word', color: strong ? 'primary.main' : undefined }}
      >
        {value}
      </Typography>
    </Stack>
  )
}