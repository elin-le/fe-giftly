import { Star } from 'lucide-react'
import { cn } from '@/lib/cn'

interface RatingStarsProps {
  value: number | null
  count?: number
  className?: string
}

/** Điểm trung bình dạng sao; chưa có đánh giá thì vẫn hiện 5 sao chưa tô sáng và điểm 0.0. */
export function RatingStars({ value, count, className }: RatingStarsProps) {
  const average = count === 0 || value === null ? 0 : value
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm', className)} role="img" aria-label={`${average.toFixed(1)} trên 5 sao`}>
      <span className="flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star key={star} className={cn('size-4', star <= Math.round(average) ? 'fill-accent text-accent' : 'text-border')} />
        ))}
      </span>
      <span className="font-semibold">{average.toFixed(1)}</span>
      {count !== undefined && <span className="text-muted-foreground">({count})</span>}
    </span>
  )
}
