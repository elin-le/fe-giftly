import { useAsync } from '@/lib/useAsync'
import { productsApi } from '../api/productsApi'
import { useQuickAdd } from '../hooks/useQuickAdd'
import { isVisibleInStore } from '../productRules'
import type { Product } from '../types'
import { ProductCard } from './ProductCard'

const LIMIT = 4

/** Sản phẩm cùng danh mục (bỏ chính nó, bỏ hàng ngừng bán). Lỗi tải thì ẩn cả mục vì đây chỉ là gợi ý. */
export function SimilarProducts({ product }: { product: Pick<Product, 'id' | 'categoryId'> }) {
  const quickAdd = useQuickAdd()
  const { data } = useAsync(() => (product.categoryId ? productsApi.list({ categoryId: product.categoryId }) : Promise.resolve([])), [product.categoryId])
  const similar = (data ?? []).filter((candidate) => candidate.id !== product.id && isVisibleInStore(candidate)).slice(0, LIMIT)
  if (similar.length === 0) return null

  return (
    <section className="flex flex-col gap-4" aria-labelledby="similar-heading">
      <h2 id="similar-heading" className="text-2xl font-bold">
        Sản phẩm tương tự
      </h2>
      <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {similar.map((candidate) => (
          <ProductCard key={candidate.id} product={candidate} onQuickAdd={quickAdd} />
        ))}
      </div>
    </section>
  )
}
