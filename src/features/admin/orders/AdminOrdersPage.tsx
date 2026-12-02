import VisibilityIcon from '@mui/icons-material/VisibilityOutlined'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { DataGrid, type GridColDef, type GridSortModel } from '@mui/x-data-grid'
import { viVN } from '@mui/x-data-grid/locales'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toApiError } from '@/api/errors'
import { ordersApi } from '@/features/orders/api/ordersApi'
import { getNextStatuses } from '@/features/orders/orderStatus'
import { orderStatusColor } from '@/features/admin/orders/orderStatusColor'
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STAGE_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from '@/features/orders/types'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { useAsync } from '@/lib/useAsync'
import { useNotice } from '../hooks/useNotice'
import { ORDER_REOPEN_KEY, OrderDetailDialog } from './OrderDetailDialog'
import { OrderStatusDialog } from './OrderStatusDialog'

/* ---------- nhóm & độ ưu tiên ---------- */

/** 0 = chờ duyệt, 1 = yêu cầu trả hàng, 2 = đang xử lý, 3 = hoàn tất, 4 = huỷ / lỗi / trả */
const STATUS_GROUP: Record<string, number> = {
  PENDING_CONFIRMATION: 0,
  RETURN_REQUESTED: 1,
  CONFIRMED: 2,
  PROCESSING: 2,
  PACKAGING: 2,
  READY_TO_SHIP: 2,
  SHIPPING: 2,
  DELIVERED: 3,
  COMPLETED: 3,
  RETURNED: 4,
  FAILED: 4,
  CANCELLED: 4,
}

const GROUP_TONE = ['pending', 'return', 'active', 'done', 'closed'] as const

function groupOf(status: OrderStatus): number {
  return STATUS_GROUP[status] ?? 2
}

/**
 * Khoá sắp xếp mặc định (tăng dần):
 * - đơn cần admin xử lý (nhóm 0, 1): cũ nhất lên đầu (chờ lâu nhất)
 * - các nhóm còn lại: mới nhất lên đầu
 */
function priorityKey(order: Order): number {
  const group = groupOf(order.status)
  const time = new Date(order.orderedAt).getTime()
  return group * 1e13 + (group <= 1 ? time : 1e13 - 1 - time)
}

function waitingLabel(iso: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 60) return `${minutes} phút`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ`
  return `${Math.floor(minutes / 1440)} ngày`
}

/** Rút gọn mã đơn dài: "ORD-20261202-0042" -> "ORD-…-0042" kiểu giữ đầu và đuôi. */
function shortOrderNumber(orderNumber: string): string {
  return orderNumber.length > 12 ? `${orderNumber.slice(0, 4)}…${orderNumber.slice(-6)}` : orderNumber
}

type TabKey = 'all' | 'pending' | 'return' | 'active' | 'done' | 'closed'

const TABS: { key: TabKey; label: string; group?: number; color: 'default' | 'warning' | 'secondary' | 'info' | 'success' | 'error' }[] = [
  { key: 'all', label: 'Tất cả', color: 'default' },
  { key: 'pending', label: 'Chờ duyệt', group: 0, color: 'warning' },
  { key: 'return', label: 'Yêu cầu trả hàng', group: 1, color: 'secondary' },
  { key: 'active', label: 'Đang xử lý', group: 2, color: 'info' },
  { key: 'done', label: 'Hoàn tất', group: 3, color: 'success' },
  { key: 'closed', label: 'Huỷ / lỗi / trả', group: 4, color: 'error' },
]

const DEFAULT_SORT: GridSortModel = [{ field: 'priority', sort: 'asc' }]

const STATUS_OPTIONS = Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label: String(label) }))

/* ---------- trang ---------- */

export function AdminOrdersPage() {
  const orders = useAsync(() => ordersApi.list(), [])
  const notice = useNotice()
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [statusOrder, setStatusOrder] = useState<Order | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [tab, setTab] = useState<TabKey>('all')
  const [sortModel, setSortModel] = useState<GridSortModel>(DEFAULT_SORT)

  const handleStatusChange = async (order: Order, status: OrderStatus) => {
    if (!getNextStatuses(order.status).includes(status)) return
    setUpdatingId(order.id)
    try {
      await ordersApi.updateStatus(order.id, status)
      notice.success(`Đã cập nhật đơn ${order.orderNumber}`)
      setStatusOrder(null)
      setSelectedOrder(null)
      orders.reload()
    } catch (error) {
      notice.error(toApiError(error).message)
    } finally {
      setUpdatingId(null)
    }
  }

  const allOrders = useMemo(() => orders.data ?? [], [orders.data])

  // Quay lại từ trang sản phẩm: mở lại đúng đơn đang xem trước đó.
  const reopened = useRef(false)
  useEffect(() => {
    if (reopened.current || !orders.data) return
    reopened.current = true
    try {
      const id = sessionStorage.getItem(ORDER_REOPEN_KEY)
      if (!id) return
      sessionStorage.removeItem(ORDER_REOPEN_KEY)
      const order = orders.data.find((item) => item.id === id)
      if (order) setSelectedOrder(order)
    } catch {
      /* bỏ qua nếu trình duyệt chặn sessionStorage */
    }
  }, [orders.data])

  const counts = useMemo(() => {
    const result: [number, number, number, number, number] = [0, 0, 0, 0, 0]
    for (const order of allOrders) {
      const group = groupOf(order.status)
      result[group] = (result[group] ?? 0) + 1
    }
    return result
  }, [allOrders])

  const rows = useMemo(() => {
    const current = TABS.find((item) => item.key === tab)
    if (!current || current.group === undefined) return allOrders
    return allOrders.filter((order) => groupOf(order.status) === current.group)
  }, [allOrders, tab])

  const columns = useMemo<GridColDef<Order>[]>(
    () => [
      {
        // cột ẩn, chỉ dùng để sắp xếp mặc định theo mức ưu tiên
        field: 'priority',
        headerName: 'Ưu tiên',
        type: 'number',
        valueGetter: (_value, row) => priorityKey(row),
        filterable: false,
        hideable: false,
      },
      {
        field: 'orderNumber',
        headerName: 'Đơn hàng',
        width: 120,
        filterable: false,
        renderCell: ({ row }) => (
          <Box sx={{ lineHeight: 1.35, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 800 }} noWrap title={row.orderNumber}>
              {shortOrderNumber(row.orderNumber)}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {row.items.length} sản phẩm
            </Typography>
            {row.items.some((item) => item.giftBoxConfigId) && (
              <Chip label="Hộp quà" size="small" color="secondary" variant="outlined" sx={{ height: 18, fontSize: 10, mt: 0.25 }} />
            )}
          </Box>
        ),
      },
      {
        field: 'customer',
        headerName: 'Khách hàng',
        flex: 1,
        minWidth: 130,
        filterable: false,
        sortable: false,
        valueGetter: (_value, row) => row.customer.fullName,
        renderCell: ({ row }) => (
          <Box sx={{ lineHeight: 1.35, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{row.customer.fullName}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {row.customer.email}
            </Typography>
          </Box>
        ),
      },
      {
        field: 'orderedAt',
        headerName: 'Ngày đặt',
        type: 'dateTime',
        width: 150,
        valueGetter: (_value, row) => new Date(row.orderedAt),
        renderCell: ({ row }) => (
          <Box sx={{ lineHeight: 1.35 }}>
            <Typography variant="body2">{formatDateTime(row.orderedAt)}</Typography>
            {row.status === 'PENDING_CONFIRMATION' && (
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'warning.dark' }}>
                Chờ {waitingLabel(row.orderedAt)}
              </Typography>
            )}
          </Box>
        ),
      },
      {
        field: 'totalAmount',
        headerName: 'Tổng tiền',
        type: 'number',
        width: 130,
        renderCell: ({ row }) => (
          <Typography variant="body2" sx={{ fontWeight: 800 }}>{formatCurrency(row.totalAmount)}</Typography>
        ),
      },
      {
        field: 'payment',
        headerName: 'Thanh toán',
        flex: 0.8,
        minWidth: 160,
        filterable: false,
        sortable: false,
        valueGetter: (_value, row) => row.payments.map((payment) => PAYMENT_STATUS_LABELS[payment.paymentStatus]).join(', '),
        renderCell: ({ row }) =>
          row.payments.length === 0 ? (
            <Typography variant="caption" color="text.secondary">Chưa có thanh toán</Typography>
          ) : (
            <Box sx={{ lineHeight: 1.35, minWidth: 0 }}>
              {row.payments.slice(0, 2).map((payment) => (
                <Typography key={payment.id} variant="caption" noWrap sx={{ display: 'block' }}>
                  <b>{PAYMENT_STAGE_LABELS[payment.paymentStage]}:</b> {PAYMENT_STATUS_LABELS[payment.paymentStatus]}
                  {' · '}
                  {PAYMENT_METHOD_LABELS[payment.paymentMethod]}
                </Typography>
              ))}
              {row.payments.length > 2 && (
                <Typography variant="caption" color="text.secondary">+{row.payments.length - 2} lần thanh toán khác</Typography>
              )}
            </Box>
          ),
      },
      {
        field: 'status',
        headerName: 'Trạng thái',
        type: 'singleSelect',
        valueOptions: STATUS_OPTIONS,
        width: 240,
        sortable: false,
        renderCell: ({ row }) => {
          const canUpdate = getNextStatuses(row.status).length > 0
          const isPending = row.status === 'PENDING_CONFIRMATION'
          return (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Chip
                size="small"
                label={ORDER_STATUS_LABELS[row.status]}
                color={orderStatusColor(row.status)}
                variant="filled"
                sx={{ fontWeight: 700 }}
              />
              {canUpdate && (
                <Button
                  size="small"
                  variant={isPending ? 'contained' : 'outlined'}
                  color={isPending ? 'warning' : 'primary'}
                  disabled={updatingId === row.id}
                  aria-label={`${isPending ? 'Duyệt' : 'Cập nhật trạng thái'} đơn ${row.orderNumber}`}
                  onClick={() => setStatusOrder(row)}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  {isPending ? 'Duyệt đơn' : 'Cập nhật'}
                </Button>
              )}
            </Stack>
          )
        },
      },
      {
        field: 'actions',
        headerName: '',
        width: 72,
        align: 'center',
        headerAlign: 'center',
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        renderCell: ({ row }) => (
          <Tooltip title="Xem chi tiết">
            <IconButton aria-label={`Xem chi tiết đơn ${row.orderNumber}`} onClick={() => setSelectedOrder(row)}>
              <VisibilityIcon />
            </IconButton>
          </Tooltip>
        ),
      },
    ],
    [updatingId],
  )

  const pendingCount = counts[0]
  const returnCount = counts[1]
  const isCustomSort = sortModel[0]?.field !== 'priority'

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          Quản lý đơn hàng
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Đơn cần duyệt luôn được xếp lên đầu, đơn chờ lâu nhất đứng trước.
        </Typography>
      </Box>

      {orders.error && (
        <Alert severity="error" action={<Button onClick={orders.reload}>Thử lại</Button>}>
          {orders.error}
        </Alert>
      )}

      {(pendingCount > 0 || returnCount > 0) && tab === 'all' && (
        <Alert
          severity="warning"
          variant="outlined"
          action={
            <Button color="warning" size="small" onClick={() => setTab(pendingCount > 0 ? 'pending' : 'return')}>
              Xử lý ngay
            </Button>
          }
        >
          {[
            pendingCount > 0 && `${pendingCount} đơn đang chờ duyệt`,
            returnCount > 0 && `${returnCount} yêu cầu trả hàng`,
          ].filter(Boolean).join(' · ')}
        </Alert>
      )}

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, value: TabKey) => setTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Lọc đơn theo nhóm trạng thái">
          {TABS.map((item) => {
            const count = item.group === undefined ? allOrders.length : counts[item.group] ?? 0
            return (
              <Tab
                key={item.key}
                value={item.key}
                label={
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <span>{item.label}</span>
                    <Chip
                      size="small"
                      label={count}
                      color={item.color}
                      variant={count > 0 && item.color !== 'default' ? 'filled' : 'outlined'}
                      sx={{ height: 20, fontWeight: 700 }}
                    />
                  </Stack>
                }
              />
            )
          })}
        </Tabs>
      </Box>

      {isCustomSort && (
        <Box>
          <Button size="small" onClick={() => setSortModel(DEFAULT_SORT)}>
            Quay lại thứ tự ưu tiên (chờ duyệt lên đầu)
          </Button>
        </Box>
      )}

      <Box sx={{ width: '100%' }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={orders.isLoading}
          autoHeight
          rowHeight={72}
          columnHeaderHeight={48}
          disableRowSelectionOnClick
          disableColumnSelector
          disableDensitySelector
          sortModel={sortModel}
          onSortModelChange={(model) => setSortModel(model.length > 0 ? model : DEFAULT_SORT)}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 25 } },
            columns: { columnVisibilityModel: { priority: false } },
          }}
          getRowClassName={({ row }) => `order-row order-row--${GROUP_TONE[groupOf(row.status)] ?? 'active'}`}
          localeText={viVN.components.MuiDataGrid.defaultProps.localeText}
          sx={(theme) => {
            // Cả hàng được tô nền theo nhóm trạng thái; không dùng đường kẻ dọc.
            const tone = (color: string, background: number) => ({
              bgcolor: alpha(color, background),
              '&:hover': { bgcolor: alpha(color, background + 0.08) },
            })
            return {
              bgcolor: 'background.paper',
              borderRadius: 2,
              '& .MuiDataGrid-columnHeaders': { bgcolor: alpha(theme.palette.text.primary, 0.06) },
              '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 800 },
              '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' },
              '& .MuiDataGrid-row.order-row--pending': tone(theme.palette.warning.main, 0.22),
              '& .MuiDataGrid-row.order-row--return': tone(theme.palette.secondary.main, 0.16),
              '& .MuiDataGrid-row.order-row--active': tone(theme.palette.info.main, 0.1),
              '& .MuiDataGrid-row.order-row--done': tone(theme.palette.success.main, 0.1),
              '& .MuiDataGrid-row.order-row--closed': {
                ...tone(theme.palette.text.primary, 0.05),
                '& .MuiDataGrid-cell': { opacity: 0.6 },
              },
            }
          }}
        />
      </Box>

      <OrderDetailDialog
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onChangeStatus={(order) => {
          setSelectedOrder(null)
          setStatusOrder(order)
        }}
      />
      <OrderStatusDialog
        key={statusOrder?.id ?? 'closed'}
        order={statusOrder}
        isSubmitting={statusOrder !== null && updatingId === statusOrder.id}
        onClose={() => setStatusOrder(null)}
        onConfirm={(order, status) => void handleStatusChange(order, status)}
      />
    </Stack>
  )
}