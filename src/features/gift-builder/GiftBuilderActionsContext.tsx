import { createContext, useContext, type ReactNode } from 'react'
import type { CapacityEstimate } from './types'

export type CapacityEstimateStatus = 'pending' | 'ready' | 'unavailable'

export interface GiftBuilderActions {
  removeItem: (variantId: string) => Promise<void>
  removingVariantId: string | null
  capacityEstimate: CapacityEstimate | null
  capacityEstimateStatus: CapacityEstimateStatus
  clearAfterPurchase: () => Promise<void>
}

const GiftBuilderActionsContext = createContext<GiftBuilderActions | null>(null)

export function GiftBuilderActionsProvider({
  value,
  children,
}: {
  value: GiftBuilderActions
  children: ReactNode
}) {
  return <GiftBuilderActionsContext.Provider value={value}>{children}</GiftBuilderActionsContext.Provider>
}

export function useGiftBuilderActions(): GiftBuilderActions {
  const actions = useContext(GiftBuilderActionsContext)
  if (!actions) throw new Error('GiftBuilderActionsProvider is required.')
  return actions
}
