import { ArrowLeft, ArrowRight, Cake, Flower2, Gift, GraduationCap, Heart, Mail, Package, Ribbon, type LucideIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import type { Category } from '@/features/products/types'
import { cn } from '@/lib/cn'
import { SectionHeading } from './SectionHeading'
import { StoreIntroCarousel } from './StoreIntroCarousel'

const TONES = ['bg-rose-soft', 'bg-mint-soft', 'bg-lilac-soft', 'bg-accent-soft'] as const
const VISIBLE_CATEGORY_COUNT = 4
const ROTATE_INTERVAL_MS = 7000
const EASE = [0.22, 1, 0.36, 1] as const
const ICON_RULES: Array<[RegExp, LucideIcon]> = [
  [/sinh nhật/i, Cake],
  [/tốt nghiệp/i, GraduationCap],
  [/kỷ niệm/i, Heart],
  [/hộp/i, Package],
  [/ruy băng|giấy/i, Ribbon],
  [/thiệp/i, Mail],
  [/trà|ăn|bánh/i, Flower2],
]

export const getCategoryIcon = (name: string): LucideIcon => ICON_RULES.find(([rule]) => rule.test(name))?.[1] ?? Gift

interface CategoryShowcaseProps {
  categories: Category[]
  isLoading: boolean
}

/** Hiển thị một lát cắt danh mục có thể xoay, cạnh phần giới thiệu Giftly. Danh mục có ảnh thì ảnh là nền và không hiện icon. */
export function CategoryShowcase({ categories, isLoading }: CategoryShowcaseProps) {
  const [startIndex, setStartIndex] = useState(0)
  const prefersReducedMotion = useReducedMotion()
  const visibleCount = Math.min(categories.length, VISIBLE_CATEGORY_COUNT)
  const normalizedStart = categories.length > 0 ? startIndex % categories.length : 0
  const visibleCategories = Array.from({ length: visibleCount }, (_, index) => categories[(normalizedStart + index) % categories.length]!)

  useEffect(() => {
    if (prefersReducedMotion || categories.length <= VISIBLE_CATEGORY_COUNT) return
    const timer = window.setTimeout(() => setStartIndex((index) => (index + 1) % categories.length), ROTATE_INTERVAL_MS)
    return () => window.clearTimeout(timer)
  }, [categories.length, normalizedStart, prefersReducedMotion])

  const rotate = (direction: -1 | 1) => {
    if (categories.length === 0) return
    setStartIndex((index) => (index + direction + categories.length) % categories.length)
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch" aria-label="Khám phá Giftly">
      <div className="flex min-w-0 flex-col gap-5">
        <SectionHeading title="Mua theo danh mục" subtitle="Chọn dịp hoặc loại quà bạn đang tìm." linkTo="/products" />
        <div className="grid grid-cols-2 gap-3 md:gap-4">
          {isLoading
            ? Array.from({ length: VISIBLE_CATEGORY_COUNT }, (_, index) => <div key={index} className="h-36 animate-pulse rounded-card bg-surface-raised md:h-44" />)
            : visibleCategories.map((category, index) => {
                const Icon = getCategoryIcon(category.name)
                const imageUrl = category.image?.secureUrl
                return (
                  <motion.div
                    key={category.id}
                    layout
                    initial={{ opacity: 0, y: 20, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.45, delay: index * 0.06, ease: EASE }}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Link
                      to={`/products?categoryId=${category.id}`}
                      className={cn(
                        'group relative flex h-36 flex-col justify-end overflow-hidden rounded-card border border-border p-4 text-foreground shadow-soft transition-shadow hover:shadow-pop md:h-44',
                        !imageUrl && TONES[index % TONES.length],
                        !imageUrl && 'justify-between',
                      )}
                    >
                      {imageUrl ? (
                        <>
                          <img src={imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
                          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/40 to-transparent" />
                          <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-surface/30 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                        </>
                      ) : (
                        <Icon className="relative size-6 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" strokeWidth={1.6} />
                      )}
                      <span className="relative line-clamp-2 text-lg font-bold leading-tight">{category.name}</span>
                      <span aria-hidden className="relative mt-1 h-0.5 w-0 rounded-full bg-accent transition-all duration-300 group-hover:w-10" />
                    </Link>
                  </motion.div>
                )
              })}
        </div>
        {!isLoading && categories.length > VISIBLE_CATEGORY_COUNT && (
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Một vài lựa chọn trong {categories.length} danh mục</span>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" aria-label="Danh mục trước" onClick={() => rotate(-1)}>
                <ArrowLeft />
              </Button>
              <Button variant="outline" size="icon" aria-label="Danh mục tiếp theo" onClick={() => rotate(1)}>
                <ArrowRight />
              </Button>
            </div>
          </div>
        )}
      </div>
      <StoreIntroCarousel />
    </section>
  )
}
