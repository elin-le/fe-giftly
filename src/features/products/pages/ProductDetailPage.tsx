import { ArrowLeft, PackagePlus } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useAuthGate } from '@/features/auth/hooks/useAuthGate'
import { selectIsAuthenticated, useAuthStore } from '@/stores/authStore'
import { useCartActions } from '@/features/cart/hooks/useCartActions'
import { GiftBoxContents } from '@/features/gift-builder/components/GiftBoxContents'
import { useGiftBuilderStore } from '@/features/gift-builder/giftBuilderStore'
import { flyToCart } from '@/lib/flyToCart'
import { getVisitorId } from '@/lib/visitor'
import { productsApi } from '../api/productsApi'
import { BundleOptionPicker } from '../components/BundleOptionPicker'
import { CustomBoxDraftSummary } from '../components/CustomBoxDraftSummary'
import { ProductGallery } from '../components/ProductGallery'
import { ProductReviews } from '../components/ProductReviews'
import { PurchasePanel } from '../components/PurchasePanel'
import { RatingStars } from '../components/RatingStars'
import { SimilarProducts } from '../components/SimilarProducts'
import { VariantPicker } from '../components/VariantPicker'
import { VariantSpecs } from '../components/VariantSpecs'
import { calcSurcharge, EMPTY_CHOICE, getChoiceIssues, toSelectionInputs, type BundleChoice } from '../bundleSelection'
import { useCustomBoxActions } from '../hooks/useCustomBoxActions'
import { useProduct } from '../hooks/useProducts'
import { mergePolicies } from '../policy'
import { getDefaultVariant, getGalleryImages, isVariantPurchasable } from '../productRules'
import { PRODUCT_TYPE_LABELS, type Product } from '../types'

/** Nơi quay lại do trang trước gửi qua `state` (chỉ nhận đường dẫn nội bộ); mặc định là cửa hàng. */
function useBackTarget() {
  const state = useLocation().state as { backTo?: unknown; backLabel?: unknown } | null
  const backTo = typeof state?.backTo === 'string' && state.backTo.startsWith('/') && !state.backTo.startsWith('//') ? state.backTo : '/products'
  const backLabel = backTo !== '/products' && typeof state?.backLabel === 'string' ? state.backLabel : 'Cửa hàng'
  return { backTo, backLabel }
}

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
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const { addVariant } = useCartActions()
  const { backTo, backLabel } = useBackTarget()
  const customDraft = useGiftBuilderStore((state) => state.draft)
  const imageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void productsApi.recordView(product.id, getVisitorId()).catch(() => undefined)
  }, [product.id])

  const [variantId, setVariantId] = useState(() => getDefaultVariant(product)?.id)
  const [choice, setChoice] = useState<BundleChoice>(EMPTY_CHOICE)
  const variant = product.variants.find((candidate) => candidate.id === variantId)
  const bundle = variant?.bundle ?? null

  const issues = bundle ? getChoiceIssues(choice, bundle) : []
  const unitPrice = (variant?.price ?? 0) + (bundle ? calcSurcharge(choice, bundle) : 0)
  const isOnSale = product.status === 'AVAILABLE' && !!variant && isVariantPurchasable(variant)
  const canBuy = isOnSale && issues.length === 0
  const customRole: 'box' | 'item' | null =
    product.productType === 'READY_MADE_GIFT_BOX' ? 'box' : product.productType === 'REGULAR' && product.isCustomBoxEligible ? 'item' : null
  const canStartCustom = isAuthenticated && customRole !== null && isOnSale
  const addToCustomBox = useCustomBoxActions(product, variant, customRole)

  const policy = useMemo(() => {
    if (!variant) return null
    const picked = new Set(Object.values(choice.picked).flat())
    const optionPolicies = bundle ? bundle.optionGroups.flatMap((g) => g.options).filter((o) => picked.has(o.id)).map((o) => o.policy) : []
    return mergePolicies([variant.policy, ...(bundle?.components.map((c) => c.policy) ?? []), ...optionPolicies])
  }, [variant, bundle, choice.picked])

  const handleAdd = () => {
    if (!variant || !canBuy) return
    flyToCart(imageRef.current, getGalleryImages(product)[0]?.secureUrl)
    requireAuth('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.', () => {
      void addVariant(variant.id, product.name, bundle ? toSelectionInputs(choice, bundle) : [])
    })
  }

  return (
    <article className="flex flex-col gap-12">
      <Button asChild variant="ghost" className="self-start">
        <Link to={backTo}>
          <ArrowLeft /> {backLabel}
        </Link>
      </Button>

      {/* Cột ảnh dính (sticky) nên không bị trống khi cột thông tin dài. */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
        <div ref={imageRef} className="min-w-0 md:sticky md:top-24 md:self-start">
          <ProductGallery key={variantId} product={product} variantId={variantId} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-2">
            <span className="text-sm text-muted-foreground">{PRODUCT_TYPE_LABELS[product.productType]}</span>
            <h1 className="break-words text-3xl font-bold md:text-4xl">{product.name}</h1>
            <RatingStars value={product.ratingAverage} count={product.reviewCount} />
            {product.description && <p className="whitespace-pre-line break-words text-muted-foreground">{product.description}</p>}
          </header>

          {product.variants.length > 1 && (
            <VariantPicker
              product={product}
              selectedId={variantId}
              onSelect={(id) => {
                setVariantId(id)
                setChoice(EMPTY_CHOICE)
              }}
            />
          )}
          {!variant && <p className="text-sm text-danger">Sản phẩm này chưa có biến thể để bán.</p>}
          {bundle && bundle.optionGroups.length > 0 && <BundleOptionPicker bundle={bundle} choice={choice} onChange={setChoice} />}

          <PurchasePanel variant={variant} unitPrice={unitPrice} policy={policy} issues={issues} canBuy={canBuy} onAdd={handleAdd} />
          {canStartCustom && customRole && (
            <Button variant="outline" onClick={addToCustomBox}>
              <PackagePlus />
              {customRole === 'box' ? 'Chọn hộp này cho hộp custom' : 'Thêm món này vào hộp custom'}
            </Button>
          )}
          {isAuthenticated && (customDraft.box || customDraft.items.length > 0) && <CustomBoxDraftSummary draft={customDraft} />}
        </div>
      </div>

      {/* Chi tiết dài nằm full-width bên dưới để hai cột trên luôn cân đối. */}
      {variant && (
        <section aria-labelledby="details-heading" className={bundle && bundle.components.length > 0 ? 'grid gap-8 lg:grid-cols-2' : ''}>
          {bundle && bundle.components.length > 0 && (
            <div className="flex min-w-0 flex-col gap-3">
              <h2 className="text-2xl font-bold">Trong set gồm</h2>
              <GiftBoxContents
                lines={bundle.components.map((component) => ({
                  id: component.id,
                  role: component.componentRole,
                  name: component.optionLabel ? `${component.productName} (${component.optionLabel})` : component.productName,
                  quantity: component.quantity,
                  isComplimentary: component.componentRole === 'ACCESSORY',
                }))}
              />
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-3">
            <h2 id="details-heading" className="text-2xl font-bold">Thông tin chi tiết</h2>
            <VariantSpecs product={product} variant={variant} />
          </div>
        </section>
      )}

      <ProductReviews productId={product.id} ratingAverage={product.ratingAverage} reviewCount={product.reviewCount} />
      <SimilarProducts product={product} />
    </article>
  )
}
