import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import { ExternalLink, ImageOff } from 'lucide-react'
import { useState } from 'react'

/** Đọc trường chuỗi đầu tiên có giá trị trong danh sách tên trường có thể có. */
export function pickString(source: object | null | undefined, keys: string[]): string | null {
  if (!source) return null
  const record = source as Record<string, unknown>
  for (const key of keys) {
    const value = record[key]
    if (typeof value === 'string' && value.trim() !== '') return value
  }
  return null
}

// Nếu tên trường trong type của bạn khác, thêm vào hai danh sách này.
export const IMAGE_KEYS = [
  'imageUrl',
  'mainImageUrl',
  'primaryImageUrl',
  'productImageUrl',
  'imageUrlSnapshot',
  'imageSnapshot',
  'thumbnailUrl',
]
export const PRODUCT_ID_KEYS = ['productId', 'productIdSnapshot']

/** Route trang chi tiết sản phẩm của admin. Sửa ở đây nếu route thật khác. */
export const productDetailHref = (productId: string) => `/admin/products/${productId}`

export const getImage = (source: object | null | undefined): string | null => pickString(source, IMAGE_KEYS)

export function getProductHref(source: object | null | undefined): string | null {
  const id = pickString(source, PRODUCT_ID_KEYS)
  return id ? productDetailHref(id) : null
}

/** Ảnh sản phẩm vuông; có `href` thì bấm vào mở trang chi tiết ở tab mới. */
export function ProductThumb({
  src,
  alt,
  size = 56,
  href = null,
}: {
  src: string | null
  alt: string
  size?: number
  href?: string | null
}) {
  const [failed, setFailed] = useState(false)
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
      {src && !failed ? (
        <Box
          component="img"
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .2s' }}
        />
      ) : (
        <ImageOff size={Math.max(16, Math.round(size / 2.5))} aria-label="Không có ảnh" />
      )}
    </Box>
  )
  if (!href) return box
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Xem chi tiết sản phẩm ${alt}`}
      sx={{ display: 'block', flexShrink: 0, '&:hover img': { transform: 'scale(1.06)' } }}
    >
      {box}
    </Link>
  )
}

/** Tên sản phẩm; có `href` thì thành liên kết mở tab mới. */
export function ProductNameLink({ name, href }: { name: string; href: string | null }) {
  if (!href) return <>{name}</>
  return (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      color="inherit"
      underline="hover"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
    >
      {name}
      <ExternalLink size={13} style={{ opacity: 0.6 }} />
    </Link>
  )
}