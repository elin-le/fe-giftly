import { useMemo } from 'react'
import { productsApi } from '@/features/products/api/productsApi'
import type { Product } from '@/features/products/types'
import { useAsync } from '@/lib/useAsync'
import { splitCatalog } from '../catalog'

/** Tải riêng các loại thành phần custom bằng bộ lọc BE rồi gộp kết quả theo variant. */
export function useBuilderCatalog() {
  const products = useAsync(async () => {
    const [groups, categories] = await Promise.all([
      Promise.all([
        productsApi.list({ customComponentType: 'BOX' }),
        productsApi.list({ customOnly: true }),
        productsApi.list({ customComponentType: 'WRAPPING' }),
        productsApi.list({ customComponentType: 'RIBBON' }),
        productsApi.list({ customComponentType: 'FILLER' }),
        productsApi.list({ customComponentType: 'GREETING_CARD' }),
        productsApi.list({ customComponentType: 'ACCESSORY' }),
      ]),
      productsApi.categories(),
    ])
    const uniqueProducts = new Map<string, Product>()
    groups.flat().forEach((product) => uniqueProducts.set(product.id, product))
    return { products: [...uniqueProducts.values()], categories }
  }, [])
  const catalog = useMemo(() => splitCatalog(products.data?.products ?? []), [products.data])

  return { ...catalog, categories: products.data?.categories ?? [], isLoading: products.isLoading, error: products.error, reload: products.reload }
}
