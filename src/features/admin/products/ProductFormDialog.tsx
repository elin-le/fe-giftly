import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { useEffect, useMemo, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { notify } from '@/lib/notify'
import type { Category, Product, ProductInput } from '@/features/products/types'
import { buildVariantCandidates } from './form/bundleCandidates'
import { collectFormIssues, type FormIssue, type SectionId } from './form/formIssues'
import { FormSection } from './form/FormSection'
import { GeneralSection } from './form/GeneralSection'
import { ImagesSection } from './form/ImagesSection'
import { OptionsSection } from './form/OptionsSection'
import { VariantsSection } from './form/VariantsSection'
import { productFormSchema, toFormValues, toProductInput, type ProductFormInput, type ProductFormValues } from './productFormSchema'

const PREVIEW_ISSUES = 3

interface ProductFormDialogProps {
  open: boolean
  /** Phần cần cuộn tới khi mở ở chế độ sửa (mặc định: đầu form). */
  focusSection?: SectionId
  /** Có giá trị → chế độ sửa; undefined → chế độ tạo mới. */
  product?: Product
  categories: Category[]
  /** Toàn bộ sản phẩm, để chọn thành phần/lựa chọn cho set quà. */
  products?: Product[]
  isSaving: boolean
  onSubmit: (input: ProductInput) => void
  onClose: () => void
}

const scrollToSection = (id: SectionId) => document.getElementById(`product-section-${id}`)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })

/** Thêm/sửa sản phẩm trên một hộp thoại duy nhất, cuộn qua 4 phần; thiếu/sai gì sẽ được liệt kê trước khi gửi đi. */
export function ProductFormDialog({ open, product, focusSection, categories, products = [], isSaving, onSubmit, onClose }: ProductFormDialogProps) {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const [issues, setIssues] = useState<FormIssue[]>([])

  const methods = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: toFormValues(product),
  })
  const { handleSubmit, reset } = methods

  // Nạp lại dữ liệu mỗi lần mở dialog (tạo mới hoặc sửa sản phẩm khác)
  useEffect(() => {
    if (!open) return
    reset(toFormValues(product))
    setIssues([])
    if (focusSection) setTimeout(() => scrollToSection(focusSection), 150)
  }, [open, product, focusSection, reset])

  const candidates = useMemo(() => buildVariantCandidates(products, product?.id), [products, product?.id])
  const sectionHasIssue = (id: SectionId) => issues.some((issue) => issue.section === id)

  const submit = handleSubmit(
    (values) => {
      setIssues([])
      onSubmit(toProductInput(values))
    },
    (errors) => {
      const found = collectFormIssues(errors)
      setIssues(found)
      notify.error(`Chưa lưu được: còn ${found.length} mục cần bổ sung`, {
        description: found.slice(0, PREVIEW_ISSUES).map((issue) => `${issue.label}: ${issue.message}`).join('\n') + (found.length > PREVIEW_ISSUES ? `\n… và ${found.length - PREVIEW_ISSUES} mục khác` : ''),
      })
      if (found[0]) scrollToSection(found[0].section)
    },
  )

  return (
    <Dialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="md" fullScreen={isMobile} scroll="paper">
      <FormProvider {...methods}>
        <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
          <DialogTitle>{product ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={4} sx={{ pt: 1 }}>
              {issues.length > 0 && (
                <Alert severity="error" role="alert">
                  Vui lòng bổ sung trước khi lưu:
                  <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                    {issues.map((issue) => (
                      <li key={issue.path}>
                        <b>{issue.label}</b>: {issue.message}
                      </li>
                    ))}
                  </Box>
                </Alert>
              )}
              <FormSection id="general" step={1} title="Thông tin chung" hasError={sectionHasIssue('general')}>
                <GeneralSection categories={categories} />
              </FormSection>
              <Divider />
              <FormSection id="images" step={2} title="Ảnh sản phẩm" hasError={sectionHasIssue('images')}>
                <ImagesSection />
              </FormSection>
              <Divider />
              <FormSection id="options" step={3} title="Tuỳ chọn (màu, kích cỡ…)" hasError={sectionHasIssue('options')}>
                <OptionsSection />
              </FormSection>
              <Divider />
              <FormSection id="variants" step={4} title="Biến thể (SKU, giá, tồn kho)" hasError={sectionHasIssue('variants')}>
                <VariantsSection candidates={candidates} />
              </FormSection>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose} disabled={isSaving}>
              Huỷ
            </Button>
            <Button type="submit" variant="contained" disabled={isSaving}>
              {isSaving ? 'Đang lưu…' : 'Lưu'}
            </Button>
          </DialogActions>
        </form>
      </FormProvider>
    </Dialog>
  )
}
