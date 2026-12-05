import { ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore'
import { ThemedBackdrop } from './ThemedBackdrop'

const EASE = [0.22, 1, 0.36, 1] as const
const HEADLINE: Array<{ word: string; highlight?: boolean }> = [
  { word: 'Mỗi' }, { word: 'món' }, { word: 'quà' }, { word: 'là' }, { word: 'một' },
  { word: 'câu', highlight: true }, { word: 'chuyện', highlight: true }, { word: 'riêng.', highlight: true },
]

export function HomeHero() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated)

  return (
    <section className="relative isolate flex min-h-[28rem] items-center overflow-hidden rounded-[2.5rem] border border-border bg-surface px-6 py-14 text-foreground shadow-pop md:min-h-[36rem] md:px-14 md:py-20">
      <ThemedBackdrop position="70% center" />
      <motion.div
        aria-hidden
        className="absolute -right-20 -top-24 -z-[5] size-72 rounded-full bg-accent/25 blur-3xl md:size-[28rem]"
        animate={{ scale: [1, 1.12, 1], opacity: [0.6, 0.9, 0.6] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="relative flex max-w-xl flex-col gap-6">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="inline-flex w-fit items-center gap-2.5 rounded-full border border-border bg-surface/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-primary backdrop-blur"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-accent" />
          </span>
          Giftly · Quà tặng cá nhân hóa
        </motion.p>

        <h1 className="text-4xl font-bold leading-[1.1] md:text-6xl" aria-label="Mỗi món quà là một câu chuyện riêng.">
          {HEADLINE.map(({ word, highlight }, index) => (
            <motion.span
              key={word}
              aria-hidden
              initial={{ opacity: 0, y: 28, rotate: 2 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.6, delay: 0.12 + index * 0.07, ease: EASE }}
              className={highlight ? 'relative mr-[0.28em] inline-block text-primary' : 'mr-[0.28em] inline-block'}
            >
              {word}
              {highlight && (
                <motion.span
                  className="absolute inset-x-0 bottom-0.5 -z-10 h-[0.28em] origin-left rounded-full bg-accent/70"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, delay: 0.9 + index * 0.08, ease: EASE }}
                />
              )}
            </motion.span>
          ))}
        </h1>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.8 }} className="max-w-md text-base text-foreground/80 md:text-lg">
          Chọn hộp quà thiết kế sẵn hoặc tự tay kết hợp từng món — Giftly lo phần còn lại.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 1, ease: EASE }} className="flex flex-wrap gap-3">
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
            <Button asChild variant="accent" size="lg" className="dark:bg-surface-raised dark:text-foreground">
              <Link to="/products">
                Khám phá cửa hàng <ArrowRight />
              </Link>
            </Button>
          </motion.div>
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
            <Button asChild variant="outline" size="lg" className="bg-surface/70 backdrop-blur">
              <Link
                to={isAuthenticated ? '/builder' : '/signin'}
                state={!isAuthenticated ? { from: '/builder', reason: 'Đăng nhập để tự thiết kế hộp quà.' } : undefined}
              >
                {isAuthenticated ? 'Tự thiết kế hộp quà' : 'Đăng nhập để tự thiết kế'}
              </Link>
            </Button>
          </motion.div>
        </motion.div>
      </div>

      <motion.span
        aria-hidden
        className="absolute bottom-5 left-1/2 hidden h-10 w-px -translate-x-1/2 origin-top bg-foreground/40 md:block"
        animate={{ scaleY: [0.2, 1, 0.2], opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      />
    </section>
  )
}
