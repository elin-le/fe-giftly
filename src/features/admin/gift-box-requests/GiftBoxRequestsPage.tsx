import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import Pagination from '@mui/material/Pagination'
import Paper from '@mui/material/Paper'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import { Check, ChevronDown, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { giftBoxApi } from '@/features/gift-builder/api/giftBoxApi'
import type { AdminGiftBoxRequestConfigInput, GiftBoxRequest, GiftBoxReviewStatus } from '@/features/gift-builder/types'
import { formatDateTime } from '@/lib/format'
import { useAsync } from '@/lib/useAsync'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Money } from '../components/Money'
import { PageHeader } from '../components/PageHeader'
import { useAdminAction } from '../hooks/useAdminAction'
import { useNotice } from '../hooks/useNotice'
import { GiftBoxRequestFormDialog } from './GiftBoxRequestFormDialog'
import { getImage, getProductHref, ProductThumb } from './productMedia'
import { RejectDialog } from './RejectDialog'
import { RequestDetail } from './RequestDetail'
import { REVIEW_STATUS_COLORS, REVIEW_STATUS_LABELS } from './requestRules'

const PAGE_SIZE = 20

type TabValue = GiftBoxReviewStatus | 'ALL'

/** Chờ duyệt đứng đầu và là tab mặc định. */
const TAB_ORDER: GiftBoxReviewStatus[] = ['PENDING', 'APPROVED', 'REVISION_REQUIRED', 'REJECTED']

const EMPTY_MESSAGES: Record<TabValue, string> = {
  PENDING: 'Không có yêu cầu nào đang chờ duyệt.',
  APPROVED: 'Chưa có yêu cầu nào đã duyệt.',
  REVISION_REQUIRED: 'Không có yêu cầu nào đang chờ khách chỉnh lại.',
  REJECTED: 'Chưa có yêu cầu nào bị từ chối.',
  ALL: 'Chưa có yêu cầu hộp quà nào.',
}

/** Admin xem, duyệt / từ chối và phân trang yêu cầu hộp quà tùy chỉnh. */
export function GiftBoxRequestsPage() {
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState<GiftBoxReviewStatus | ''>('PENDING')
  const requests = useAsync(() => giftBoxApi.listRequests({ page, size: PAGE_SIZE, ...(status && { status }) }), [page, status])
  // chỉ để hiện số lượng trên tab "Chờ duyệt"; tải lại mỗi khi danh sách đổi
  const pendingInfo = useAsync(() => giftBoxApi.listRequests({ page: 0, size: 1, status: 'PENDING' }), [requests.data])
  const notice = useNotice()
  const { isBusy, run } = useAdminAction(notice, requests.reload)
  const [openId, setOpenId] = useState<string | null>(null)
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [formTarget, setFormTarget] = useState<{ request?: GiftBoxRequest } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GiftBoxRequest | null>(null)
  const list: GiftBoxRequest[] = requests.data?.content ?? []
  const pendingTotal = pendingInfo.data?.totalElements ?? 0
  const activeTab: TabValue = status || 'ALL'

  const approve = (id: string) => void run(() => giftBoxApi.decide(id, { decision: 'APPROVED' }), 'Đã duyệt yêu cầu')

  const submitReject = async (note: string) => {
    if (!rejectId) return
    if (await run(() => giftBoxApi.decide(rejectId, { decision: 'REJECTED', note }), 'Đã từ chối — khách vẫn có thể chỉnh lại')) setRejectId(null)
  }

  const saveRequest = async (config: AdminGiftBoxRequestConfigInput, customerId: string | null) => {
    const request = formTarget?.request
    const success = request
      ? await run(() => giftBoxApi.updateRequest(request.id, config), 'Đã cập nhật cấu hình hộp quà')
      : customerId ? await run(() => giftBoxApi.createRequest({ customerId, ...config }), 'Đã tạo yêu cầu hộp quà') : false
    if (success) setFormTarget(null)
  }

  const removeRequest = async () => {
    if (!deleteTarget) return
    if (await run(() => giftBoxApi.deleteRequest(deleteTarget.id), 'Đã xóa yêu cầu hộp quà')) setDeleteTarget(null)
  }

  const changeTab = (value: TabValue) => {
    setStatus(value === 'ALL' ? '' : value)
    setPage(0)
    setOpenId(null)
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Yêu cầu hộp quà"
        subtitle={requests.data
          ? `${requests.data.totalElements} yêu cầu${status ? ` · ${REVIEW_STATUS_LABELS[status].toLowerCase()}` : ''}`
          : 'Xem và xử lý yêu cầu hộp quà của khách hàng'}
        actions={<Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setFormTarget({})}>Tạo yêu cầu</Button>}
      />

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={activeTab} onChange={(_event, value: TabValue) => changeTab(value)} variant="scrollable" scrollButtons="auto" aria-label="Lọc yêu cầu theo trạng thái">
          {TAB_ORDER.map((value) => (
            <Tab
              key={value}
              value={value}
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: `${REVIEW_STATUS_COLORS[value]}.main` }} />
                  <span>{REVIEW_STATUS_LABELS[value]}</span>
                  {value === 'PENDING' && pendingTotal > 0 && <Chip size="small" color="warning" label={pendingTotal} sx={{ height: 20, fontWeight: 800 }} />}
                </Stack>
              }
            />
          ))}
          <Tab value="ALL" label="Tất cả" />
        </Tabs>
      </Box>

      {requests.error && <Alert severity="error" action={<Button onClick={requests.reload}>Thử lại</Button>}>{requests.error}</Alert>}
      {requests.isLoading && !requests.data && <Skeleton variant="rounded" height={140} />}
      {!requests.isLoading && !requests.error && list.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>{EMPTY_MESSAGES[activeTab]}</Typography>
      )}

      {list.map((request) => {
        const { view, customer } = request
        const color = REVIEW_STATUS_COLORS[view.reviewStatus]
        const isPending = view.reviewStatus === 'PENDING'
        const isOpen = openId === request.id
        const productCount = view.items.filter((line) => line.role === 'PRODUCT').length
        const extraCount = view.items.length - productCount
        return (
          <Paper
            key={request.id}
            variant="outlined"
            sx={(theme) => ({
              overflow: 'hidden',
              borderColor: isPending ? theme.palette.warning.main : 'divider',
              bgcolor: isPending ? alpha(theme.palette.warning.main, 0.06) : 'background.paper',
              boxShadow: `inset ${isPending ? 6 : 4}px 0 0 ${theme.palette[color].main}`,
            })}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ p: 2, pl: 3, alignItems: { md: 'center' } }}>
              <ThumbStrip request={request} />

              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography sx={{ fontWeight: 800 }}>{customer.fullName}</Typography>
                  <Chip size="small" color={color} variant={isPending ? 'filled' : 'outlined'} label={REVIEW_STATUS_LABELS[view.reviewStatus]} sx={{ fontWeight: 700 }} />
                </Stack>
                <Typography variant="body2" noWrap>
                  {view.box.productName}{view.box.optionLabel ? ` (${view.box.optionLabel})` : ''}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {productCount} sản phẩm{extraCount > 0 ? ` · ${extraCount} phụ kiện/thiệp` : ''}
                  {' · '}{request.orderNumber ? `đơn ${request.orderNumber}` : 'yêu cầu mới'}
                  {' · '}cập nhật {formatDateTime(request.updatedAt)}
                </Typography>
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', whiteSpace: 'nowrap' }}>
                <Money amount={view.price} />
              </Typography>

              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                {isPending && (
                  <>
                    <Button size="small" variant="contained" color="success" disabled={isBusy} startIcon={<Check size={16} />} onClick={() => approve(request.id)}>Duyệt</Button>
                    <Button size="small" variant="outlined" color="error" disabled={isBusy} startIcon={<X size={16} />} onClick={() => setRejectId(request.id)}>Từ chối</Button>
                  </>
                )}
                <Button
                  size="small"
                  aria-expanded={isOpen}
                  endIcon={<ChevronDown size={16} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />}
                  onClick={() => setOpenId(isOpen ? null : request.id)}
                >
                  {isOpen ? 'Thu gọn' : 'Chi tiết'}
                </Button>
              </Stack>
            </Stack>

            <Collapse in={isOpen} unmountOnExit>
              <RequestDetail
                request={request}
                isBusy={isBusy}
                onApprove={() => approve(request.id)}
                onReject={() => setRejectId(request.id)}
                onEdit={() => setFormTarget({ request })}
                onDelete={() => setDeleteTarget(request)}
              />
            </Collapse>
          </Paper>
        )
      })}

      {requests.data && requests.data.totalPages > 1 && (
        <Pagination
          count={requests.data.totalPages}
          page={page + 1}
          onChange={(_event, next) => setPage(next - 1)}
          color="primary"
          sx={{ alignSelf: 'center' }}
        />
      )}

      <RejectDialog
        key={rejectId ?? 'none'}
        open={rejectId !== null}
        decision="REJECTED"
        isBusy={isBusy}
        onSubmit={(note) => void submitReject(note)}
        onClose={() => setRejectId(null)}
      />
      <GiftBoxRequestFormDialog
        key={formTarget ? formTarget.request?.id ?? 'new' : 'closed'}
        open={formTarget !== null}
        request={formTarget?.request}
        isSaving={isBusy}
        onSubmit={(config, customerId) => void saveRequest(config, customerId)}
        onClose={() => setFormTarget(null)}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Xóa yêu cầu hộp quà?"
        message="Yêu cầu sẽ bị xóa vĩnh viễn. Nếu đã được dùng trong đơn hàng, BE sẽ từ chối thao tác này."
        confirmLabel="Xóa yêu cầu"
        isBusy={isBusy}
        onConfirm={() => void removeRequest()}
        onCancel={() => setDeleteTarget(null)}
      />
    </Stack>
  )
}

/** Ảnh hộp (lớn) và vài món bên trong (nhỏ) để nhìn lướt biết yêu cầu gồm gì. */
function ThumbStrip({ request }: { request: GiftBoxRequest }) {
  const { box, items } = request.view
  const shown = items.slice(0, 3)
  const rest = items.length - shown.length
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexShrink: 0 }}>
      <ProductThumb src={getImage(box)} alt={box.productName} size={64} href={getProductHref(box)} />
      {shown.map((line, index) => (
        <ProductThumb key={`${line.variantId}-${index}`} src={getImage(line)} alt={line.productName} size={44} href={getProductHref(line)} />
      ))}
      {rest > 0 && <Chip size="small" label={`+${rest}`} />}
    </Stack>
  )
}