import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined'
import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { productsApi } from '@/features/products/api/productsApi'
import { getThumbnailUrl } from '@/features/products/productRules'
import type { Product } from '@/features/products/types'
import { useAsync } from '@/lib/useAsync'

/* ---------- tra cứu sản phẩm theo biến thể ---------- */

export interface ResolvedProduct {
  productId: string
  imageUrl: string | null
}

export type ProductLookup = (variantId: string | null | undefined) => ResolvedProduct | null

/** Tải danh sách sản phẩm một lần để tra "biến thể trong đơn -> sản phẩm + ảnh". */
export function useProductLookup(): ProductLookup {
  const products = useAsync(() => productsApi.list(), [])
  return useMemo(() => {
    const byVariant = new Map<string, ResolvedProduct>()
    for (const product of products.data ?? []) {
      for (const variant of product.variants) {
        byVariant.set(variant.id, { productId: product.id, imageUrl: getThumbnailUrl(product, variant.id) ?? null })
      }
    }
    return (variantId) => (variantId ? byVariant.get(variantId) ?? null : null)
  }, [products.data])
}

// Nếu tên trường trong type của bạn khác, thêm vào hai danh sách này.
const IMAGE_KEYS = ['imageUrl', 'mainImageUrl', 'primaryImageUrl', 'productImageUrl', 'imageUrlSnapshot', 'imageSnapshot', 'thumbnailUrl']
const PRODUCT_ID_KEYS = ['productId', 'productIdSnapshot']

function pickString(source: object, keys: string[]): string | null {
  const record = source as Record<string, unknown>
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim() !== '') return value
  }
  return null
}

export const productHref = (productId: string) => `/products/${productId}`

/** State gửi kèm khi sang trang sản phẩm để trang đó hiện nút quay lại. */
export const PRODUCT_LINK_STATE = { backTo: '/admin/orders', backLabel: 'Quay lại đơn hàng' }

export interface ResolvedLine {
  productId: string | null
  variantId: string | null
  href: string | null
  image: string | null
}

/** Xác định sản phẩm, đường dẫn và ảnh của một dòng đơn (sản phẩm hoặc thành phần). */
export function resolveLine(lookup: ProductLookup, line: object): ResolvedLine {
  const variantId = (line as { productVariantId?: string | null }).productVariantId ?? null
  const resolved = lookup(variantId)
  const productId = resolved?.productId ?? pickString(line, PRODUCT_ID_KEYS)
  return {
    productId,
    variantId,
    href: productId ? productHref(productId) : null,
    image: pickString(line, IMAGE_KEYS) ?? resolved?.imageUrl ?? null,
  }
}

/* ---------- ảnh ---------- */

const productRequests = new Map<string, Promise<Product | null>>()

/** Chỉ gọi API một lần cho mỗi sản phẩm dù có nhiều dòng dùng chung. */
function fetchProduct(productId: string): Promise<Product | null> {
  let request = productRequests.get(productId)
  if (!request) {
    request = productsApi.get(productId).catch(() => null)
    productRequests.set(productId, request)
  }
  return request
}

/** Ảnh sản phẩm vuông. Có `href` thì bấm vào sang trang chi tiết sản phẩm. */
export function OrderProductThumb({
  src,
  alt,
  size,
  href,
  productId,
  variantId,
}: {
  src: string | null
  alt: string
  size: number
  href: string | null
  productId: string | null
  variantId: string | null
}) {
  const [failed, setFailed] = useState(false)
  // Chỉ tải sản phẩm khi chưa có ảnh nào để hiển thị.
  const product = useAsync(
    () => (!src && productId ? fetchProduct(productId) : Promise.resolve(null)),
    [src, productId],
  )
  const imageSrc = src ?? (product.data ? getThumbnailUrl(product.data, variantId ?? undefined) ?? null : null)

  const box = (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 2,
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        bgcolor: 'action.hover',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'text.disabled',
      }}
    >
      {imageSrc && !failed ? (
        <Box
          component="img"
          src={imageSrc}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .2s' }}
        />
      ) : (
        <ImageOutlinedIcon sx={{ fontSize: Math.max(18, size / 2.5) }} aria-label="Không có ảnh" />
      )}
    </Box>
  )

  if (!href) return box
  return (
    <Link
      component={RouterLink}
      to={href}
      state={PRODUCT_LINK_STATE}
      data-product-link=""
      aria-label={`Xem chi tiết sản phẩm ${alt}`}
      sx={{ display: 'block', flexShrink: 0, '&:hover img': { transform: 'scale(1.06)' } }}
    >
      {box}
    </Link>
  )
}

/** Tên sản phẩm; có `href` thì bấm vào sang trang chi tiết sản phẩm. */
export function ProductNameLink({ name, href }: { name: string; href: string | null }) {
  if (!href) return <>{name}</>
  return (
    <Link component={RouterLink} to={href} state={PRODUCT_LINK_STATE} data-product-link="" color="inherit" underline="hover">
      {name}
    </Link>
  )
}