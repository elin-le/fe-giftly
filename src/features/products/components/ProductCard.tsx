import { Flame, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { flyToCart } from '@/lib/flyToCart'
import { formatCurrency } from '@/lib/format'
import { getPriceRange, getThumbnailUrl, getTotalStock, isSimpleProduct, isSoldOut } from '../productRules'
import { PRODUCT_TYPE_LABELS, type Product } from '../types'
import { ContactToOrderButton } from './ContactToOrderButton'
import { ProductImage } from './ProductImage'
import { RatingStars } from './RatingStars'

interface ProductCardProps {
  product: Product
  /** Thêm nhanh (chỉ với sản phẩm một biến thể và không có lựa chọn kèm). */
  onQuickAdd: (product: Product) => void
  isHot?: boolean
}

/**
 * Cả thẻ là một liên kết tới trang chi tiết (liên kết kéo giãn từ tiêu đề); nút thêm nhanh và nút Zalo nổi lên trên.
 * Hết hàng hoàn toàn: ảnh và chữ mờ đi, hiện tổng tồn kho 0 và nút liên hệ đặt hàng.
 */
export function ProductCard({ product, onQuickAdd, isHot = false }: ProductCardProps) {
  const soldOut = isSoldOut(product)
  const range = getPriceRange(product)
  const stock = getTotalStock(product)
  const imageRef = useRef<HTMLDivElement>(null)

  const handleAdd = () => {
    flyToCart(imageRef.current, getThumbnailUrl(product))
    onQuickAdd(product)
  }

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={cn('group relative flex h-full flex-col overflow-hidden rounded-card border border-border shadow-soft transition-shadow hover:shadow-pop', soldOut ? 'bg-surface/60' : 'bg-surface')}
    >
      <div ref={imageRef} className="relative overflow-hidden">
        <ProductImage product={product} className={cn('aspect-square w-full transition-transform duration-500 group-hover:scale-110', soldOut && 'opacity-50 grayscale')} />
        {soldOut ? (
          <Badge tone="danger" className="absolute left-3 top-3 bg-surface">
            Hết hàng
          </Badge>
        ) : (
          product.productType !== 'REGULAR' && (
            <Badge tone="accent" className="absolute left-3 top-3">
              {PRODUCT_TYPE_LABELS[product.productType]}
            </Badge>
          )
        )}
        {isHot && !soldOut && (
          <Badge tone="danger" className="absolute right-3 top-3 gap-1 bg-surface/90">
            <Flame className="size-3.5" /> HOT THÁNG NÀY
          </Badge>
        )}
      </div>

      <div className={cn('flex flex-1 flex-col gap-2 p-4', soldOut && 'text-muted-foreground')}>
        <h3 className="line-clamp-2 min-h-[2.75rem] text-base font-bold leading-snug" title={product.name}>
          <Link to={`/products/${product.id}`} className="after:absolute after:inset-0 hover:underline">
            {product.name}
          </Link>
        </h3>
        <RatingStars value={product.ratingAverage} count={product.reviewCount} />
        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground" title={product.description ?? undefined}>
          {product.description ?? ''}
        </p>
        <p className={cn('text-xs font-semibold', soldOut ? 'text-danger' : 'text-muted-foreground')}>{soldOut ? 'Hết hàng' : `Còn ${stock} sản phẩm`}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className={cn('min-w-0 truncate text-lg font-bold', soldOut ? 'text-muted-foreground' : 'text-primary')}>
            {range && range.min !== range.max && <span className="text-sm font-normal text-muted-foreground">Từ </span>}
            {range ? formatCurrency(range.min) : '—'}
          </span>
          {soldOut ? (
            <ContactToOrderButton size="sm" />
          ) : (
            isSimpleProduct(product) && (
              <Button size="icon" variant="accent" onClick={handleAdd} className="relative z-10" aria-label={`Thêm ${product.name} vào giỏ`}>
                <Plus />
              </Button>
            )
          )}
        </div>
      </div>
    </motion.article>
  )
}
