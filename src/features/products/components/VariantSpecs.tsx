import { formatDimensions, formatWeight } from '@/features/gift-builder/fit'
import { formatCurrency } from '@/lib/format'
import { getVariantAttributes } from '../productRules'
import { PRODUCT_STATUS_LABELS, RETURN_POLICY_LABELS, type Product, type ProductVariant } from '../types'

const missing = 'Chưa cập nhật'

/** Thông tin chi tiết của SKU đang chọn; giá trị chưa có được nêu rõ thay vì ẩn khỏi giao diện. */
export function VariantSpecs({ product, variant }: { product: Product; variant: ProductVariant }) {
  const policy = variant.policy
  const rows: Array<[string, string]> = [
    ['Mã SKU', variant.sku],
    ['Giá', formatCurrency(variant.price)],
    ['Tồn kho', String(variant.stockQuantity)],
    ['Trạng thái', PRODUCT_STATUS_LABELS[variant.status]],
    ...Object.entries(getVariantAttributes(product, variant)),
    ['Kích thước', variant.dimensions ? formatDimensions(variant.dimensions) : missing],
    ['Khối lượng', variant.weight ? formatWeight(variant.weight) : missing],
  ]

  if (product.productType === 'READY_MADE_GIFT_BOX') {
    rows.push(
      ['Lòng hộp', variant.giftBoxDetail?.inner ? formatDimensions(variant.giftBoxDetail.inner) : missing],
      ['Tải tối đa', variant.giftBoxDetail?.maxWeight ? formatWeight(variant.giftBoxDetail.maxWeight) : missing],
    )
  }

  rows.push(
    ['Hàng dễ hỏng', policy ? (policy.isPerishable ? 'Có' : 'Không') : 'Không áp dụng'],
    ['Hạn dùng', policy?.shelfLifeHours == null ? 'Không áp dụng' : `${policy.shelfLifeHours} giờ`],
    ['Đổi trả', policy ? (policy.returnPolicy ? RETURN_POLICY_LABELS[policy.returnPolicy] : 'Chưa quy định') : 'Không áp dụng'],
    ['Đặt cọc', policy ? (policy.advancePaymentPercent === null ? 'Không đặt cọc' : `${policy.advancePaymentPercent}%`) : 'Không áp dụng'],
  )

  return (
    <dl aria-label={`Thông tin SKU ${variant.sku}`} className="grid grid-cols-[minmax(6rem,1fr)_2fr] gap-x-3 gap-y-2 rounded-2xl border border-border bg-surface p-4 text-sm">
      {rows.map(([term, value], index) => (
        <div key={`${term}-${index}`} className="contents">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
