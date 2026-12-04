import { ArrowLeft, ArrowRight } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/format'
import { BoxPreview } from '../components/BoxPreview'
import { BoxStep } from '../components/BoxStep'
import { BuilderStepper } from '../components/BuilderStepper'
import { ItemsStep } from '../components/ItemsStep'
import { DecorStep } from '../components/DecorStep'
import { ReviewStep } from '../components/ReviewStep'
import { BUILDER_STEPS, getMaxReachableIndex } from '../builderSteps'
import { calcGiftBoxTotal, countItems } from '../giftBox'
import { useGiftBuilderStore } from '../giftBuilderStore'
import { usePurchaseGiftBox } from '../hooks/usePurchaseGiftBox'
import { useBuilderCatalog } from '../hooks/useBuilderCatalog'
import { useEditGiftBox } from '../hooks/useEditGiftBox'
import { EditBanner } from '../components/EditBanner'
import { DraftOverview } from '../components/DraftOverview'

const EASE = [0.22, 1, 0.36, 1] as const

export function GiftBuilderPage() {
  const catalog = useBuilderCatalog()
  const { draft, chooseBox, setItemQuantity, toggleItem, setCardMessage } = useGiftBuilderStore()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialDraftHadBox = useRef(draft.box !== null)
  const purchase = usePurchaseGiftBox()
  const edit = useEditGiftBox(catalog)
  const showDraftOverview = searchParams.get('draft') === '1' && (draft.box !== null || draft.items.length > 0)

  // Bước nằm trên URL (`?step=items`) để khi xem chi tiết một sản phẩm rồi bấm quay lại, khách về đúng bước đang làm.
  const stepFromUrl = BUILDER_STEPS.findIndex((candidate) => candidate.id === searchParams.get('step'))
  const requestedIndex = stepFromUrl >= 0 ? stepFromUrl : initialDraftHadBox.current ? 1 : 0
  const maxReachable = getMaxReachableIndex(draft)
  // Bản nháp có thể đổi (vd. bỏ hết món) nên luôn kẹp bước hiện tại trong phạm vi cho phép.
  const stepIndex = Math.min(requestedIndex, maxReachable)
  const step = BUILDER_STEPS[stepIndex]?.id ?? 'box'

  const goToStep = (index: number) => {
    const next = new URLSearchParams(searchParams)
    next.set('step', BUILDER_STEPS[index]?.id ?? 'box')
    setSearchParams(next)
  }

  // Đổi bước thì cuộn lên đầu; khi quay lại từ trang chi tiết, trình duyệt tự khôi phục vị trí cuộn nên không ép cuộn lần đầu.
  useEffect(() => {
    if (step !== 'box' || searchParams.has('step')) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step]) // eslint-disable-line react-hooks/exhaustive-deps

  if (showDraftOverview) {
    const continueDesign = () => {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('draft')
      setSearchParams(nextParams, { replace: true })
    }
    const changeBox = () => {
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('draft')
      nextParams.set('step', 'box')
      setSearchParams(nextParams, { replace: true })
    }

    return (
      <section className="flex flex-col gap-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold md:text-4xl">Hộp đang gom</h1>
          <p className="text-muted-foreground">Xem lại hộp và các món bạn đã chọn trước khi tiếp tục thiết kế.</p>
        </header>
        <DraftOverview draft={draft} onContinue={continueDesign} onChangeBox={changeBox} />
      </section>
    )
  }

  const itemCount = countItems(draft.items)

  return (
    <section className="flex flex-col gap-8">
      <header className="relative overflow-hidden rounded-card border border-border bg-accent-soft px-6 py-8 text-accent-foreground md:px-10">
        <motion.span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-accent/40 blur-2xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
        <div className="relative flex flex-col gap-2">
          <h1 className="text-3xl font-bold md:text-4xl">{edit.isEditing ? 'Chỉnh sửa hộp quà' : 'Tự thiết kế hộp quà'}</h1>
          <p className="max-w-2xl opacity-80">Chọn hộp, món quà, phụ kiện đóng gói, thiệp và lời chúc — hộp quà của riêng bạn. Bấm vào một sản phẩm để xem chi tiết, rồi quay lại là bản thiết kế vẫn còn nguyên.</p>
        </div>
      </header>

      {edit.isEditing && <EditBanner view={edit.view} error={edit.error} />}

      <BuilderStepper currentIndex={stepIndex} maxReachableIndex={maxReachable} onSelect={goToStep} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-8 lg:order-first">
          {catalog.error ? (
            <div role="alert" className="grid place-items-center gap-3 rounded-card border border-danger/40 p-10 text-center">
              <p className="text-danger">{catalog.error}</p>
              <Button variant="outline" onClick={catalog.reload}>
                Thử lại
              </Button>
            </div>
          ) : catalog.isLoading ? (
            <div aria-busy="true" aria-label="Đang tải" className="h-64 animate-pulse rounded-card bg-surface-raised" />
          ) : catalog.boxes.length === 0 ? (
            <p className="py-16 text-center text-muted-foreground">Hiện chưa có hộp quà nào để thiết kế.</p>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.25, ease: EASE }}
              >
                {step === 'box' && <BoxStep boxes={catalog.boxes} categories={catalog.categories} draft={draft} onSelect={chooseBox} />}
                {step === 'items' && <ItemsStep items={catalog.items} categories={catalog.categories} draft={draft} onQuantityChange={setItemQuantity} />}
                {step === 'decor' && <DecorStep catalog={catalog} categories={catalog.categories} draft={draft} onToggle={toggleItem} onCardMessage={setCardMessage} />}
                {step === 'review' && (
                  <ReviewStep
                    draft={draft}
                    isSubmitting={purchase.isSubmitting}
                    submitError={purchase.error}
                    isAuthenticated={purchase.isAuthenticated}
                    addresses={purchase.addresses}
                    selectedAddressId={purchase.selectedAddressId}
                    addressesLoading={purchase.addressesLoading}
                    addressesError={purchase.addressesError}
                    onSelectAddress={purchase.selectAddress}
                    onAddressCreated={purchase.addAddress}
                    onReloadAddresses={purchase.reloadAddresses}
                    onPurchase={purchase.submit}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}

          {/* Thanh điều hướng dính đáy trên điện thoại (trên dock): luôn thấy tổng tiền và nút sang bước kế. */}
          <div className="sticky bottom-24 z-20 flex items-center justify-between gap-3 rounded-full border border-border bg-surface/90 p-2 shadow-pop backdrop-blur lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
            <Button variant="outline" disabled={stepIndex === 0} onClick={() => goToStep(stepIndex - 1)}>
              <ArrowLeft /> Quay lại
            </Button>
            <p className="min-w-0 text-center text-sm lg:hidden" aria-live="polite">
              <span className="block text-xs text-muted-foreground">{draft.box ? `${itemCount} món` : 'Chưa chọn hộp'}</span>
              <span className="font-bold">{draft.box ? formatCurrency(calcGiftBoxTotal(draft)) : '—'}</span>
            </p>
            {stepIndex < BUILDER_STEPS.length - 1 ? (
              <Button disabled={stepIndex + 1 > maxReachable} onClick={() => goToStep(stepIndex + 1)}>
                Tiếp tục <ArrowRight />
              </Button>
            ) : (
              <span className="w-24 lg:hidden" aria-hidden />
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <BoxPreview draft={draft} />
        </aside>
      </div>
    </section>
  )
}
