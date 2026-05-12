import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Branch, OrderType } from '../types/index'
import { BRANCHES, getBranch } from '../constants/branches'

interface BranchState {
  branch: Branch
  orderType: OrderType
  setBranch: (branch: Branch) => void
  setOrderType: (type: OrderType) => void
  availableOrderTypes: () => { label: string; prefix: string; key: OrderType }[]
  currentPrefix: () => string
  hasOrderForm: () => boolean
}

export const useBranchStore = create<BranchState>()(
  persist(
    (set, get) => ({
      branch: 'rs',
      orderType: 'Production',

      setBranch: (branch) => {
        const config = getBranch(branch)
        const firstType = config.orderTypes[0]?.key ?? 'Production'
        set({ branch, orderType: firstType })
      },

      setOrderType: (orderType) => set({ orderType }),

      availableOrderTypes: () => {
        const config = getBranch(get().branch)
        return config.orderTypes
      },

      currentPrefix: () => {
        const { branch, orderType } = get()
        const config = getBranch(branch)
        return config.orderTypes.find((t) => t.key === orderType)?.prefix ?? 'P'
      },

      hasOrderForm: () => getBranch(get().branch).hasOrderForm,
    }),
    { name: 'kk-branch-store' }
  )
)