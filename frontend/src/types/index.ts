export type Branch = 'rs' | 'kk' | 'raas'

export type OrderType = 'Production' | 'Sampling' | 'Open Order'

export type Category = 'PRET' | 'COUTURE' | 'INDO WESTERN'

export interface OrderRow {
  styleNo: string
  category?: Category | ''
  cutStyle: string
  size: string
  poNo: string
  qty: number
  lotNo: string
}

export interface Order {
  id?: string
  orderNo: string
  branch: Branch
  orderType: OrderType
  date: string
  delivery: string
  customer: string
  signedBy: string
  remarks: string
  rows: OrderRow[]
  totalPcs: number
  savedAt: string
}

export interface JobSheetRow {
  styleNo: string
  lotNo: string
  designer: string
  description: string
  qty: number
  orderLink?: string
}

export interface JobSheet {
  id?: string
  jobNo: string
  branch: string
  type: 'Production' | 'Sampling'
  date: string
  party: string
  fabShirt: string
  fabDupatta: string
  fabBottom: string
  machine: string
  extra: string
  notes: string
  orderLink: string
  rows: JobSheetRow[]
  status: 'Draft' | 'Sent' | 'Returned'
  savedAt: string
  sentAt?: string
  returnedAt?: string
  operator?: string
}

export interface StyleRecord {
  styleNo: string
  cutStyle: string
  category: string
}

export interface CutStyle {
  code: string
  name: string
  combo: string
}

export interface WIPEvent {
  id: string
  lotNumber: string
  styleNumber: string
  stepKey: string
  stepName: string
  fmsCode: string
  fmsInstance?: string
  entityType: 'lot' | 'outfit' | 'dupatta'
  doerName: string
  plannedDate: string
  actualDate: string
  status: 'Completed' | 'Pending' | 'Delayed'
  delayValue?: string
  delayMinutes?: number
  conditionResult?: 'yes' | 'no'
  extraData?: Record<string, unknown>
  syncedAt: string
}

export interface Lot {
  id: string
  lotNumber: string
  styleNumber: string
  branchCode: string
  quantity: number
  currentStep: string
  currentFms: string
  status: 'in_progress' | 'on_hold' | 'dispatched' | 'returned'
  isOnHold: boolean
  holdReason?: string
  updatedAt: string
}

export interface StepCapacity {
  currentStep: string
  stepName: string
  fmsCode: string
  fmsName: string
  lotCount: number
  pieceCount: number
}