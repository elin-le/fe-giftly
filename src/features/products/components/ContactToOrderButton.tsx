import { MessageCircle } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { SHOP_CONTACT } from '@/lib/shopContact'

/** Hết hàng thì khách vẫn đặt được bằng cách nhắn Zalo người bán; mở tab mới. */
export function ContactToOrderButton({ className, ...props }: Omit<ButtonProps, 'asChild' | 'children'>) {
  return (
    <Button asChild variant="outline" {...props} className={cn('relative z-10', className)}>
      <a href={SHOP_CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">
        <MessageCircle /> Liên hệ đặt hàng
      </a>
    </Button>
  )
}
