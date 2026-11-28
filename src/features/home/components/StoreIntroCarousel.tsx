import { ArrowLeft, ArrowRight } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import giftArt from '@/assets/home-gift.svg'
import letterArt from '@/assets/home-letter.svg'
import deliveryArt from '@/assets/home-delivery.svg'
import { Button } from '@/components/ui/button'

const SLIDES = [
  {
    title: 'Quà tặng theo từng dịp',
    text: 'Từ sinh nhật đến những cột mốc nhỏ, chọn món quà khiến khoảnh khắc đáng nhớ hơn.',
    image: giftArt,
    imageAlt: 'Minh hoạ hộp quà có nơ',
  },
  {
    title: 'Một lời nhắn, thật riêng',
    text: 'Thêm thiệp và lời chúc để món quà kể đúng điều bạn muốn gửi gắm.',
    image: letterArt,
    imageAlt: 'Minh hoạ tấm thiệp viết lời chúc',
  },
  {
    title: 'Chọn quà thật nhẹ nhàng',
    text: 'Khám phá, cá nhân hoá và theo dõi đơn hàng trong một hành trình đơn giản.',
    image: deliveryArt,
    imageAlt: 'Minh hoạ hộp quà sẵn sàng giao',
  },
] as const

const ROTATE_INTERVAL_MS = 6500
const EASE = [0.22, 1, 0.36, 1] as const

export function StoreIntroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const prefersReducedMotion = useReducedMotion()
  const slide = SLIDES[activeIndex]!

  useEffect(() => {
    if (prefersReducedMotion) return
    const timer = window.setTimeout(() => {
      setActiveIndex((index) => (index + 1) % SLIDES.length)
    }, ROTATE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [activeIndex, prefersReducedMotion])

  const move = (direction: -1 | 1) => {
    setActiveIndex((index) => (index + direction + SLIDES.length) % SLIDES.length)
  }

  return (
    <section
      className="relative flex min-h-72 flex-col justify-between overflow-hidden rounded-card border border-border bg-surface-raised p-6 shadow-soft md:min-h-[19rem] md:p-8"
      aria-label="Giftly có gì đặc biệt"
      aria-roledescription="carousel"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-accent-soft/80 via-surface-raised to-lilac-soft/50" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeIndex}
          className="relative flex flex-1 flex-col justify-center"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.45, ease: EASE }}
        >
          <img
            src={slide.image}
            alt={slide.imageAlt}
            className="pointer-events-none absolute -right-7 -top-5 w-40 opacity-25 sm:w-48 md:-right-4 md:top-0 md:w-56 dark:opacity-15"
          />
          <div className="relative max-w-sm">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary">Được gói ghém bởi Giftly</p>
            <h2 className="max-w-[13ch] text-2xl font-bold leading-tight md:text-3xl">{slide.title}</h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">{slide.text}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="relative mt-5 flex items-center justify-between">
        <span className="text-xs font-semibold text-muted-foreground">{String(activeIndex + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}</span>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" aria-label="Giới thiệu trước" onClick={() => move(-1)}>
            <ArrowLeft />
          </Button>
          <Button variant="outline" size="icon" aria-label="Giới thiệu tiếp theo" onClick={() => move(1)}>
            <ArrowRight />
          </Button>
        </div>
      </div>
    </section>
  )
}
