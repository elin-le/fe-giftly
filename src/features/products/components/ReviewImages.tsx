import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'

/** Ảnh trong đánh giá: ảnh nhỏ bấm để xem lớn, có nút chuyển và phím ←/→/Esc. */
export function ReviewImages({ urls, author }: { urls: string[]; author: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const count = urls.length

  useEffect(() => {
    if (open === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(null)
      if (event.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + count) % count))
      if (event.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % count))
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, count])

  if (count === 0) return null
  const step = (delta: number) => setOpen((i) => (i === null ? i : (i + delta + count) % count))

  return (
    <>
      <ul aria-label="Ảnh trong đánh giá" className="flex flex-wrap gap-2">
        {urls.map((url, i) => (
          <li key={`${url}-${i}`}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`Xem ảnh ${i + 1} của ${author}`} className="block overflow-hidden rounded-xl border border-border">
              <img src={url} alt={`Ảnh ${i + 1} trong đánh giá từ ${author}`} loading="lazy" className="size-20 object-cover transition hover:scale-105 sm:size-24" />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label={`Ảnh đánh giá của ${author}`} className="fixed inset-0 z-50 grid place-items-center bg-background/90 p-4 backdrop-blur" onClick={() => setOpen(null)}>
          <img src={urls[open]} alt={`Ảnh ${open + 1} trong đánh giá từ ${author}`} onClick={(event) => event.stopPropagation()} className="max-h-[85vh] max-w-full rounded-2xl object-contain shadow-soft" />
          <button type="button" aria-label="Đóng" onClick={() => setOpen(null)} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full border border-border bg-surface">
            <X className="size-5" />
          </button>
          {count > 1 && (
            <>
              {([-1, 1] as const).map((delta) => (
                <button
                  key={delta}
                  type="button"
                  aria-label={delta < 0 ? 'Ảnh trước' : 'Ảnh sau'}
                  onClick={(event) => {
                    event.stopPropagation()
                    step(delta)
                  }}
                  className={cn('absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-border bg-surface', delta < 0 ? 'left-3' : 'right-3')}
                >
                  {delta < 0 ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
                </button>
              ))}
              <span className="absolute bottom-4 rounded-full bg-surface px-3 py-1 text-sm">{open + 1} / {count}</span>
            </>
          )}
        </div>
      )}
    </>
  )
}
