import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { cn } from '@/lib/cn'
import { getGalleryImages } from '../productRules'
import type { Product } from '../types'
import { PlaceholderArt } from './ProductImage'

const AUTOPLAY_MS = 5000
const SWIPE_PX = 40
const NAV_BUTTON =
  'absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-border bg-background/80 text-foreground opacity-100 backdrop-blur transition hover:bg-background md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100'

interface ProductGalleryProps {
  product: Pick<Product, 'name' | 'images' | 'productType'>
  /** Biến thể đang chọn: ảnh riêng của nó được hiện trước. Đổi biến thể thì mount lại (key). */
  variantId?: string
}

/** Ảnh lớn có nút chuyển, tự động chuyển (có nút tạm dừng), vuốt trên cảm ứng và dải ảnh nhỏ bên dưới. */
export function ProductGallery({ product, variantId }: ProductGalleryProps) {
  const images = getGalleryImages(product)
  const total = images.length
  const [index, setIndex] = useState(() => Math.max(0, images.findIndex((image) => variantId && image.productVariantId === variantId)))
  const [paused, setPaused] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [reduceMotion] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const stripRef = useRef<HTMLUListElement>(null)
  const swipeStart = useRef<number | null>(null)

  const go = (next: number) => setIndex(((next % total) + total) % total)
  const autoplay = total > 1 && !paused && !hovering && !reduceMotion

  // Đổi `index` (kể cả do người dùng bấm) sẽ đặt lại bộ đếm giờ.
  useEffect(() => {
    if (!autoplay) return
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % total), AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [autoplay, index, total])

  // Giữ ảnh nhỏ đang chọn trong vùng nhìn của dải ảnh, không cuộn cả trang.
  useEffect(() => {
    const strip = stripRef.current
    const thumb = strip?.children[index] as HTMLElement | undefined
    if (strip && thumb) strip.scrollTo?.({ left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2, behavior: 'smooth' })
  }, [index])

  if (total === 0) return <PlaceholderArt name={product.name} productType={product.productType} className="rounded-card" />

  const onPointerUp = (event: PointerEvent) => {
    if (swipeStart.current === null) return
    const delta = event.clientX - swipeStart.current
    swipeStart.current = null
    if (Math.abs(delta) > SWIPE_PX) go(index + (delta < 0 ? 1 : -1))
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label={`Ảnh ${product.name}`}
      className="flex flex-col gap-3"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') go(index - 1)
        if (event.key === 'ArrowRight') go(index + 1)
      }}
    >
      <div
        className="group relative aspect-square touch-pan-y select-none overflow-hidden rounded-tl-3xl rounded-br-3xl rounded-tr-lg rounded-bl-lg border border-border bg-surface-raised"
        onPointerEnter={() => setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        onPointerDown={(event) => (swipeStart.current = event.clientX)}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        {images.map((image, i) => (
          <img
            key={image.id}
            src={image.secureUrl || image.imageUrl}
            alt={i === index ? product.name : ''}
            aria-hidden={i !== index}
            draggable={false}
            loading={i === index ? 'eager' : 'lazy'}
            className={cn('absolute inset-0 size-full object-cover transition-opacity duration-500', i === index ? 'opacity-100' : 'opacity-0')}
          />
        ))}
        {total > 1 && (
          <>
            <button type="button" aria-label="Ảnh trước" onClick={() => go(index - 1)} className={cn(NAV_BUTTON, 'left-3')}>
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Ảnh sau" onClick={() => go(index + 1)} className={cn(NAV_BUTTON, 'right-3')}>
              <ChevronRight className="size-5" />
            </button>
            <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2 rounded-full bg-background/80 px-3 py-1 text-xs font-semibold backdrop-blur">
              <span aria-live="off">{index + 1} / {total}</span>
              {!reduceMotion && (
                <button type="button" aria-label={paused ? 'Bật tự động chuyển ảnh' : 'Tạm dừng tự động chuyển ảnh'} onClick={() => setPaused((value) => !value)}>
                  {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {total > 1 && (
        <ul ref={stripRef} aria-label="Chọn ảnh" className="relative flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {images.map((image, i) => (
            <li key={image.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Xem ảnh ${i + 1}`}
                aria-current={i === index}
                className={cn(
                  'block size-16 overflow-hidden rounded-xl border-2 transition md:size-[4.5rem]',
                  i === index ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100',
                )}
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
