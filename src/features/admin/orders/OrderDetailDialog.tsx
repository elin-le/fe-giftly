import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Grid from '@mui/material/Grid'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import { useState, type ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { formatAddress } from '@/features/addresses/formatAddress'
import { isItemNoReturn } from '@/features/orders/orderRules'
import { getNextStatuses } from '@/features/orders/orderStatus'
import { orderStatusColor } from '@/features/admin/orders/orderStatusColor'
import { productsApi } from '@/features/products/api/productsApi'
import { getThumbnailUrl } from '@/features/products/productRules'
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STAGE_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
} from '@/features/orders/types'
import { COMPONENT_ROLE_LABELS, MESSAGE_RENDERING_LABELS } from '@/features/products/types'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { useAsync } from '@/lib/useAsync'

type OrderItem = Order['items'][number]
type OrderComponent = OrderItem['components'][number]

interface OrderDetailDialogProps {
  order: Order | null
  onClose: () => void
  /** Nếu truyền vào, hiện nút "Duyệt đơn" / "Cập nhật trạng thái" ngay trong hộp thoại. */
  onChangeStatus?: (order: Order) => void
  /** Trả về đường dẫn trang chi tiết sản phẩm. */
  getProductHref?: (productId: string) => string
}

/** Lưu id đơn trước khi sang trang sản phẩm để quay lại thì mở lại đúng đơn đó. */
export const ORDER_REOPEN_KEY = 'adminOrders.reopenOrderId'

const defaultProductHref = (productId: string) => `/products/${productId}`

function variantText(variant: Record<string, string> | null | undefined): string {
  return variant ? Object.values(variant).join(' · ') : ''
}

/** Đọc một trường chuỗi đầu tiên có giá trị trong danh sách tên trường có thể có. */
function pickString(source: object, keys: string[]): string | null {
  const record = source as Record<string, unknown>
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim() !== '') return value
  }
  return null
}

// Nếu tên trường trong type của bạn khác, thêm vào hai danh sách này.
const IMAGE_KEYS = ['imageUrl', 'mainImageUrl', 'primaryImageUrl', 'productImageUrl', 'imageUrlSnapshot', 'imageSnapshot', 'thumbnailUrl']
const PRODUCT_ID_KEYS = ['productId', 'productIdSnapshot']

export function OrderDetailDialog({ order, onClose, onChangeStatus, getProductHref }: OrderDetailDialogProps) {
  const productHref = getProductHref ?? defaultProductHref
  const canChangeStatus = order !== null && onChangeStatus !== undefined && getNextStatuses(order.status).length > 0
  const isPending = order?.status === 'PENDING_CONFIRMATION'

  return (
    <Dialog open={order !== null} onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      {order && (
        <>
          <DialogTitle sx={{ pb: 1 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
              <Typography variant="h6" component="span" sx={{ fontWeight: 800 }}>
                Đơn hàng {order.orderNumber}
              </Typography>
              <Chip
                label={ORDER_STATUS_LABELS[order.status]}
                color={orderStatusColor(order.status)}
                sx={{ fontWeight: 700 }}
              />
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
            <Stack spacing={3}>
              {/* Khách hàng & giao hàng */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Section title="Khách hàng" fill>
                    <Typography sx={{ fontWeight: 700 }}>{order.customer.fullName}</Typography>
                    <Typography variant="body2">{order.customer.email}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                      Mã KH: {order.customer.id}
                    </Typography>
                  </Section>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Section title="Giao hàng" fill>
                    <Typography sx={{ fontWeight: 700 }}>{order.address.recipientName}</Typography>
                    <Typography variant="body2">{order.address.phone}</Typography>
                    <Typography variant="body2" color="text.secondary">{formatAddress(order.address)}</Typography>
                  </Section>
                </Grid>
              </Grid>

              {/* Thanh toán */}
              <Section title={`Thanh toán (${order.payments.length})`}>
                {order.payments.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">Chưa có thông tin thanh toán</Typography>
                ) : (
                  <Stack spacing={1.5} divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                    {order.payments.map((payment) => (
                      <Stack key={payment.id} spacing={0.5}>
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

              {/* Sản phẩm */}
              <Section title={`Sản phẩm (${order.items.length})`}>
                <Stack spacing={2}>
                  {order.items.map((item) => (
                    <ItemCard key={item.id} item={item} productHref={productHref} />
                  ))}
                </Stack>
              </Section>

              {/* Tổng kết */}
              <Section title="Tổng kết">
                <Stack spacing={1}>
                  <Row label="Tạm tính" value={formatCurrency(order.subtotal)} />
                  <Row label="Phí vận chuyển" value={formatCurrency(order.shippingFee)} />
                  {order.requiredAdvanceAmount !== null && order.requiredAdvanceAmount > 0 && (
                    <Row label="Số tiền đặt cọc yêu cầu" value={formatCurrency(order.requiredAdvanceAmount)} />
                  )}
                  <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <Typography sx={{ fontWeight: 800 }}>Tổng cộng</Typography>
                      <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
                        {formatCurrency(order.totalAmount)}
                      </Typography>
                    </Stack>
                  </Box>
                </Stack>
              </Section>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose}>Đóng</Button>
            {canChangeStatus && (
              <Button
                variant="contained"
                color={isPending ? 'warning' : 'primary'}
                onClick={() => onChangeStatus?.(order)}
              >
                {isPending ? 'Duyệt đơn' : 'Cập nhật trạng thái'}
              </Button>
            )}
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}

/* ---------- sản phẩm & thành phần ---------- */

function ProductThumb({
  src,
  alt,
  size,
  href,
  productId,
  variantId,
}: {
  src: string | null
  alt: string
  size: number
  href: string | null
  productId: string | null
  variantId: string | null
}) {
  const [failed, setFailed] = useState(false)
  const product = useAsync(
    () => (productId ? productsApi.get(productId) : Promise.resolve(null)),
    [productId],
  )
  const imageSrc = src ?? (product.data ? getThumbnailUrl(product.data, variantId ?? undefined) ?? null : null)
  const box = (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 2,
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        bgcolor: 'action.hover',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'text.disabled',
      }}
    >
      {imageSrc && !failed ? (
        <Box
          component="img"
          src={imageSrc}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <ImageOutlinedIcon sx={{ fontSize: size / 2.5 }} aria-label="Không có ảnh" />
      )}
    </Box>
  )
  if (!href) return box
  return (
    <Link
      component={RouterLink}
      to={href}
      state={{ backTo: '/admin/orders', backLabel: 'Quay lại đơn hàng' }}
      data-product-link=""
      aria-label={`Xem chi tiết sản phẩm ${alt}`}
      sx={{ display: 'block', flexShrink: 0, '&:hover img': { transform: 'scale(1.05)' }, '& img': { transition: 'transform .2s' } }}
    >
      {box}
    </Link>
  )
}

function ProductName({ name, href, children }: { name: string; href: string | null; children?: ReactNode }) {
  if (!href) return <>{name}{children}</>
  return (
    <>
      <Link
        component={RouterLink}
        to={href}
        state={{ backTo: '/admin/orders', backLabel: 'Quay lại đơn hàng' }}
        data-product-link=""
        color="inherit"
        underline="hover"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
      >
        {name}
      </Link>
      {children}
    </>
  )
}

function ItemCard({ item, productHref }: { item: OrderItem; productHref: (productId: string) => string }) {
  const productId = pickString(item, PRODUCT_ID_KEYS)
  const href = productId ? productHref(productId) : null
  const image =
    pickString(item, IMAGE_KEYS) ?? item.components.map((component) => pickString(component, IMAGE_KEYS)).find(Boolean) ?? null
  const imageComponent = item.components[0]
  const imageProductId = productId ?? (imageComponent ? pickString(imageComponent, PRODUCT_ID_KEYS) : null)
  const imageVariantId = item.productVariantId ?? imageComponent?.productVariantId ?? null
  const isGiftBox = Boolean(item.giftBoxConfigId)
  const hasComponents = item.components.length > 0
  const variant = variantText(item.variantSnapshot)
  const policies = [
    isItemNoReturn(item) && 'Không đổi trả',
    item.requiredAdvanceAmount !== null &&
      `Đặt cọc ${item.advancePaymentPercentSnapshot}% (${formatCurrency(item.requiredAdvanceAmount)})`,
  ].filter(Boolean) as string[]

  return (
    <Box
      sx={(theme) => ({
        border: 1,
        borderColor: isGiftBox ? alpha(theme.palette.secondary.main, 0.5) : 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        overflow: 'hidden',
      })}
    >
      <Box sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <ProductThumb
            src={image}
            alt={item.itemNameSnapshot}
            size={80}
            href={href}
            productId={imageProductId}
            variantId={imageVariantId}
          />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
              <Typography sx={{ fontWeight: 700 }}>
                <ProductName name={item.itemNameSnapshot} href={href}>
                  {' '}
                  <Typography component="span" color="text.secondary">× {item.quantity}</Typography>
                </ProductName>
              </Typography>
              {isGiftBox && <Chip size="small" color="secondary" label="Hộp quà tuỳ chỉnh" />}
            </Stack>
            {variant && <Typography variant="body2" color="text.secondary">{variant}</Typography>}
            <Typography variant="caption" color="text.secondary">
              {[item.skuSnapshot && `SKU: ${item.skuSnapshot}`, `Đơn giá: ${formatCurrency(item.unitPrice)}`]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
          </Box>
          <Typography sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>{formatCurrency(item.subtotal)}</Typography>
        </Stack>

        {policies.length > 0 && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 0.5 }}>
            {policies.map((policy) => (
              <Chip key={policy} size="small" color="warning" variant="outlined" label={policy} />
            ))}
          </Stack>
        )}
      </Box>

      {(hasComponents || isGiftBox) && (
        <Box sx={(theme) => ({ px: 2, py: 1.5, bgcolor: alpha(theme.palette.secondary.main, 0.05), borderTop: 1, borderColor: 'divider' })}>
          <Typography variant="overline" sx={{ fontWeight: 800, lineHeight: 1.5, display: 'block', mb: 1 }}>
            {isGiftBox ? 'Bên trong hộp' : 'Thành phần'} ({item.components.length})
          </Typography>
          {hasComponents ? (
            <Stack spacing={1.25}>
              {item.components.map((component, index) => (
                <ComponentRow key={component.id} component={component} index={index + 1} productHref={productHref} />
              ))}
            </Stack>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Đơn này không có thông tin thành phần bên trong hộp.
            </Typography>
          )}
        </Box>
      )}
    </Box>
  )
}

function ComponentRow({
  component: c,
  index,
  productHref,
}: {
  component: OrderComponent
  index: number
  productHref: (productId: string) => string
}) {
  const productId = pickString(c, PRODUCT_ID_KEYS)
  const href = productId ? productHref(productId) : null
  const image = pickString(c, IMAGE_KEYS)
  const variant = variantText(c.variantSnapshot)
  const policies = [
    c.returnPolicySnapshot === 'NO_RETURN' && 'Không đổi trả',
    c.isPerishableSnapshot && `Hàng dễ hỏng${c.shelfLifeHoursSnapshot ? ` · dùng trong ${c.shelfLifeHoursSnapshot} giờ` : ''}`,
    c.advancePaymentPercentSnapshot !== null && `Đặt cọc ${c.advancePaymentPercentSnapshot}%`,
  ].filter(Boolean) as string[]

  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
      <Box
        sx={{
          width: 24,
          height: 24,
          flexShrink: 0,
          borderRadius: '50%',
          bgcolor: 'secondary.main',
          color: 'secondary.contrastText',
          fontSize: 12,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          mt: 0.25,
        }}
      >
        {index}
      </Box>
      <ProductThumb
        src={image}
        alt={c.productNameSnapshot}
        size={52}
        href={href}
        productId={productId}
        variantId={c.productVariantId}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          {c.componentRole && (
            <Chip size="small" variant="outlined" label={COMPONENT_ROLE_LABELS[c.componentRole]} sx={{ height: 20, fontSize: 11 }} />
          )}
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            <ProductName name={c.productNameSnapshot} href={href}>
              {variant ? ` (${variant})` : ''}
              {c.quantity > 1 ? ` × ${c.quantity}` : ''}
            </ProductName>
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
              bgcolor: alpha(theme.palette.secondary.main, 0.08),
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
    </Stack>
  )
}