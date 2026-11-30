import { Search, SlidersHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/cn'
import { PRODUCT_TYPES, PRODUCT_TYPE_LABELS, type Category, type ProductType } from '../types'

/** Góc cạnh có độ mềm: hai góc chéo bo lớn, hai góc còn lại bo nhỏ. Dùng chung cho các nút lọc. */
const SHAPE = 'rounded-tl-2xl rounded-br-2xl rounded-tr-md rounded-bl-md'

interface ProductFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  categories: Category[]
  activeCategoryId: string | undefined
  onCategoryChange: (categoryId: string | undefined) => void
  activeType: ProductType | undefined
  onTypeChange: (type: ProductType | undefined) => void
}

function Option({ active, onClick, children, className }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'min-h-10 truncate px-3 py-2 text-left text-sm font-semibold transition-all',
        SHAPE,
        active ? 'bg-primary text-primary-foreground shadow-soft' : 'border border-border bg-surface-raised hover:-translate-y-0.5 hover:bg-accent-soft',
        className,
      )}
    >
      {children}
    </button>
  )
}

function Group({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
        <span aria-hidden className="h-0.5 w-5 bg-accent" />
        {title}
      </h2>
      <div className={className}>{children}</div>
    </div>
  )
}

/**
 * Điện thoại: ô tìm kiếm + nút "Bộ lọc" mở bảng lọc gọn (hai cột). Màn lớn (lg): thanh lọc cố định bên trái, luôn hiện.
 */
export function ProductFilters({ search, onSearchChange, categories, activeCategoryId, onCategoryChange, activeType, onTypeChange }: ProductFiltersProps) {
  const [isOpen, setIsOpen] = useState(false)
  const activeCount = (activeCategoryId ? 1 : 0) + (activeType ? 1 : 0)
  const canReset = activeCount > 0 || search.trim() !== ''
  const reset = () => {
    onSearchChange('')
    onCategoryChange(undefined)
    onTypeChange(undefined)
  }

  return (
    <aside aria-label="Bộ lọc sản phẩm" className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Tìm hộp quà, nến thơm, thiệp…"
            aria-label="Tìm sản phẩm"
            className={cn('pl-11', SHAPE)}
          />
        </div>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="product-filter-panel"
          onClick={() => setIsOpen((open) => !open)}
          className={cn('relative inline-flex min-h-11 shrink-0 items-center gap-2 border border-border bg-surface px-4 text-sm font-semibold lg:hidden', SHAPE, isOpen && 'bg-accent-soft')}
        >
          <SlidersHorizontal className="size-4" /> Bộ lọc
          {activeCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary text-[11px] text-primary-foreground">{activeCount}</span>}
        </button>
      </div>

      <div
        id="product-filter-panel"
        className={cn('flex-col gap-5 border border-border bg-surface p-4 shadow-soft rounded-tl-[2rem] rounded-br-[2rem] rounded-tr-lg rounded-bl-lg', isOpen ? 'flex' : 'hidden', 'lg:flex')}
      >
        <Group title="Danh mục" className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-1.5">
          {[{ id: undefined, name: 'Tất cả' }, ...categories].map((category) => (
            <Option key={category.id ?? 'all'} active={category.id === activeCategoryId} onClick={() => onCategoryChange(category.id)}>
              {category.name}
            </Option>
          ))}
        </Group>
        <Group title="Loại sản phẩm" className="flex flex-wrap gap-2">
          {[undefined, ...PRODUCT_TYPES].map((type) => (
            <Option key={type ?? 'all'} active={type === activeType} onClick={() => onTypeChange(type)} className="min-h-9 px-3 py-1.5 text-xs">
              {type ? PRODUCT_TYPE_LABELS[type] : 'Mọi loại'}
            </Option>
          ))}
        </Group>
        {canReset && (
          <button type="button" onClick={reset} className="self-start text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Xoá tất cả bộ lọc
          </button>
        )}
      </div>
    </aside>
  )
}
