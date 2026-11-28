import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Collapse from '@mui/material/Collapse'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Pagination from '@mui/material/Pagination'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { giftBoxApi } from '@/features/gift-builder/api/giftBoxApi'
import { GIFT_BOX_REVIEW_STATUSES, type AdminGiftBoxRequestConfigInput, type GiftBoxRequest, type GiftBoxReviewStatus } from '@/features/gift-builder/types'
import { formatDateTime } from '@/lib/format'
import { useAsync } from '@/lib/useAsync'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PageHeader } from '../components/PageHeader'
import { useAdminAction } from '../hooks/useAdminAction'
import { useNotice } from '../hooks/useNotice'
import { RejectDialog } from './RejectDialog'
import { GiftBoxRequestFormDialog } from './GiftBoxRequestFormDialog'
import { RequestDetail } from './RequestDetail'
import { REVIEW_STATUS_COLORS, REVIEW_STATUS_LABELS } from './requestRules'

const PAGE_SIZE = 20

/** Admin xem, cập nhật trạng thái và phân trang yêu cầu hộp quà tùy chỉnh. */
export function GiftBoxRequestsPage() {
  const [page, setPage] = useState(0)
  const [status, setStatus] = useState<GiftBoxReviewStatus | ''>('')
  const requests = useAsync(() => giftBoxApi.listRequests({ page, size: PAGE_SIZE, ...(status && { status }) }), [page, status])
  const notice = useNotice()
  const { isBusy, run } = useAdminAction(notice, requests.reload)
  const [openId, setOpenId] = useState<string | null>(null)
  const [pendingDecision, setPendingDecision] = useState<{ id: string; decision: 'REJECTED' | 'REVISION_REQUIRED' } | null>(null)
  const [formTarget, setFormTarget] = useState<{ request?: GiftBoxRequest } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GiftBoxRequest | null>(null)
  const list: GiftBoxRequest[] = requests.data?.content ?? []
  const pending = list.filter((request) => request.view.reviewStatus === 'PENDING').length

  const submitDecision = async (note: string) => {
    if (!pendingDecision) return
    const { id, decision } = pendingDecision
    const message = decision === 'REJECTED' ? 'Đã từ chối — khách vẫn có thể chỉnh lại' : 'Đã gửi yêu cầu chỉnh sửa cho khách'
    if (await run(() => giftBoxApi.decide(id, { decision, note }), message)) setPendingDecision(null)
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

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Yêu cầu hộp quà"
        subtitle={requests.data ? `${requests.data.totalElements} yêu cầu · ${pending} đang chờ trên trang này` : 'Xem và xử lý yêu cầu hộp quà của khách hàng'}
        actions={<Button variant="contained" startIcon={<Plus size={18} />} onClick={() => setFormTarget({})}>Tạo yêu cầu</Button>}
      />
      <FormControl size="small" sx={{ maxWidth: 280 }}>
        <InputLabel id="gift-box-request-status-label">Trạng thái</InputLabel>
        <Select
          labelId="gift-box-request-status-label"
          label="Trạng thái"
          value={status}
          onChange={(event) => {
            const value = event.target.value
            setStatus(GIFT_BOX_REVIEW_STATUSES.find((candidate) => candidate === value) ?? '')
            setPage(0)
          }}
        >
          <MenuItem value="">Tất cả</MenuItem>
          {GIFT_BOX_REVIEW_STATUSES.map((value) => <MenuItem key={value} value={value}>{REVIEW_STATUS_LABELS[value]}</MenuItem>)}
        </Select>
      </FormControl>
      {requests.error && <Alert severity="error" action={<Button onClick={requests.reload}>Thử lại</Button>}>{requests.error}</Alert>}
      {requests.isLoading && !requests.data && <Skeleton variant="rounded" height={140} />}
      {!requests.isLoading && !requests.error && list.length === 0 && <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>Chưa có yêu cầu hộp quà nào.</Typography>}
      {list.map((request) => {
        const { view, customer } = request
        const isPending = view.reviewStatus === 'PENDING'
        return (
          <Paper key={request.id} variant="outlined" sx={{ overflow: 'hidden', ...(isPending && { borderColor: 'warning.main', boxShadow: (t) => `inset 5px 0 0 ${t.palette.warning.main}` }) }}>
            <Stack direction="row" spacing={2} sx={{ p: 2, alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip size="small" color={REVIEW_STATUS_COLORS[view.reviewStatus]} label={REVIEW_STATUS_LABELS[view.reviewStatus]} />
              <Typography sx={{ fontWeight: 800, flex: 1, minWidth: 160 }}>{customer.fullName}{request.orderNumber ? ` · đơn ${request.orderNumber}` : ' · yêu cầu mới'}</Typography>
              <Typography sx={{ fontWeight: 700 }}>{view.box.productName} · {view.price.toLocaleString('vi-VN')} ₫</Typography>
              <Typography variant="body2" color="text.secondary">{formatDateTime(request.updatedAt)}</Typography>
              <Button size="small" aria-expanded={openId === request.id} onClick={() => setOpenId(openId === request.id ? null : request.id)}>{openId === request.id ? 'Thu gọn' : 'Xem chi tiết'}</Button>
            </Stack>
            <Collapse in={openId === request.id} unmountOnExit>
              <RequestDetail
                request={request}
                isBusy={isBusy}
                onApprove={() => void run(() => giftBoxApi.decide(request.id, { decision: 'APPROVED' }), 'Đã duyệt yêu cầu')}
                onReject={() => setPendingDecision({ id: request.id, decision: 'REJECTED' })}
                onRequestRevision={() => setPendingDecision({ id: request.id, decision: 'REVISION_REQUIRED' })}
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
      <RejectDialog key={pendingDecision ? `${pendingDecision.id}-${pendingDecision.decision}` : 'none'} open={pendingDecision !== null} decision={pendingDecision?.decision ?? 'REJECTED'} isBusy={isBusy} onSubmit={(note) => void submitDecision(note)} onClose={() => setPendingDecision(null)} />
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
