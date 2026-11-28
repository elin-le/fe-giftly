import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Grid from '@mui/material/Grid'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { formatCurrency } from '@/lib/format'
import { useAsync } from '@/lib/useAsync'
import { adminApi } from '../api/adminApi'
import { AreaChart } from '../components/charts/AreaChart'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function initialRange() {
  const to = new Date()
  const from = new Date(to)
  from.setDate(from.getDate() - 29)
  return { from: toDateInputValue(from), to: toDateInputValue(to) }
}

export function AnalyticsPage() {
  const [range, setRange] = useState(initialRange)
  const rangeError = !range.from || !range.to
    ? 'Vui lòng chọn ngày bắt đầu và ngày kết thúc.'
    : range.from > range.to
      ? 'Ngày bắt đầu không được sau ngày kết thúc.'
      : null
  const { data, error, isLoading, reload } = useAsync(
    () => rangeError ? Promise.reject(new Error(rangeError)) : adminApi.analytics(range.from, range.to),
    [range.from, range.to],
  )

  return (
    <Stack spacing={3}>
      <PageHeader title="Phân tích" subtitle="Doanh thu và đơn hàng theo khoảng thời gian" />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField
          type="date"
          label="Từ ngày"
          value={range.from}
          onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { 'aria-label': 'Từ ngày' } }}
        />
        <TextField
          type="date"
          label="Đến ngày"
          value={range.to}
          onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { 'aria-label': 'Đến ngày' } }}
        />
      </Stack>
      {rangeError && <Alert severity="warning">{rangeError}</Alert>}
      {error && !rangeError && <Alert severity="error" action={<Button onClick={reload}>Thử lại</Button>}>{error}</Alert>}
      {isLoading && !data && <Skeleton variant="rounded" height={360} aria-label="Đang tải phân tích" />}
      {data && !rangeError && (
        <Grid container spacing={2} aria-busy={isLoading}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Metric label="Tổng doanh thu" value={formatCurrency(data.overview.totalRevenue)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Metric label="Giá trị đơn trung bình" value={formatCurrency(data.overview.averageOrderValue)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Metric label="Đơn đã thanh toán" value={`${data.overview.paidOrderCount} / ${data.overview.totalOrderCount}`} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <Metric label="Khách hàng" value={data.overview.customerCount} />
          </Grid>
          <Grid size={12}>
            <Panel title={`Doanh thu theo ngày · ${data.overview.from} — ${data.overview.to}`}>
              <AreaChart data={data.dailyRevenue.map((point) => ({
                date: point.date,
                revenue: point.revenue,
                orders: point.paidOrderCount,
                paymentCount: point.paymentCount,
              }))} />
            </Panel>
          </Grid>
        </Grid>
      )}
    </Stack>
  )
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <Panel title={label}>
      <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>{value}</Typography>
    </Panel>
  )
}
