import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import type { ReactNode } from 'react'
import type { SectionId } from './formIssues'

interface FormSectionProps {
  id: SectionId
  step: number
  title: string
  hasError: boolean
  children: ReactNode
}

/** Một phần của form sản phẩm (cuộn trên cùng một trang thay cho tab). `id` để cuộn tới khi có lỗi. */
export function FormSection({ id, step, title, hasError, children }: FormSectionProps) {
  return (
    <Box component="section" id={`product-section-${id}`} aria-labelledby={`product-section-${id}-title`} sx={{ scrollMarginTop: 16 }}>
      <Typography id={`product-section-${id}-title`} variant="h6" component="h3" color={hasError ? 'error' : 'text.primary'} sx={{ mb: 2 }}>
        {step}. {title}
      </Typography>
      {children}
    </Box>
  )
}
