import type { ReactNode } from 'react'
import { Link, useInRouterContext } from 'react-router-dom'
import { motion } from 'motion/react'
import { ProductImage } from '@/features/products/components/ProductImage'
import { cn } from '@/lib/cn'
import type { VariantEntry } from '../catalog'

interface BuilderEntryCardProps {
  entry: VariantEntry
  /** Hiện nhãn "Đã chọn" trên ảnh và viền nhấn. */
  isSelected?: boolean
  /** Thông tin phụ dưới tên (kích thước, giá, chính sách…). */
  children?: ReactNode
  /** Vùng thao tác (nút chọn, bộ chỉnh số lượng); nổi lên trên liên kết kéo giãn nên bấm được riêng. */
  action: ReactNode
}

/**
 * Thẻ dùng chung cho hộp / món quà trong trình thiết kế. Bấm vào thẻ mở trang chi tiết sản phẩm, kèm `state.backTo`
 * để trang đó có nút quay lại đúng bước đang thiết kế (bản nháp nằm trong store nên không mất).
 */
export function BuilderEntryCard({ entry, isSelected = false, children, action }: BuilderEntryCardProps) {
  const { product, variant, label } = entry
  const inRouter = useInRouterContext()
  const backState = {
    backTo: '/gift-builder',
    backLabel: 'Quay lại thiết kế hộp quà',
  }

  return (
    <motion.li
      layout
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className={cn(
        'group relative flex min-w-0 flex-col overflow-hidden rounded-card border bg-surface shadow-soft transition-shadow hover:shadow-pop',
        isSelected ? 'border-primary ring-2 ring-primary/40' : 'border-border',
      )}
    >
      <div className="relative overflow-hidden">
        <ProductImage product={product} variantId={variant.id} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" />
        {isSelected && <span className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground shadow-soft">Đã chọn</span>}
        <span className="absolute bottom-3 right-3 translate-y-2 rounded-full bg-surface/90 px-3 py-1 text-xs font-semibold opacity-0 backdrop-blur transition-all group-hover:translate-y-0 group-hover:opacity-100 max-md:hidden">
          Xem chi tiết
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3 md:p-4">
        <h3 className="line-clamp-2 font-bold leading-snug">
          {inRouter ? (
            <Link to={`/products/${product.id}`} state={backState} className="after:absolute after:inset-0 hover:underline">
              {product.name}
              {label && <span className="font-normal text-muted-foreground"> · {label}</span>}
            </Link>
          ) : (
            <a href={`/products/${product.id}`} className="after:absolute after:inset-0 hover:underline">
              {product.name}
              {label && <span className="font-normal text-muted-foreground"> · {label}</span>}
            </a>
          )}
        </h3>
        {children}
        <div className="relative z-10 mt-auto flex items-center justify-between gap-2 pt-2">{action}</div>
      </div>
    </motion.li>
  )
}
