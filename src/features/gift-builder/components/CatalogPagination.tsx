import { Button } from '@/components/ui/button'
import { getCatalogPageCount } from '../catalogPagination'

interface CatalogPaginationProps {
  label: string
  totalItems: number
  page: number
  onPageChange: (page: number) => void
}

export function CatalogPagination({ label, totalItems, page, onPageChange }: CatalogPaginationProps) {
  const pageCount = getCatalogPageCount(totalItems)
  if (pageCount <= 1) return null

  return (
    <nav aria-label={`Phân trang ${label}`} className="flex flex-wrap items-center justify-center gap-3">
      <Button variant="outline" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
        Trang trước
      </Button>
      <span aria-live="polite" className="text-sm text-muted-foreground">
        Trang {page + 1} / {pageCount} · {totalItems} lựa chọn
      </span>
      <Button variant="outline" disabled={page >= pageCount - 1} onClick={() => onPageChange(page + 1)}>
        Trang sau
      </Button>
    </nav>
  )
}
