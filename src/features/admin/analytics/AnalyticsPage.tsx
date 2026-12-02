import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Grid from '@mui/material/Grid'
import LinearProgress from '@mui/material/LinearProgress'
import Skeleton from '@mui/material/Skeleton'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'
import { useState } from 'react'
import { formatCurrency } from '@/lib/format'
import { useAsync } from '@/lib/useAsync'
import { adminApi } from '../api/adminApi'
import { AreaChart } from '../components/charts/AreaChart'
import { BarList } from '../components/charts/BarList'
import { PageHeader } from '../components/PageHeader'
import { Panel } from '../components/Panel'

/* ---------- helpers ---------- */

function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function rangeLastDays(days: number) {
  const to = new Date()
  const from = new Date(to)
  from.setDate(from.getDate() - (days - 1))
  return { from: toDateInputValue(from), to: toDateInputValue(to) }
}

const PRESETS = [
  { label: '7 ngày', days: 7 },
  { label: '30 ngày', days: 30 },
  { label: '90 ngày', days: 90 },
]

function percent(part: number, total: number) {
  return total > 0 ? (part / total) * 100 : 0
}

/* ---------- page ---------- */

export function AnalyticsPage() {
  const [range, setRange] = useState(() => rangeLastDays(30))
  const [preset, setPreset] = useState<number | null>(30)

  const rangeError = !range.from || !range.to
    ? 'Vui lòng chọn ngày bắt đầu và ngày kết thúc.'
    : range.from > range.to
      ? 'Ngày bắt đầu không được sau ngày kết thúc.'
      : null

  const { data, error, isLoading, reload } = useAsync(
    () => rangeError ? Promise.reject(new Error(rangeError)) : adminApi.analytics(range.from, range.to),
    [range.from, range.to],
  )

  const applyPreset = (days: number | null) => {
    if (days === null) return
    setPreset(days)
    setRange(rangeLastDays(days))
  }

  const setCustom = (key: 'from' | 'to', value: string) => {
    setPreset(null)
    setRange((current) => ({ ...current, [key]: value }))
  }

  return (
    <Stack spacing={3}>
      <PageHeader title="Phân tích" subtitle="Doanh thu và đơn hàng theo khoảng thời gian" />

      {/* Bộ lọc thời gian */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
      >
        <ToggleButtonGroup
          exclusive
          size="small"
          value={preset}
          onChange={(_, value) => applyPreset(value)}
          aria-label="Khoảng thời gian nhanh"
        >
          {PRESETS.map((item) => (
            <ToggleButton key={item.days} value={item.days} sx={{ px: 2 }}>
              {item.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            size="small"
            type="date"
            label="Từ ngày"
            value={range.from}
            onChange={(event) => setCustom('from', event.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { 'aria-label': 'Từ ngày' } }}
          />
          <TextField
            size="small"
            type="date"
            label="Đến ngày"
            value={range.to}
            onChange={(event) => setCustom('to', event.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { 'aria-label': 'Đến ngày' } }}
          />
        </Stack>
      </Stack>

      {rangeError && <Alert severity="warning">{rangeError}</Alert>}
      {error && !rangeError && <Alert severity="error" action={<Button onClick={reload}>Thử lại</Button>}>{error}</Alert>}
      {isLoading && !data && <Skeleton variant="rounded" height={360} aria-label="Đang tải phân tích" />}

      {data && !rangeError && (
        <Grid container spacing={2} aria-busy={isLoading} sx={{ opacity: isLoading ? 0.6 : 1, transition: 'opacity .2s' }}>
          {/* KPI */}
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="Tổng doanh thu"
              value={formatCurrency(data.overview.totalRevenue)}
              note={`${data.overview.from} — ${data.overview.to}`}
              accent="primary.main"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="Giá trị đơn trung bình"
              value={formatCurrency(data.overview.averageOrderValue)}
              note="Trên mỗi đơn đã thanh toán"
              accent="success.main"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="Đơn đã thanh toán"
              value={`${data.overview.paidOrderCount} / ${data.overview.totalOrderCount}`}
              accent="info.main"
            >
              <PaidRate paid={data.overview.paidOrderCount} total={data.overview.totalOrderCount} />
            </KpiCard>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="Khách hàng"
              value={data.overview.customerCount}
              note="Khách có phát sinh trong kỳ"
              accent="warning.main"
            />
          </Grid>

          {/* Xu hướng */}
          <Grid size={12}>
            <Panel title="Xu hướng doanh thu theo ngày">
              <AreaChart
                data={data.dailyRevenue.map((point) => ({
                  date: point.date,
                  revenue: point.revenue,
                  orders: point.paidOrderCount,
                  paymentCount: point.paymentCount,
                }))}
              />
            </Panel>
          </Grid>

          {/* Cơ cấu doanh thu */}
          <Grid size={{ xs: 12, md: 5 }}>
            <Panel title="Cơ cấu theo phương thức thanh toán">
              <Donut
                data={data.byPaymentMethod.map((item) => ({
                  label: item.paymentMethod,
                  value: item.revenue,
                  hint: `${item.paidOrderCount} đơn`,
                }))}
                totalLabel="Tổng"
              />
            </Panel>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Panel title="Doanh thu theo danh mục">
              <BarList
                data={data.byCategory.map((item) => ({
                  label: item.categoryName,
                  value: item.revenue,
                  hint: `${item.unitsSold} sản phẩm đã bán · ${percent(item.revenue, data.overview.totalRevenue).toFixed(1)}% doanh thu`,
                }))}
                formatValue={formatCurrency}
              />
            </Panel>
          </Grid>

          {/* Sản phẩm */}
          <Grid size={{ xs: 12, lg: 7 }}>
            <Panel title="Top 10 sản phẩm">
              <TopProducts items={data.products.products.slice(0, 10)} />
            </Panel>
          </Grid>

          {/* Khách hàng */}
          <Grid size={{ xs: 12, lg: 5 }}>
            <Panel title="Khách hàng">
              <CustomerSection summary={data.customerSummary} />
            </Panel>
          </Grid>
        </Grid>
      )}
    </Stack>
  )
}

/* ---------- KPI ---------- */

function KpiCard({
  label,
  value,
  note,
  accent,
  children,
}: {
  label: string
  value: string | number
  note?: string
  accent: string
  children?: React.ReactNode
}) {
  return (
    <Box
      sx={{
        height: '100%',
        p: 2.5,
        borderRadius: 2,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        borderTop: 4,
        borderTopColor: accent,
      }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5, wordBreak: 'break-word' }}>
        {value}
      </Typography>
      {note && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          {note}
        </Typography>
      )}
      {children}
    </Box>
  )
}

function PaidRate({ paid, total }: { paid: number; total: number }) {
  const rate = percent(paid, total)
  return (
    <Box sx={{ mt: 1 }}>
      <LinearProgress variant="determinate" value={rate} sx={{ height: 8, borderRadius: 4 }} />
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
        Tỷ lệ thanh toán {rate.toFixed(1)}%
      </Typography>
    </Box>
  )
}

/* ---------- Donut (SVG thuần, không cần thư viện) ---------- */

type DonutItem = { label: string; value: number; hint?: string }

function Donut({ data, totalLabel }: { data: DonutItem[]; totalLabel: string }) {
  const theme = useTheme()
  const palette = [
    theme.palette.primary.main,
    theme.palette.success.main,
    theme.palette.warning.main,
    theme.palette.info.main,
    theme.palette.secondary.main,
    theme.palette.error.main,
  ]
  const total = data.reduce((sum, item) => sum + item.value, 0)

  if (data.length === 0 || total <= 0) {
    return <Typography color="text.secondary">Chưa có dữ liệu trong khoảng thời gian này.</Typography>
  }

  const size = 180
  const stroke = 28
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <Stack spacing={2} sx={{ alignItems: 'center' }}>
      <Box sx={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Biểu đồ tròn theo phương thức thanh toán">
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={theme.palette.action.hover} strokeWidth={stroke} />
            {data.map((item, index) => {
              const length = (item.value / total) * circumference
              const circle = (
                <circle
                  key={item.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={palette[index % palette.length]}
                  strokeWidth={stroke}
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                />
              )
              offset += length
              return circle
            })}
          </g>
        </svg>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            px: 3,
          }}
        >
          <Typography variant="caption" color="text.secondary">{totalLabel}</Typography>
          <Typography variant="subtitle2" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            {formatCurrency(total)}
          </Typography>
        </Box>
      </Box>

      <Stack spacing={1} sx={{ width: '100%' }}>
        {data.map((item, index) => (
          <Stack key={item.label} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: palette[index % palette.length], flexShrink: 0 }} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>{item.label}</Typography>
              {item.hint && <Typography variant="caption" color="text.secondary">{item.hint}</Typography>}
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>{percent(item.value, total).toFixed(1)}%</Typography>
              <Typography variant="caption" color="text.secondary">{formatCurrency(item.value)}</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
    </Stack>
  )
}

/* ---------- Top sản phẩm ---------- */

type ProductItem = {
  productName: string
  revenue: number
  unitsSold: number
  performanceSegment: string
}

function TopProducts({ items }: { items: ProductItem[] }) {
  if (items.length === 0) {
    return <Typography color="text.secondary">Chưa có dữ liệu trong khoảng thời gian này.</Typography>
  }
  const max = Math.max(...items.map((item) => item.revenue), 1)

  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Table size="small" aria-label="Top sản phẩm theo doanh thu">
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 40 }}>#</TableCell>
            <TableCell>Sản phẩm</TableCell>
            <TableCell align="right">Đã bán</TableCell>
            <TableCell sx={{ minWidth: 180 }}>Doanh thu</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item, index) => (
            <TableRow key={`${item.productName}-${index}`} hover>
              <TableCell sx={{ fontWeight: 700, color: index < 3 ? 'primary.main' : 'text.secondary' }}>
                {index + 1}
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.productName}</Typography>
                <Chip label={item.performanceSegment} size="small" variant="outlined" sx={{ mt: 0.5, height: 20, fontSize: 11 }} />
              </TableCell>
              <TableCell align="right">{item.unitsSold}</TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{formatCurrency(item.revenue)}</Typography>
                <LinearProgress
                  variant="determinate"
                  value={(item.revenue / max) * 100}
                  sx={{ height: 6, borderRadius: 3, mt: 0.5 }}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

/* ---------- Khách hàng ---------- */

type CustomerSummary = {
  newCustomers?: number
  returningCustomers?: number
  retentionRatePercent?: number
  averageCustomerLifetimeValue?: number
} | null | undefined

function CustomerSection({ summary }: { summary: CustomerSummary }) {
  const newCustomers = summary?.newCustomers ?? 0
  const returning = summary?.returningCustomers ?? 0
  const retention = summary?.retentionRatePercent ?? 0
  const ltv = summary?.averageCustomerLifetimeValue ?? 0
  const total = newCustomers + returning

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
        <Box sx={{ position: 'relative', display: 'inline-flex' }}>
          <CircularProgress variant="determinate" value={100} size={96} thickness={5} sx={{ color: 'action.hover' }} />
          <CircularProgress
            variant="determinate"
            value={Math.min(Math.max(retention, 0), 100)}
            size={96}
            thickness={5}
            sx={{ position: 'absolute', left: 0 }}
          />
          <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{retention}%</Typography>
          </Box>
        </Box>
        <Box>
          <Typography variant="body2" color="text.secondary">Tỷ lệ giữ chân</Typography>
          <Typography variant="caption" color="text.secondary">Khách quay lại mua hàng</Typography>
        </Box>
      </Stack>

      <Box>
        <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Khách mới vs. khách quay lại</Typography>
          <Typography variant="body2" color="text.secondary">{total} khách</Typography>
        </Stack>
        <Box sx={{ display: 'flex', height: 12, borderRadius: 6, overflow: 'hidden', bgcolor: 'action.hover' }}>
          <Box sx={{ width: `${percent(newCustomers, total)}%`, bgcolor: 'primary.main' }} />
          <Box sx={{ width: `${percent(returning, total)}%`, bgcolor: 'success.main' }} />
        </Box>
        <Stack direction="row" spacing={3} sx={{ mt: 1 }}>
          <Legend color="primary.main" label="Khách mới" value={newCustomers} />
          <Legend color="success.main" label="Quay lại" value={returning} />
        </Stack>
      </Box>

      <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
        <Typography variant="body2" color="text.secondary">Giá trị vòng đời trung bình</Typography>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatCurrency(ltv)}</Typography>
      </Box>
    </Stack>
  )
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color }} />
      <Typography variant="body2">{label}: <b>{value}</b></Typography>
    </Stack>
  )
}