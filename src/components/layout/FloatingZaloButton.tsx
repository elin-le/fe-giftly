import { MessageCircle } from 'lucide-react'
import { SHOP_CONTACT } from '@/lib/shopContact'

export function FloatingZaloButton() {
  return (
    <a
      href={SHOP_CONTACT.zaloUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Liên hệ với Giftly qua Zalo"
      className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] right-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:hidden"
    >
      <MessageCircle className="size-4" aria-hidden="true" />
      Zalo
    </a>
  )
}
