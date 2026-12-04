import type { DimensionUnit, Dimensions, Weight, WeightUnit } from '@/features/products/types'

const MM_PER_UNIT: Record<DimensionUnit, number> = { MM: 1, CM: 10, M: 1000, INCH: 25.4 }
const GRAM_PER_UNIT: Record<WeightUnit, number> = { G: 1, KG: 1000 }

export const toGrams = (weight: Weight): number => weight.value * GRAM_PER_UNIT[weight.unit]

/** Checks whether one item fits inside the box in any axis-aligned orientation. */
export function fitsInsideBox(item: Dimensions, box: Dimensions): boolean {
  const itemSides = [item.length, item.width, item.height].map((side) => side * MM_PER_UNIT[item.unit])
  const boxSides = [box.length, box.width, box.height].map((side) => side * MM_PER_UNIT[box.unit])
  if ([...itemSides, ...boxSides].some((side) => !Number.isFinite(side) || side <= 0)) return false

  const [length, width, height] = itemSides
  const [boxLength, boxWidth, boxHeight] = boxSides
  if (
    length === undefined || width === undefined || height === undefined
    || boxLength === undefined || boxWidth === undefined || boxHeight === undefined
  ) return false

  return (
    (length <= boxLength && width <= boxWidth && height <= boxHeight)
    || (length <= boxLength && height <= boxWidth && width <= boxHeight)
    || (width <= boxLength && length <= boxWidth && height <= boxHeight)
    || (width <= boxLength && height <= boxWidth && length <= boxHeight)
    || (height <= boxLength && length <= boxWidth && width <= boxHeight)
    || (height <= boxLength && width <= boxWidth && length <= boxHeight)
  )
}

/** "22 × 22 × 10 cm" */
export const formatDimensions = ({ length, width, height, unit }: Dimensions): string =>
  `${length} × ${width} × ${height} ${unit.toLowerCase()}`

/** "2,5 kg" */
export function formatWeight({ value, unit }: Weight): string {
  const text = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value)
  return `${text} ${unit === 'G' ? 'g' : 'kg'}`
}
