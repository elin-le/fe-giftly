import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import { useMemo, useRef, useState } from 'react'
import { adminApi } from '@/features/admin/api/adminApi'
import type { AdminCustomer } from '@/features/admin/management/types'
import { productsApi } from '@/features/products/api/productsApi'
import { useAsync } from '@/lib/useAsync'
import type { AdminGiftBoxRequestConfigInput, GiftBoxRequest } from '@/features/gift-builder/types'
import { GiftBoxRequestLines, type GiftBoxRequestLine } from './GiftBoxRequestLines'
import { getRequestVariantOptions } from './giftBoxRequestFormRules'
import { SearchSelect } from './SearchSelect'

interface GiftBoxRequestFormDialogProps {
  open: boolean
  request?: GiftBoxRequest
  isSaving: boolean
  onSubmit: (config: AdminGiftBoxRequestConfigInput, customerId: string | null) => void
  onClose: () => void
}

const emptyItem = (id: number): GiftBoxRequestLine => ({ id, productVariantId: '', quantity: 1 })

export function GiftBoxRequestFormDialog({ open, request, isSaving, onSubmit, onClose }: GiftBoxRequestFormDialogProps) {
  const products = useAsync(() => open ? productsApi.list() : Promise.resolve([]), [open])
  const customers = useAsync(() => open && !request ? adminApi.customers() : Promise.resolve([]), [open, request])
  const variants = useMemo(() => getRequestVariantOptions(products.data ?? []), [products.data])
  const boxVariants = variants.filter((variant) => variant.productType === 'READY_MADE_GIFT_BOX')
  const itemVariants = variants.filter((variant) => variant.productType === 'REGULAR')
  const componentVariants = variants.filter((variant) => variant.productType !== 'REGULAR' && variant.productType !== 'READY_MADE_GIFT_BOX')
  const customerOptions = useMemo(
    () => (customers.data ?? []).map((customer: AdminCustomer) => ({
      id: customer.id,
      label: `${customer.fullName} · ${customer.email}`,
      searchText: `${customer.fullName} ${customer.email}`,
    })),
    [customers.data],
  )
  const [customerId, setCustomerId] = useState(request?.customer.id ?? '')
  const [boxVariantId, setBoxVariantId] = useState(request?.view.box.variantId ?? '')
  const [items, setItems] = useState<GiftBoxRequestLine[]>(() => request?.view.items.filter((line) => line.role === 'PRODUCT').map((line, index) => ({
    id: index,
    productVariantId: line.variantId,
    quantity: line.quantity,
  })) ?? [])
  const [components, setComponents] = useState<GiftBoxRequestLine[]>(() => request?.view.items.filter((line) => line.role !== 'PRODUCT').map((line, index) => ({
    id: request.view.items.length + index,
    productVariantId: line.variantId,
    quantity: 1,
  })) ?? [])
  const [error, setError] = useState<string | null>(null)
  const nextId = useRef(request?.view.items.length ?? 0)

  const submit = () => {
    if (!request && !customerId) return setError('Vui lòng chọn khách hàng.')
    if (!boxVariantId) return setError('Vui lòng chọn hộp quà.')
    if (items.some((item) => !item.productVariantId || !Number.isInteger(item.quantity) || item.quantity < 1)) {
      return setError('Vui lòng chọn sản phẩm và nhập số lượng hợp lệ.')
    }
    if (components.some((component) => !component.productVariantId)) return setError('Vui lòng chọn đầy đủ phụ kiện/thiệp.')

    setError(null)
    onSubmit(
      {
        boxVariantId,
        components: components.map(({ productVariantId }) => ({ productVariantId })),
        items: items.map(({ productVariantId, quantity }) => ({ productVariantId, quantity })),
      },
      request ? null : customerId,
    )
  }

  const updateRow = (rows: GiftBoxRequestLine[], setRows: (rows: GiftBoxRequestLine[]) => void, id: number, patch: Partial<GiftBoxRequestLine>) =>
    setRows(rows.map((row) => row.id === id ? { ...row, ...patch } : row))

  return (
    <Dialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle>{request ? 'Chỉnh sửa yêu cầu hộp quà' : 'Tạo yêu cầu hộp quà'}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5} sx={{ pt: 0.5 }}>
          {(products.error || customers.error) && (
            <Alert severity="error" action={<Button size="small" onClick={() => { products.reload(); customers.reload() }}>Thử lại</Button>}>
              {products.error ?? customers.error}
            </Alert>
          )}
          {!request && (
            <SearchSelect
              id="gift-box-request-customer"
              label="Khách hàng"
              placeholder="Tìm theo tên hoặc email…"
              options={customerOptions}
              value={customerId}
              onChange={setCustomerId}
              loading={customers.isLoading}
            />
          )}
          <SearchSelect
            id="gift-box-request-box"
            label="Hộp quà"
            placeholder="Tìm hộp quà theo tên, biến thể, SKU…"
            options={boxVariants}
            value={boxVariantId}
            onChange={setBoxVariantId}
            loading={products.isLoading}
          />
          <GiftBoxRequestLines
            title="Sản phẩm"
            label="Sản phẩm trong hộp"
            addLabel="Thêm sản phẩm"
            rows={items}
            options={itemVariants}
            includeQuantity
            onAdd={() => setItems((rows) => [...rows, emptyItem(nextId.current++)])}
            onVariantChange={(id, productVariantId) => updateRow(items, setItems, id, { productVariantId })}
            onQuantityChange={(id, quantity) => updateRow(items, setItems, id, { quantity })}
            onRemove={(id) => setItems((rows) => rows.filter((row) => row.id !== id))}
          />
          <GiftBoxRequestLines
            title="Phụ kiện / thiệp"
            label="Phụ kiện và thiệp"
            addLabel="Thêm phụ kiện"
            rows={components}
            options={componentVariants}
            onAdd={() => setComponents((rows) => [...rows, emptyItem(nextId.current++)])}
            onVariantChange={(id, productVariantId) => updateRow(components, setComponents, id, { productVariantId })}
            onRemove={(id) => setComponents((rows) => rows.filter((row) => row.id !== id))}
          />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={isSaving}>Hủy</Button>
        <Button variant="contained" onClick={submit} disabled={isSaving || products.isLoading || (!request && customers.isLoading)}>
          {isSaving ? 'Đang lưu…' : 'Lưu yêu cầu'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}