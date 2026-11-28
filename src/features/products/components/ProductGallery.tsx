import { useState } from 'react'
import { cn } from '@/lib/cn'
import { getGalleryImages } from '../productRules'
import type { Product } from '../types'
import { PlaceholderArt } from './ProductImage'

interface ProductGalleryProps {
  product: Pick<Product, 'name' | 'images' | 'productType'>
  /** Biến thể đang chọn: ảnh riêng của nó được hiện trước. Đổi biến thể thì mount lại (key) để chọn lại ảnh. */
  variantId?: string
}

/** Ảnh lớn + dải ảnh nhỏ để xem đủ mọi ảnh của sản phẩm và biến thể. */
export function ProductGallery({ product, variantId }: ProductGalleryProps) {
  const images = getGalleryImages(product)
  const first = images.find((image) => variantId && image.productVariantId === variantId) ?? images[0]
  const [activeId, setActiveId] = useState(first?.id)
  const active = images.find((image) => image.id === activeId) ?? first

  if (!active) return <PlaceholderArt name={product.name} productType={product.productType} className="rounded-card" />

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-card border border-border bg-surface-raised">
        <img src={active.secureUrl || active.imageUrl} alt={product.name} className="aspect-square w-full object-cover" />
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="Ảnh sản phẩm">
          {images.map((image, index) => (
            <li key={image.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setActiveId(image.id)}
                aria-label={`Xem ảnh ${index + 1}`}
                aria-current={image.id === active.id}
                className={cn('block size-16 overflow-hidden rounded-xl border-2 transition-colors md:size-20', image.id === active.id ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100')}
              >
                <img src={image.secureUrl || image.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
