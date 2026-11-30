import { motion } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ProductFilters } from '../components/ProductFilters'
import { ProductGrid } from '../components/ProductGrid'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useCategories, useProducts } from '../hooks/useProducts'
import { useQuickAdd } from '../hooks/useQuickAdd'
import { isVisibleInStore } from '../productRules'
import { PRODUCT_TYPE_LABELS, type ProductType } from '../types'

export function ProductsPage() {
  const [search, setSearch] = useState('')
  const [params, setParams] = useSearchParams()
  const categoryId = params.get('categoryId') ?? undefined
  const setCategoryId = (id: string | undefined) => setParams(id ? { categoryId: id } : {}, { replace: true })
  const [productType, setProductType] = useState<ProductType>()
  const debouncedSearch = useDebouncedValue(search)
  const handleQuickAdd = useQuickAdd()

  const categories = useCategories()
  const products = useProducts({ search: debouncedSearch, categoryId, productType })
  const visibleProducts = (products.data ?? []).filter(isVisibleInStore)
  const activeCategory = categories.data?.find((category) => category.id === categoryId)
  const summary = [activeCategory?.name, productType ? PRODUCT_TYPE_LABELS[productType] : undefined, debouncedSearch.trim() ? `“${debouncedSearch.trim()}”` : undefined].filter(Boolean)

  return (
    <section className="flex flex-col gap-8">
      <header className="relative isolate overflow-hidden rounded-tl-[3rem] rounded-br-[3rem] rounded-tr-xl rounded-bl-xl border border-border bg-accent-soft px-6 py-9 text-accent-foreground md:px-10 md:py-12">
        <motion.span aria-hidden className="absolute -right-12 top-0 -z-10 h-full w-1/3 -skew-x-12 bg-primary/10" animate={{ x: [0, -14, 0] }} transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span
          aria-hidden
          className="absolute -bottom-10 right-20 -z-10 size-32 rounded-br-[2.5rem] rounded-tl-[2.5rem] border-2 border-primary/30"
          animate={{ rotate: [12, 24, 12] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="relative flex max-w-2xl flex-col gap-3">
          <span className="w-fit border-b-2 border-accent pb-0.5 text-xs font-bold uppercase tracking-widest text-primary">Giftly · Bộ sưu tập</span>
          <h1 className="text-4xl font-bold md:text-5xl">Cửa hàng</h1>
          <p className="opacity-80">Set quà thiết kế sẵn, hộp quà và những món quà lẻ cho từng dịp.</p>
        </motion.div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        <ProductFilters
          search={search}
          onSearchChange={setSearch}
          categories={categories.data ?? []}
          activeCategoryId={categoryId}
          onCategoryChange={setCategoryId}
          activeType={productType}
          onTypeChange={setProductType}
        />

        <div className="flex min-w-0 flex-col gap-4">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-l-4 border-accent pl-3 text-sm" aria-live="polite">
            <span className="text-base font-bold">{products.isLoading ? 'Đang tải…' : `${visibleProducts.length} sản phẩm`}</span>
            {summary.length > 0 && <span className="text-muted-foreground">{summary.join(' · ')}</span>}
          </p>
          <ProductGrid
            products={visibleProducts}
            isLoading={products.isLoading}
            error={products.error}
            onQuickAdd={handleQuickAdd}
            onRetry={products.reload}
            columnsClassName="grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-3"
          />
        </div>
      </div>
    </section>
  )
}
