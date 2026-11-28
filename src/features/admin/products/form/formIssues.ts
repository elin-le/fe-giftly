import type { FieldErrors } from 'react-hook-form'

export type SectionId = 'general' | 'images' | 'options' | 'variants'

export interface FormIssue {
  /** Đường dẫn trường, vd. `variants.0.price`. */
  path: string
  section: SectionId
  /** Nhãn dễ đọc, vd. "Biến thể 1 › Giá". */
  label: string
  message: string
}

const GENERAL = new Set(['name', 'description', 'categoryId', 'productType', 'status', 'isCustomBoxEligible'])

const LABELS: Record<string, string> = {
  name: 'Tên sản phẩm', description: 'Mô tả', categoryId: 'Danh mục', productType: 'Loại sản phẩm', status: 'Trạng thái',
  images: 'Ảnh', secureUrl: 'Ảnh', publicId: 'Ảnh', options: 'Tuỳ chọn', values: 'Giá trị', value: 'Giá trị', colorHex: 'Mã màu',
  variants: 'Biến thể', sku: 'SKU', price: 'Giá', stockQuantity: 'Tồn kho', length: 'Chiều dài', width: 'Chiều rộng', height: 'Chiều cao',
  weightValue: 'Khối lượng', shelfLifeHours: 'Hạn dùng (giờ)', returnPolicy: 'Đổi trả', advancePaymentPercent: '% đặt cọc',
  innerLength: 'Lòng hộp - dài', innerWidth: 'Lòng hộp - rộng', innerHeight: 'Lòng hộp - cao', maxWeightValue: 'Tải trọng',
  components: 'Thành phần', optionGroups: 'Nhóm lựa chọn', quantity: 'Số lượng', componentVariantId: 'Thành phần', productVariantId: 'Sản phẩm',
  minSelections: 'Tối thiểu', maxSelections: 'Tối đa', fixedPrice: 'Giá cố định',
}

const SKIP = new Set(['ref', 'type', 'types', 'message'])
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

const sectionOf = (root: string): SectionId => (GENERAL.has(root) ? 'general' : root === 'images' ? 'images' : root === 'options' ? 'options' : 'variants')

function toLabel(path: string[]): string {
  const parts: string[] = []
  path.forEach((segment, i) => {
    if (/^\d+$/.test(segment)) return
    const index = path[i + 1] !== undefined && /^\d+$/.test(path[i + 1]!) ? ` ${Number(path[i + 1]) + 1}` : ''
    parts.push(`${LABELS[segment] ?? segment}${index}`)
  })
  return parts.join(' › ')
}

/** Làm phẳng cây lỗi của react-hook-form thành danh sách "trường nào sai/thiếu" để báo người dùng trước khi gửi. */
export function collectFormIssues(errors: FieldErrors): FormIssue[] {
  const issues: FormIssue[] = []
  const walk = (node: Record<string, unknown>, path: string[]) => {
    for (const [key, value] of Object.entries(node)) {
      if (SKIP.has(key) || !isRecord(value)) continue
      const next = [...path, key]
      if (typeof value.message === 'string' && value.message) {
        issues.push({ path: next.join('.'), section: sectionOf(next[0]!), label: toLabel(next), message: value.message })
      }
      walk(value, next)
    }
  }
  walk(errors as Record<string, unknown>, [])
  // Cùng một ảnh thiếu cả publicId lẫn secureUrl chỉ cần báo một lần.
  return issues.filter((issue, i) => issues.findIndex((other) => other.label === issue.label && other.message === issue.message) === i)
}
