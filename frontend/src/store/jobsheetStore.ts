import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { JobSheet } from '../types/index'
import { supabase } from '../lib/supabase'

interface JobSheetState {
  jobSheets: JobSheet[]
  loading: boolean
  addJobSheet: (js: JobSheet) => Promise<void>
  markSent: (jobNo: string) => void
  markReturned: (jobNo: string, operator: string, notes?: string) => void
  deleteJobSheet: (jobNo: string) => void
  getByJobNo: (jobNo: string) => JobSheet | undefined
  nextJobNo: (startFrom?: number) => number
}

export const useJobSheetStore = create<JobSheetState>()(
  persist(
    (set, get) => ({
      jobSheets: [],
      loading: false,

      addJobSheet: async (js) => {
        set((state) => ({ jobSheets: [...state.jobSheets, js] }))
        const { error } = await supabase.from('lots').insert(
          js.rows.map((r) => ({
            lot_number: r.lotNo || `JS-${js.jobNo}-${r.styleNo}`,
            style_number: r.styleNo,
            branch_code: js.branch,
            current_step: 'jobsheet_received',
            current_fms: 'prod_1',
            status: 'in_progress',
          }))
        )
        if (error) console.error('Supabase lots insert:', error)
      },

      markSent: (jobNo) =>
        set((state) => ({
          jobSheets: state.jobSheets.map((j) =>
            j.jobNo === jobNo
              ? { ...j, status: 'Sent', sentAt: new Date().toISOString() }
              : j
          ),
        })),

      markReturned: (jobNo, operator, notes) =>
        set((state) => ({
          jobSheets: state.jobSheets.map((j) =>
            j.jobNo === jobNo
              ? {
                  ...j,
                  status: 'Returned',
                  returnedAt: new Date().toISOString(),
                  operator,
                  notes: notes ?? j.notes,
                }
              : j
          ),
        })),

      deleteJobSheet: (jobNo) =>
        set((state) => ({
          jobSheets: state.jobSheets.filter((j) => j.jobNo !== jobNo),
        })),

      getByJobNo: (jobNo) =>
        get().jobSheets.find((j) => j.jobNo === jobNo),

      nextJobNo: (startFrom = 100576) => {
        const sheets = get().jobSheets
        if (sheets.length === 0) return startFrom
        const max = Math.max(...sheets.map((j) => parseInt(j.jobNo) || 0))
        return Math.max(startFrom, max + 1)
      },
    }),
    { name: 'kk-jobsheet-store' }
  )
)