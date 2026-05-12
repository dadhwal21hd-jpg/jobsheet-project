import { useState } from 'react'
import { useBranchStore } from '../store/branchStore'
import { useJobSheetStore } from '../store/jobsheetStore'
import { useOrderStore } from '../store/orderStore'
import { useStyleDb } from '../hooks/useStyleDb'
import { MACHINES } from '../constants/machines'
import PageHeader from '../components/layout/PageHeader'
import type { Branch, JobSheet, JobSheetRow } from '../types/index'
import { useAuthStore } from '../store/authStore'


const EMPTY_ROW = (): JobSheetRow => ({
  styleNo: '',
  lotNo: '',
  designer: '',
  description: '',
  qty: 0,
  orderLink: '',
})

export default function JobSheetPage() {
  const { branch } = useBranchStore()
  const { branch: authBranch , branches } = useAuthStore()
  const { addJobSheet, nextJobNo } = useJobSheetStore()
  const { orders } = useOrderStore()
  const { getStyle, getCutStyleCombo } = useStyleDb()

  const activeBranch = authBranch ?? branch ?? 'rs'
  const jobNo = String(nextJobNo())

  const [date, setDate] = useState(today())
  const [type, setType] = useState<'Production' | 'Sampling'>('Production')
  const [party, setParty] = useState('')
  const [fabShirt, setFabShirt] = useState('')
  const [fabDupatta, setFabDupatta] = useState('')
  const [fabBottom, setFabBottom] = useState('')
  const [machine, setMachine] = useState('')
  const [extra, setExtra] = useState('')
  const [notes, setNotes] = useState('')
  const [orderLink, setOrderLink] = useState('')
  const [orderSuggestions, setOrderSuggestions] = useState<typeof orders>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [rows, setRows] = useState<JobSheetRow[]>(Array.from({ length: 3 }, EMPTY_ROW))
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerSelected, setPickerSelected] = useState<number[]>([])
  

  function today() {
    return new Date().toISOString().split('T')[0]
  }

  const linkedOrder = orders.find((o) => o.orderNo === orderLink)
  const usedStyles = rows.map((r) => r.styleNo).filter(Boolean)

  function updateRow(idx: number, field: keyof JobSheetRow, value: string | number) {
  setRows((prev) => {
    const next = [...prev]
    next[idx] = { ...next[idx], [field]: value }
    if (field === 'styleNo' && typeof value === 'string' && value.trim()) {
      const s = getStyle(value.trim())
      if (s) {
        const combo = getCutStyleCombo(s.cutStyle, activeBranch)
        if (combo && !next[idx].description) {
          next[idx].description = combo
        }
      }
    }
    return next
  })
}

  function addRow() {
    if (rows.length >= 15) return
    setRows((prev) => [...prev, EMPTY_ROW()])
  }

  function removeRow(idx: number) {
    setRows((prev) => prev.filter((_, i) => i !== idx))
  }

  function togglePick(idx: number) {
    setPickerSelected((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    )
  }

  function addPickedStyles() {
    if (!linkedOrder) return
    const toAdd = pickerSelected.map((i) => linkedOrder.rows[i])
    const newRows: JobSheetRow[] = toAdd.map((r) => {
      const s = getStyle(r.styleNo)
      return {
        styleNo: r.styleNo,
        lotNo: r.lotNo ?? '',
        designer: '',
        description: s ? getCutStyleCombo(s.cutStyle, activeBranch) : '',
        qty: r.qty,
        orderLink: linkedOrder.orderNo,
      }
    })
    setRows((prev) => {
      const filled = prev.filter((r) => r.styleNo.trim())
      const empty = prev.filter((r) => !r.styleNo.trim())
      return [...filled, ...newRows, ...empty]
    })
    setPickerSelected([])
    setPickerOpen(false)
  }

  async function handleSave() {
    const filledRows = rows.filter((r) => r.styleNo.trim())
    if (!filledRows.length) return
    setSaving(true)
    const sheet: JobSheet = {
      jobNo,
      branch: activeBranch,
      type,
      date,
      party,
      fabShirt,
      fabDupatta,
      fabBottom,
      machine,
      extra,
      notes,
      orderLink,
      rows: filledRows,
      status: 'Draft',
      savedAt: new Date().toISOString(),
    }
    await addJobSheet(sheet)
    setSaving(false)
    setSaved(true)
  }

  function handleClear() {
    setDate(today())
    setParty('')
    setFabShirt('')
    setFabDupatta('')
    setFabBottom('')
    setMachine('')
    setExtra('')
    setNotes('')
    setOrderLink('')
    setRows(Array.from({ length: 3 }, EMPTY_ROW))
    setSaved(false)
  }

  function buildPrintHTML() {
    let trs = ''
    let rn = 1
    rows.filter((r) => r.styleNo.trim()).forEach((r) => {
      trs += `<tr><td>${rn}</td><td class="dno">${r.styleNo}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
      rn++
      trs += `<tr><td>${rn}</td><td class="desc">${r.description}</td><td>${r.qty}</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
      rn++
    })
    while (rn <= 13) {
      trs += `<tr><td>${rn}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
      rn++
    }
    const brLabel = activeBranch === 'rs' ? 'R.STUDIO' : activeBranch === 'kk' ? 'KK' : 'RAAS'
    return `<!DOCTYPE html>
<html>
<head>
  <title>Job Sheet ${jobNo}</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:10px;margin:0;padding:10px;}
    .top{display:grid;grid-template-columns:1fr 2fr 1fr;border:2px solid #000;}
    .tc{padding:5px 8px;border-right:2px solid #000;}
    .tc:last-child{border-right:none;}
    .title{font-size:16px;font-weight:900;text-align:center;}
    .fab{border-collapse:collapse;width:100%;border:2px solid #000;border-top:none;}
    .fab td,.fab th{border:1px solid #000;padding:4px 7px;}
    .fab th{font-weight:bold;background:#f0f0f0;}
    .rows{border-collapse:collapse;width:100%;}
    .rows th{border:2px solid #000;padding:5px 6px;font-size:9px;font-weight:bold;text-align:center;background:#f8f8f8;}
    .rows td{border:1px solid #000;padding:4px 6px;font-size:10px;text-align:center;height:20px;}
    .dno{font-weight:900;font-size:12px;text-align:left;padding-left:8px;}
    .desc{font-size:9px;text-align:left;padding-left:8px;color:#555;}
    .foot{display:flex;justify-content:space-between;margin-top:8px;}
    .sign{border-top:1px solid #000;padding-top:3px;font-size:9px;font-weight:bold;text-align:center;min-width:120px;}
  </style>
</head>
<body>
  <div class="top">
    <div class="tc"><div style="font-size:9px;font-weight:bold;">No.</div><div style="color:red;font-size:15px;font-weight:bold;">${jobNo}</div></div>
    <div class="tc" style="text-align:center;"><div class="title">PRINTING JOBSHEET</div><div style="font-size:9px;">${brLabel} — ${type.toUpperCase()}</div></div>
    <div class="tc" style="border-right:none;text-align:right;"><div style="font-size:12px;font-weight:bold;">${date}</div></div>
  </div>
  <table class="fab">
    <tr><th>SHIRT</th><td>${fabShirt}</td><th>MACHINE PROFILE</th><td>${machine}</td></tr>
    <tr><th>DUPATTA</th><td>${fabDupatta}</td><th>EXTRA</th><td>${extra}</td></tr>
    <tr><th>BOTTOM</th><td>${fabBottom}</td><td colspan="2"></td></tr>
  </table>
  <table class="rows">
    <thead><tr>
      <th>SR.NO.</th>
      <th style="text-align:left;">DESIGN NO. / DESCRIPTION</th>
      <th>QTY</th>
      <th>SHIRT</th><th>OPERATOR</th>
      <th>DUPATTA</th><th>OPERATOR</th>
      <th>BOTTOM</th><th>OPERATOR</th>
    </tr></thead>
    <tbody>${trs}</tbody>
  </table>
  ${notes ? `<div style="margin-top:5px;font-size:9px;"><b>Notes:</b> ${notes}</div>` : ''}
  <div class="foot">
    <div class="sign">PARTY NAME</div>
    <div style="flex:1;"></div>
    <div class="sign">OPERATOR SIGN</div>
    <div style="flex:1;"></div>
    <div class="sign">CHECKED BY</div>
  </div>
</body>
</html>`
  }

  function handlePrint() {
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(buildPrintHTML())
    win.document.close()
    win.print()
  }

  return (
    <div>
      <PageHeader
        title="New Job Sheet"
        subtitle="Replaces handwritten sheet and diary"
        right={
          <div className="bg-gray-900 text-white px-4 py-2 rounded-lg text-right">
            <div className="text-xs opacity-50 font-mono">JOB SHEET NO.</div>
            <div className="text-xl font-mono font-medium">{jobNo}</div>
          </div>
        }
      />

      {saved && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-5 py-3 mb-4 flex items-center justify-between">
          <span className="text-green-700 text-sm font-medium">
            Job Sheet #{jobNo} saved successfully
          </span>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs bg-green-700 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              Print
            </button>
            <button
              onClick={handleClear}
              className="px-3 py-1.5 text-xs border border-green-300 text-green-700 rounded-lg hover:border-green-500 transition-colors"
            >
              + New Sheet
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-sm font-semibold text-gray-700 mb-4">Sheet Header</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Job Sheet No.</label>
            <input
              value={jobNo}
              readOnly
              className="border border-red-200 bg-red-50 text-red-600 font-mono text-sm rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'Production' | 'Sampling')}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            >
              <option>Production</option>
              <option>Sampling</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Party Name</label>
            <input
              value={party}
              onChange={(e) => setParty(e.target.value)}
              placeholder="Party name"
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="border-t border-gray-100 mt-4 pt-4">
          <div className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-3">
            Fabrics
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Shirt Fabric</label>
              <input
                value={fabShirt}
                onChange={(e) => setFabShirt(e.target.value)}
                placeholder="e.g. Banarsi Gold Buti"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Dupatta Fabric</label>
              <input
                value={fabDupatta}
                onChange={(e) => setFabDupatta(e.target.value)}
                placeholder="e.g. Chiku Chinon"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Bottom Fabric</label>
              <input
                value={fabBottom}
                onChange={(e) => setFabBottom(e.target.value)}
                placeholder="e.g. Chickenkari"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Machine Profile</label>
              <select
                value={machine}
                onChange={(e) => setMachine(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">— Select —</option>
                {MACHINES.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Extra</label>
              <input
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                placeholder="e.g. Kanchipuram Dupatta"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Design Rows */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-sm font-semibold text-gray-700 mb-4">Design Rows</div>

        {/* Order link with predictive dropdown */}
        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <label className="text-xs font-mono uppercase tracking-wider text-gray-400 whitespace-nowrap">
            Link Order No.
          </label>
          <div className="relative">
            <input
              value={orderLink}
              onChange={(e) => {
                const val = e.target.value
                setOrderLink(val)
                if (val.trim()) {
                  const q = val.toLowerCase()
                  const matches = orders.filter(
                    (o) =>
                      // Only show orders from branches this user has access to
                      branches.includes(o.branch as Branch) &&
                      // Only show orders that have lot numbers filled
                      o.rows.some((r) => r.lotNo.trim()) &&
                      (
                        o.orderNo.toLowerCase().includes(q) ||
                        o.customer.toLowerCase().includes(q)
                      )
                  )
                  setOrderSuggestions(matches.slice(0, 6))
                  setShowSuggestions(true)
                } else {
                  setShowSuggestions(false)
                }
              }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="Type order no or customer..."
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-64"
            />
            {showSuggestions && orderSuggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                {orderSuggestions.map((o) => (
                  <button
                    key={o.orderNo}
                    onMouseDown={() => {
                      setOrderLink(o.orderNo)
                      setShowSuggestions(false)
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                  >
                    <span className="font-mono font-semibold text-gray-800">{o.orderNo}</span>
                    <span className="text-gray-400 ml-2 text-xs">{o.customer}</span>
                    <span className="text-gray-300 ml-2 text-xs">{o.date}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => {
              if (!linkedOrder) {
                alert('Order not found. Save an order first.')
                return
              }
              setPickerOpen(true)
            }}
            className="px-3 py-2 text-xs border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
          >
            Pick Styles from Order
          </button>
          {linkedOrder && (
            <span className="text-xs text-green-600 font-mono">
              {linkedOrder.rows.length} styles in this order
            </span>
          )}
        </div>

        {/* Rows table */}
        <div className="overflow-x-auto border border-gray-200 rounded-lg mb-3">
          <div className="grid grid-cols-[24px_80px_75px_80px_1fr_60px_28px] gap-1 px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-mono uppercase tracking-wider text-gray-400">
            <span>#</span>
            <span>Style No</span>
            <span>Lot No</span>
            <span>Designer</span>
            <span>Description</span>
            <span>QTY</span>
            <span></span>
          </div>

          {rows.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-[24px_80px_75px_80px_1fr_60px_28px] gap-1 px-3 py-1.5 border-b border-gray-100 last:border-b-0 items-start"
            >
              <span className="text-xs text-gray-400 font-mono text-center pt-2">
                {idx + 1}
              </span>
              <input
                value={row.styleNo}
                onChange={(e) => updateRow(idx, 'styleNo', e.target.value)}
                placeholder="81940"
                className="border border-gray-200 rounded px-2 py-1 text-xs font-mono"
              />
              <input
                value={row.lotNo}
                onChange={(e) => updateRow(idx, 'lotNo', e.target.value)}
                placeholder="541007"
                className="border border-gray-200 rounded px-2 py-1 text-xs font-mono"
              />
              <input
                value={row.designer}
                onChange={(e) => updateRow(idx, 'designer', e.target.value)}
                placeholder="Initials"
                className="border border-gray-200 rounded px-2 py-1 text-xs"
              />
              <input
                value={row.description}
                onChange={(e) => updateRow(idx, 'description', e.target.value)}
                placeholder="Free text — e.g. NAYRA CUT + SHIRT + DUPATTA"
                className="border border-gray-200 rounded px-2 py-1 text-xs"
              />
              <input
                type="number"
                value={row.qty || ''}
                onChange={(e) => updateRow(idx, 'qty', Number(e.target.value))}
                placeholder="2"
                min={1}
                className="border border-gray-200 rounded px-2 py-1 text-xs"
              />
              <button
                onClick={() => removeRow(idx)}
                className="text-gray-300 hover:text-red-500 text-xs font-bold transition-colors pt-1.5"
              >
                x
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={addRow}
          className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
        >
          + Row
        </button>

        <div className="border-t border-gray-100 mt-4 pt-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
              Sheet Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Special instructions..."
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm resize-none"
            />
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Job Sheet'}
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2 border border-gray-200 text-sm font-semibold rounded-lg hover:border-gray-400 transition-colors"
          >
            Print
          </button>
          <button
            onClick={handleClear}
            className="px-5 py-2 border border-gray-200 text-sm font-semibold rounded-lg hover:border-gray-400 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Style Picker Modal */}
      {pickerOpen && linkedOrder && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto shadow-2xl">
            <div className="text-lg font-bold text-gray-800 mb-1">
              Pick Styles from Order
            </div>
            <div className="text-xs text-gray-400 mb-4 font-mono">
              {linkedOrder.orderNo} · {linkedOrder.customer} · {linkedOrder.rows.length} styles
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
              {linkedOrder.rows.map((r, i) => {
                const isUsed = usedStyles.includes(r.styleNo)
                const isSel = pickerSelected.includes(i)
                return (
                  <div
                    key={i}
                    onClick={() => !isUsed && togglePick(i)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all
                      ${isUsed
                        ? 'opacity-40 cursor-not-allowed bg-gray-50 border-gray-200'
                        : isSel
                        ? 'bg-red-50 border-red-400'
                        : 'border-gray-200 hover:border-gray-400'
                      }`}
                  >
                    <div className="font-mono text-sm font-semibold text-gray-800">
                      {r.styleNo}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {r.cutStyle || '—'}
                    </div>
                    <div className="text-xs text-gray-400">
                      Lot: {r.lotNo || '—'} · {r.qty} pcs
                    </div>
                    <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-xs font-mono
                      ${isUsed ? 'bg-gray-100 text-gray-400' : 'bg-green-100 text-green-700'}`}>
                      {isUsed ? 'Used' : 'Available'}
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setPickerOpen(false)
                  setPickerSelected([])
                }}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:border-gray-400 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={addPickedStyles}
                disabled={!pickerSelected.length}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-gray-700 transition-colors disabled:opacity-40"
              >
                Add {pickerSelected.length > 0 ? `(${pickerSelected.length})` : ''} Selected
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}