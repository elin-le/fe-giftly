import { Toaster as Sonner } from 'sonner'
import { useThemeStore } from '@/stores/themeStore'

/** Vùng thông báo (sonner) dùng chung cho storefront và admin; màu lấy từ design token, theo chế độ sáng/tối. */
export function Toaster() {
  const mode = useThemeStore((state) => state.mode)
  return (
    <Sonner
      theme={mode}
      position="top-center"
      closeButton
      richColors
      offset={16}
      toastOptions={{
        classNames: {
          toast: '!rounded-card !border-border !bg-surface !text-foreground !shadow-soft',
          description: '!text-muted-foreground',
          closeButton: '!border-border !bg-surface-raised !text-foreground',
        },
      }}
    />
  )
}
