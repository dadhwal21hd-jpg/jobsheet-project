import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { StyleRecord, CutStyle } from '../types/index'
import { getCutStylesByBranch } from '../constants/cutStyles'

interface StyleDbState {
  styles: StyleRecord[]
  cutStyleOverrides: Record<string, CutStyle[]>
  loadFromCSV: (text: string) => void
  getStyle: (styleNo: string) => StyleRecord | undefined
  getCutStyleCombo: (code: string, branch: string) => string
  getCutStyles: (branch: string) => CutStyle[]
  updateCutStyle: (code: string, updates: Partial<CutStyle>, branch: string) => void
  addCutStyle: (cs: CutStyle, branch: string) => void
  deleteCutStyle: (code: string, branch: string) => void
}

export const useStyleDb = create<StyleDbState>()(
  persist(
    (set, get) => ({
      styles: [],
      cutStyleOverrides: {},

      loadFromCSV: (text: string) => {
        const lines = text.trim().split('\n')
        if (!lines.length) return
        const headers = parseCSVLine(lines[0]).map((h) => h.trim().toLowerCase())
        const fieldMap: Record<string, string[]> = {
          styleNo:  ['style no','style_no','style number','style num','new style number'],
          initials: ['designer initials','initials','designer initial'],
          designNo: ['design number','design no','design num'],
          poNo:     ['po number','po num','po no','po_number'],
          cutStyle: ['cut style','cutstyle','cut_style'],
          category: ['category','pret or couture'],
          machine:  ['machine profile','machine'],
          fabric:   ['fabric'],
          colour:   ['colour','color'],
        }
        const idxMap: Record<string, number> = {}
        Object.keys(fieldMap).forEach((field) => {
          for (let i = 0; i < headers.length; i++) {
            if (fieldMap[field].some((n) => headers[i].includes(n))) {
              idxMap[field] = i
              break
            }
          }
        })
        const styles: StyleRecord[] = lines.slice(1)
          .map((line) => {
            const cols = parseCSVLine(line)
            const col = (f: string) =>
              idxMap[f] !== undefined ? (cols[idxMap[f]] ?? '').trim() : ''
            return {
              styleNo:  col('styleNo'),
              initials: col('initials'),
              designNo: col('designNo'),
              poNo:     col('poNo'),
              cutStyle: col('cutStyle'),
              category: col('category'),
              machine:  col('machine'),
              fabric:   col('fabric'),
              colour:   col('colour'),
            }
          })
          .filter((r) => r.styleNo && r.styleNo.toLowerCase() !== 'style no')
        set({ styles })
      },

      getStyle: (styleNo) => {
        const q = styleNo.trim().toLowerCase()
        return get().styles.find((s) => s.styleNo.trim().toLowerCase() === q)
      },

      getCutStyles: (branch) => {
        const overrides = get().cutStyleOverrides[branch]
        if (overrides && overrides.length > 0) return overrides
        return getCutStylesByBranch(branch)
      },

      getCutStyleCombo: (code, branch) => {
        const list = get().getCutStyles(branch)
        const q = code.trim().toUpperCase()
        return list.find((c) => c.code.toUpperCase() === q)?.combo ?? ''
      },

      updateCutStyle: (code, updates, branch) => {
        set((state) => {
          const current = state.getCutStyles(branch)
          const updated = current.map((c) =>
            c.code.toUpperCase() === code.toUpperCase() ? { ...c, ...updates } : c
          )
          return { cutStyleOverrides: { ...state.cutStyleOverrides, [branch]: updated } }
        })
      },

      addCutStyle: (cs, branch) => {
        set((state) => {
          const current = state.getCutStyles(branch)
          return { cutStyleOverrides: { ...state.cutStyleOverrides, [branch]: [...current, cs] } }
        })
      },

      deleteCutStyle: (code, branch) => {
        set((state) => {
          const current = state.getCutStyles(branch)
          return {
            cutStyleOverrides: {
              ...state.cutStyleOverrides,
              [branch]: current.filter((c) => c.code.toUpperCase() !== code.toUpperCase()),
            },
          }
        })
      },
    }),
    { name: 'kk-style-db' }
  )
)

function parseCSVLine(line: string): string[] {
  const cols: string[] = []
  let cur = ''
  let inQ = false
  for (const ch of line) {
    if (ch === '"') { inQ = !inQ }
    else if (ch === ',' && !inQ) { cols.push(cur); cur = '' }
    else cur += ch
  }
  cols.push(cur)
  return cols
}