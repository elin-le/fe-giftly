import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ContactLinks } from '@/components/layout/ContactLinks'
import { Button } from '@/components/ui/button'
import { useCategories, useFeaturedProducts } from '@/features/products/hooks/useProducts'
import { useQuickAdd } from '@/features/products/hooks/useQuickAdd'
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore'
import { CategoryShowcase } from './components/CategoryShowcase'
import { HomeHero } from './components/HomeHero'
import { HotProducts } from './components/HotProducts'
import { Reveal } from './components/Reveal'
import { ThemedBackdrop } from './components/ThemedBackdrop'

const EASE = [0.22, 1, 0.36, 1] as const

export function HomePage() {
  const { hash } = useLocation()
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const categories = useCategories()
  const featured = useFeaturedProducts(8)
  const handleQuickAdd = useQuickAdd()

  useEffect(() => {
    if (hash === '#contact') {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [hash])

  return (
    <div className="flex flex-col gap-16">
      <HomeHero />
      <Reveal>
        <CategoryShowcase categories={categories.data ?? []} isLoading={categories.isLoading} />
      </Reveal>
      <Reveal>
        <HotProducts products={featured.data ?? []} isLoading={featured.isLoading} error={featured.error} onQuickAdd={handleQuickAdd} onRetry={featured.reload} />
      </Reveal>

      <motion.section
        initial={{ opacity: 0, y: 32, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.6, ease: EASE }}
        className="relative isolate flex flex-col gap-6 overflow-hidden rounded-[2.5rem] border border-border bg-surface p-8 text-foreground shadow-pop md:flex-row md:items-center md:justify-between md:p-14"
      >
        <ThemedBackdrop position="30% 35%" overlayClassName="from-background/95 via-background/80 to-background/25" />
        <div className="relative flex max-w-xl flex-col gap-3">
          <span className="w-fit rounded-full border border-border bg-surface/70 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-primary backdrop-blur">Gift Box Builder</span>
          <h2 className="text-3xl font-bold md:text-4xl">Tự thiết kế hộp quà của riêng bạn</h2>
          <p className="text-foreground/80">Chọn hộp, chọn từng món, viết lời chúc — xem tổng giá ngay khi thiết kế.</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }} className="relative">
          <Button asChild size="lg" className="group relative overflow-hidden">
            <Link
              to={isAuthenticated ? '/builder' : '/signin'}
              state={!isAuthenticated ? { from: '/builder', reason: 'Đăng nhập để tự thiết kế hộp quà.' } : undefined}
            >
              <span aria-hidden className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-primary-foreground/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative inline-flex items-center gap-2">
                {isAuthenticated ? 'Bắt đầu thiết kế' : 'Đăng nhập để bắt đầu'} <ArrowRight />
              </span>
            </Link>
          </Button>
        </motion.div>
      </motion.section>

      <Reveal>
        <section id="contact" className="scroll-mt-24 flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-6 py-10 text-center shadow-soft" aria-label="Liên hệ">
          <h2 className="text-xl font-bold">Cần tư vấn quà tặng?</h2>
          <p className="text-sm text-muted-foreground">Nhắn trực tiếp cho người bán qua Zalo hoặc Facebook.</p>
          <ContactLinks className="justify-center" />
        </section>
      </Reveal>
    </div>
  )
}
