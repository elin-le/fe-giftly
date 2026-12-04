import { MessageCircle } from 'lucide-react'
import { motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { SHOP_CONTACT } from '@/lib/shopContact'
import { useGiftBuilderActions } from '../GiftBuilderActionsContext'
import type { CapacityEstimate } from '../types'

const volumeFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
const percentageFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

interface CompleteCapacityEstimate {
  occupiedVolumeCm3: number
  capacityVolumeCm3: number
  fillPercentage: number
}

function getCompleteEstimate(
  estimate: CapacityEstimate | null,
  status: 'pending' | 'ready' | 'unavailable',
): CompleteCapacityEstimate | null {
  if (
    status !== 'ready'
    || !estimate?.complete
    || estimate.fillPercentage === null
    || !Number.isFinite(estimate.fillPercentage)
    || estimate.fillPercentage < 0
    || estimate.occupiedVolumeCm3 === null
    || !Number.isFinite(estimate.occupiedVolumeCm3)
    || estimate.capacityVolumeCm3 === null
    || !Number.isFinite(estimate.capacityVolumeCm3)
    || estimate.capacityVolumeCm3 <= 0
  ) return null

  return {
    occupiedVolumeCm3: estimate.occupiedVolumeCm3,
    capacityVolumeCm3: estimate.capacityVolumeCm3,
    fillPercentage: estimate.fillPercentage,
  }
}

export function FitMeter() {
  const { capacityEstimate, capacityEstimateStatus } = useGiftBuilderActions()
  const estimate = getCompleteEstimate(capacityEstimate, capacityEstimateStatus)
  const fillPercentage = estimate?.fillPercentage ?? null
  const isOverCapacity = fillPercentage !== null && fillPercentage > 100
  const progressValue = fillPercentage === null ? 0 : Math.min(fillPercentage, 100)
  const noEstimateMessage = capacityEstimateStatus === 'pending'
    ? 'Đang cập nhật ước tính từ máy chủ…'
    : capacityEstimateStatus === 'ready'
      ? 'Chưa đủ dữ liệu để ước tính độ đầy. Một số kích thước sản phẩm hoặc hộp chưa được cung cấp.'
      : 'Ước tính từ máy chủ sẽ hiển thị sau khi bạn đăng nhập và lưu hộp.'

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">Ước tính độ đầy</span>
        <span
          className={cn('font-semibold', isOverCapacity && 'text-danger')}
          aria-live="polite"
        >
          {fillPercentage === null
            ? capacityEstimateStatus === 'pending' ? 'Đang cập nhật' : 'Chưa có dữ liệu'
            : `${percentageFormatter.format(fillPercentage)}%`}
        </span>
      </div>
      {fillPercentage !== null ? (
        <div
          role="progressbar"
          aria-label="Ước tính độ đầy của hộp"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressValue}
          aria-valuetext={`${percentageFormatter.format(fillPercentage)}% ước tính${isOverCapacity ? ', vượt sức chứa' : ''}`}
          className="h-2 overflow-hidden rounded-full bg-surface-raised"
        >
          <motion.div
            className={cn('h-full rounded-full', isOverCapacity ? 'bg-danger' : 'bg-accent')}
            initial={false}
            animate={{ width: `${progressValue}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          />
        </div>
      ) : (
        <p role="status" className="rounded-2xl bg-lilac-soft p-3 text-xs text-foreground">
          {noEstimateMessage}
        </p>
      )}
      {estimate && (
        <>
          <p className="text-xs text-muted-foreground">
            Tổng thể tích món: {volumeFormatter.format(estimate.occupiedVolumeCm3)} cm³ / {volumeFormatter.format(estimate.capacityVolumeCm3)} cm³.
          </p>
          <p className="text-xs text-muted-foreground">
            Đây là ước tính tổng thể tích, không mô phỏng cách xếp món trong hộp.
          </p>
        </>
      )}
      {isOverCapacity && fillPercentage !== null && (
        <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-accent-soft p-3 text-xs text-accent-foreground">
          <p>Vượt sức chứa ước tính: {percentageFormatter.format(fillPercentage)}%. Hãy liên hệ cửa hàng để được tư vấn cách sắp xếp hoặc chọn hộp phù hợp.</p>
          <Button asChild variant="outline" className="h-auto min-h-10 whitespace-normal">
            <a href={SHOP_CONTACT.zaloUrl} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden="true" />
              Liên hệ cửa hàng qua Zalo
            </a>
          </Button>
        </div>
      )}
    </div>
  )
}
