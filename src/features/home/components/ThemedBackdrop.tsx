import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'

/**
 * Ảnh nền theo giao diện: sáng dùng ảnh hộp quà tông be nhẹ, tối dùng ảnh hộp đen-tím ánh vàng (Unsplash).
 * Lớp phủ dùng token `background` nên chữ `text-foreground` luôn đủ tương phản ở cả hai chế độ, kể cả khi ảnh chưa tải.
 */
const unsplash = (photoId: string, width: number) => `https://images.unsplash.com/${photoId}?auto=format&fit=crop&q=75&w=${width}`
const WIDTHS = [960, 1600, 2400] as const
const PHOTOS = { light: 'photo-1702066054585-94f770dfd698', dark: 'photo-1629610306962-a8aa73153d0e' } as const
const srcSet = (photoId: string) => WIDTHS.map((width) => `${unsplash(photoId, width)} ${width}w`).join(', ')

interface ThemedBackdropProps {
  /** `object-position` của ảnh, để mỗi khối cắt một phần khác nhau. */
  position?: string
  /** Lớp gradient phủ (Tailwind); mặc định làm mờ phía chữ bên trái. */
  overlayClassName?: string
}

export function ThemedBackdrop({ position = 'center', overlayClassName }: ThemedBackdropProps) {
  const reduceMotion = useReducedMotion()
  const kenBurns = reduceMotion ? undefined : { scale: [1.04, 1.16, 1.04] }
  const shared = {
    alt: '',
    'aria-hidden': true,
    sizes: '100vw',
    decoding: 'async' as const,
    style: { objectPosition: position },
    animate: kenBurns,
    transition: { duration: 28, repeat: Infinity, ease: 'easeInOut' as const },
  }
  return (
    <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
      <motion.img {...shared} src={unsplash(PHOTOS.light, 1600)} srcSet={srcSet(PHOTOS.light)} className="size-full object-cover dark:hidden" />
      <motion.img {...shared} src={unsplash(PHOTOS.dark, 1600)} srcSet={srcSet(PHOTOS.dark)} className="hidden size-full object-cover dark:block" />
      <div className={cn('absolute inset-0 bg-gradient-to-r from-background/95 via-background/75 to-background/15', overlayClassName)} />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background/70 to-transparent" />
    </div>
  )
}
