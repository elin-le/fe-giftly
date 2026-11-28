import { PackageOpen } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { countItems } from '../giftBox'
import { useGiftBuilderStore } from '../giftBuilderStore'

export function CustomBoxDraftLink() {
  const draft = useGiftBuilderStore((state) => state.draft)
  if (!draft.box && draft.items.length === 0) return null

  const count = countItems(draft.items)

  return (
    <Link
      to="/builder?draft=1"
      aria-label={`Xem hộp đang gom, ${count} món`}
      title="Xem hộp đang gom"
      className={cn(
        'relative grid size-10 shrink-0 place-items-center rounded-full text-primary transition-colors hover:bg-surface-raised',
        'lg:flex lg:w-auto lg:gap-2 lg:px-3',
      )}
    >
      <PackageOpen className="size-5" aria-hidden />
      <span className="hidden text-sm font-semibold lg:inline">Hộp đang gom</span>
      <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-accent-foreground lg:static">
        {count}
      </span>
    </Link>
  )
}
