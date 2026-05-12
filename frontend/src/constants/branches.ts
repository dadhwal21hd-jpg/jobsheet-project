import type { Branch, OrderType } from '../types/index'

export interface OrderTypeConfig {
  label: string
  prefix: string
  key: OrderType
}

export interface BranchConfig {
  code: Branch
  name: string
  hasOrderForm: boolean
  orderTypes: OrderTypeConfig[]
}

export const BRANCHES: BranchConfig[] = [
  {
    code: 'rs',
    name: 'R-Studio',
    hasOrderForm: true,
    orderTypes: [
      { label: 'Production', prefix: 'P', key: 'Production' },
      { label: 'Open Order', prefix: 'OP', key: 'Open Order' },
    ],
  },
  {
    code: 'kk',
    name: 'KK',
    hasOrderForm: true,
    orderTypes: [
      { label: 'Production', prefix: 'P', key: 'Production' },
      { label: 'Sampling', prefix: 'S', key: 'Sampling' },
      { label: 'Open Order', prefix: 'OP', key: 'Open Order' },
    ],
  },
  {
    code: 'raas',
    name: 'Raas',
    hasOrderForm: false,
    orderTypes: [],
  },
]

export const getBranch = (code: Branch) =>
  BRANCHES.find((b) => b.code === code)!

export const getOrderTypeConfig = (branch: Branch, type: OrderType) =>
  getBranch(branch).orderTypes.find((t) => t.key === type)

export const getPrefix = (branch: Branch, type: OrderType): string =>
  getOrderTypeConfig(branch, type)?.prefix ?? 'P'