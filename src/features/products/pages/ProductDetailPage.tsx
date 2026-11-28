import { ArrowLeft, PackagePlus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuthGate } from '@/features/auth/hooks/useAuthGate'
import { useCartActions } from '@/features/cart/hooks/useCartActions'
import { GiftBoxContents } from '@/features/gift-builder/components/GiftBoxContents'
import { useGiftBuilderStore } from '@/features/gift-builder/giftBuilderStore'
import { reviewsApi } from '@/features/orders/api/reviewsApi'
import { flyToCart } from '@/lib/flyToCart'
import { notify } from '@/lib/notify'
import { useAsync } from '@/lib/useAsync'
import { CustomBoxDraftSummary } from '../components/CustomBoxDraftSummary'
import { BundleOptionPicker } from '../components/BundleOptionPicker'
import { ProductGallery } from '../components/ProductGallery'
import { PurchasePanel } from '../components/PurchasePanel'
import { RatingStars } from '../components/RatingStars'
import { ReviewList } from '../components/ReviewList'
import { SimilarProducts } from '../components/SimilarProducts'
import { VariantPicker } from '../components/VariantPicker'
import { VariantSpecs } from '../components/VariantSpecs'
import { calcSurcharge, EMPTY_CHOICE, getChoiceIssues, toSelectionInputs, type BundleChoice } from '../bundleSelection'
import { useProduct } from '../hooks/useProducts'
import { mergePolicies } from '../policy'
import { getDefaultVariant, getGalleryImages, getVariantLabel, isVariantPurchasable } from '../productRules'
import { PRODUCT_TYPE_LABELS, type Product } from '../types'

const REVIEW_PAGE_SIZE = 6

export function ProductDetailPage() {
  const { id } = useParams()
  const product = useProduct(id)

  if (product.error) {
    return (
      <section role="alert" className="grid place-items-center gap-3 py-24 text-center">
        <p className="text-danger">{product.error}</p>
        <Button asChild variant="outline">
          <Link to="/products">Về cửa hàng</Link>
        </Button>
      </section>
    )
  }
  if (!product.data) return <div aria-busy="true" aria-label="Đang tải sản phẩm" className="h-96 animate-pulse rounded-card bg-surface-raised" />

  // key: đổi sản phẩm thì khởi tạo lại lựa chọn.
  return <ProductDetail key={product.data.id} product={product.data} />
}

function ProductDetail({ product }: { product: Product }) {
  const requireAuth = useAuthGate()
  const { addVariant } = useCartActions()
  const customDraft = useGiftBuilderStore((state) => state.draft)
  const addCustomItem = useGiftBuilderStore((state) => state.addItem)
  const chooseCustomBox = useGiftBuilderStore((state) => state.chooseBox)
  const [reviewPage, setReviewPage] = useState(0)
  const [reviewRating, setReviewRating] = useState<number | null>(null)
  const reviews = useAsync(
    () => reviewsApi.listForProduct(product.id, { page: reviewPage, size: REVIEW_PAGE_SIZE, ...(reviewRating !== null && { rating: reviewRating }) }),
    [product.id, reviewPage, reviewRating],
  )
  const imageRef = useRef<HTMLDivElement>(null)

  const [variantId, setVariantId] = useState(() => getDefaultVariant(product)?.id)
  const [choice, setChoice] = useState<BundleChoice>(EMPTY_CHOICE)
  const variant = product.variants.find((candidate) => candidate.id === variantId)
  const bundle = variant?.bundle ?? null

  const issues = bundle ? getChoiceIssues(choice, bundle) : []
  const unitPrice = (variant?.price ?? 0) + (bundle ? calcSurcharge(choice, bundle) : 0)
  const canBuy = product.status === 'AVAILABLE' && !!variant && isVariantPurchasable(variant) && issues.length === 0
  const customRole: 'box' | 'item' | null =
    product.productType === 'READY_MADE_GIFT_BOX'
      ? 'box'
      : product.productType === 'REGULAR' && product.isCustomBoxEligible
        ? 'item'
        : null
  const canStartCustom = customRole !== null && product.status === 'AVAILABLE' && !!variant && isVariantPurchasable(variant)

  const policy = useMemo(() => {
    if (!variant) return null
    const picked = new Set(Object.values(choice.picked).flat())
    const optionPolicies = bundle ? bundle.optionGroups.flatMap((g) => g.options).filter((o) => picked.has(o.id)).map((o) => o.policy) : []
    return mergePolicies([variant.policy, ...(bundle?.components.map((c) => c.policy) ?? []), ...optionPolicies])
  }, [variant, bundle, choice.picked])

  const selectVariant = (id: string) => {
    setVariantId(id)
    setChoice(EMPTY_CHOICE)
  }

  const handleAdd = () => {
    if (!variant || !canBuy) return
    flyToCart(imageRef.current, getGalleryImages(product)[0]?.secureUrl)
    requireAuth('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.', () => {
      void addVariant(variant.id, product.name, bundle ? toSelectionInputs(choice, bundle) : [])
    })
  }

  const handleAddToCustomBox = () => {
    if (!variant || !customRole || !canStartCustom) return
    const entry = { product, variant, label: getVariantLabel(product, variant) }

    if (customRole === 'box') {
      chooseCustomBox(entry)
      const selectedBoxId = useGiftBuilderStore.getState().draft.box?.variantId
      if (selectedBoxId !== variant.id) {
        notify.error('Không thể chọn hộp này. Vui lòng kiểm tra lại tình trạng sản phẩm.')
        return
      }
      notify.success('Đã chọn hộp cho hộp quà custom.')
      return
    }

    const currentQuantity =
      useGiftBuilderStore.getState().draft.items.find((item) => item.variantId === variant.id)?.quantity ?? 0
    addCustomItem(entry)
    const nextQuantity =
      useGiftBuilderStore.getState().draft.items.find((item) => item.variantId === variant.id)?.quantity ?? 0
    if (nextQuantity <= currentQuantity) {
      notify.error('Không thể thêm món này. Có thể món đã hết hàng hoặc hộp không đủ sức chứa.')
      return
    }
    notify.success('Đã thêm món vào hộp quà custom.', { description: 'Bạn có thể tiếp tục xem sản phẩm rồi tùy chỉnh hộp sau.' })
  }

  return (
    <article className="flex flex-col gap-10">
      <Button asChild variant="ghost" className="self-start">
        <Link to="/products">
          <ArrowLeft /> Cửa hàng
        </Link>
      </Button>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <div ref={imageRef} className="min-w-0">
          <ProductGallery key={variantId} product={product} variantId={variantId} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">{PRODUCT_TYPE_LABELS[product.productType]}</span>
            <h1 className="break-words text-3xl font-bold md:text-4xl">{product.name}</h1>
            <RatingStars value={product.ratingAverage} count={product.reviewCount} />
            {product.description && <p className="whitespace-pre-line break-words text-muted-foreground">{product.description}</p>}
          </div>

          {product.variants.length > 1 && <VariantPicker product={product} selectedId={variantId} onSelect={selectVariant} />}
          {!variant && <p className="text-sm text-danger">Sản phẩm này chưa có biến thể để bán.</p>}
          {variant && <VariantSpecs product={product} variant={variant} />}

          {bundle && bundle.components.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-lg font-bold">Trong set gồm</h2>
              <GiftBoxContents
                lines={bundle.components.map((component) => ({
                  id: component.id,
                  role: component.componentRole,
                  name: component.optionLabel ? `${component.productName} (${component.optionLabel})` : component.productName,
                  quantity: component.quantity,
                  isComplimentary: component.componentRole === 'ACCESSORY',
                }))}
              />
            </section>
          )}
          {bundle && bundle.optionGroups.length > 0 && <BundleOptionPicker bundle={bundle} choice={choice} onChange={setChoice} />}

          <PurchasePanel variant={variant} unitPrice={unitPrice} policy={policy} issues={issues} canBuy={canBuy} onAdd={handleAdd} />
          {canStartCustom && customRole && variant && (
            <Button variant="outline" onClick={handleAddToCustomBox}>
              <PackagePlus />
              {customRole === 'box' ? 'Chọn hộp này cho hộp custom' : 'Thêm món này vào hộp custom'}
            </Button>
          )}
          {(customDraft.box || customDraft.items.length > 0) && (
            <CustomBoxDraftSummary draft={customDraft} />
          )}
        </div>
      </div>

      <section className="flex flex-col gap-4" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading" className="text-2xl font-bold">
          Đánh giá
        </h2>
        <ReviewList
          page={reviews.data}
          isLoading={reviews.isLoading}
          error={reviews.error}
          selectedRating={reviewRating}
          onRatingChange={(rating) => {
            setReviewRating(rating)
            setReviewPage(0)
          }}
          onPageChange={setReviewPage}
          onRetry={reviews.reload}
        />
      </section>

      <SimilarProducts product={product} />
    </article>
  )
}
