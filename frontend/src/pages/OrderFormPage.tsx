import { useState, useEffect, useRef } from 'react'
import { useBranchStore } from '../store/branchStore'
import { useOrderStore } from '../store/orderStore'
import { useStyleDb } from '../hooks/useStyleDb'
import { useAuthStore } from '../store/authStore'
import { CATEGORIES } from '../constants/categories'
import { SIZES } from '../constants/machines'
import { printOrderForm } from '../utils/print'
import PageHeader from '../components/layout/PageHeader'
import type { Order, OrderRow } from '../types/index'

const TYPE_TAB_STYLES: Record<string, string> = {
  'rs-Production':  'bg-blue-900 text-white border-blue-700',
  'rs-Open Order':  'bg-yellow-400 text-gray-900 border-yellow-500',
  'kk-Production':  'bg-pink-200 text-pink-900 border-pink-300',
  'kk-Sampling':    'bg-white text-gray-800 border-gray-300',
  'kk-Open Order':  'bg-purple-200 text-purple-900 border-purple-300',
}

const EMPTY_ROW = (): OrderRow => ({
  styleNo: '', category: '', cutStyle: '', poNo: '', size: '', qty: 0, lotNo: '',
})

export default function OrderFormPage() {
  const { branch } = useBranchStore()
  const { branch: authBranch, role } = useAuthStore()
  const { orders, addOrder, updateOrder, nextOrderNumber } = useOrderStore()
  const { getStyle } = useStyleDb()
  const { orderType, setOrderType, availableOrderTypes, currentPrefix } = useBranchStore()

  const activeBranch = authBranch ?? branch ?? 'rs'
  const isRS = activeBranch === 'rs'
  const isRaas = activeBranch === 'raas'
  const isManager = role === 'manager'

  // Check if editing existing order
  const params = new URLSearchParams(window.location.search)
  const editOrderNo = params.get('edit')
  const editingOrder = editOrderNo ? orders.find((o) => o.orderNo === editOrderNo) : null
  const isEditing = !!editingOrder
  const lotsOnlyMode = isEditing && !isManager

  const [date, setDate] = useState(today())
  const [delivery, setDelivery] = useState('')
  const [customer, setCustomer] = useState('')
  const [signedBy, setSignedBy] = useState('')
  const [remarks, setRemarks] = useState('')
  const [rows, setRows] = useState<OrderRow[]>(Array.from({ length: 5 }, EMPTY_ROW))
  const [bulkStyles, setBulkStyles] = useState('')
  const [bulkLots, setBulkLots] = useState('')
  const [savedOrder, setSavedOrder] = useState<Order | null>(null)
  const [saving, setSaving] = useState(false)

  const dragField = useRef<'size' | 'qty' | 'category' | null>(null)
  const dragStartRow = useRef<number>(0)
  const dragValue = useRef<string>('')

  useEffect(() => {
    if (editingOrder) {
      setDate(editingOrder.date)
      setDelivery(editingOrder.delivery)
      setCustomer(editingOrder.customer)
      setSignedBy(editingOrder.signedBy)
      setRemarks(editingOrder.remarks)
      setRows(
        editingOrder.rows.length > 0
          ? editingOrder.rows
          : Array.from({ length: 5 }, EMPTY_ROW)
      )
      setOrderType(editingOrder.orderType)
    }
  }, [editOrderNo])

  const orderNo = isEditing
    ? editingOrder!.orderNo
    : nextOrderNumber(activeBranch, orderType, currentPrefix())

  function today() {
    return new Date().toISOString().split('T')[0]
  }

  function updateRow(idx: number, field: keyof OrderRow, value: string | number) {
    setRows((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], [field]: value }
      if (field === 'styleNo' && typeof value === 'string' && value.trim()) {
        const s = getStyle(value.trim())
        if (s) {
          next[idx].cutStyle = s.cutStyle
          if (isRS) next[idx].category = s.category as OrderRow['category']
        }
      }
      return next
    })
  }

  function addRows(n: number) {
    setRows((prev) => [...prev, ...Array.from({ length: n }, EMPTY_ROW)])
  }

  function removeRow(idx: number) {
    setRows((prev) => prev.filter((_, i) => i !== idx))
  }

  function handleBulkStyles(text: string) {
    setBulkStyles(text)
    const nums = text.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean)
    setRows((prev) => {
      const next = [...prev]
      while (next.length < nums.length) next.push(EMPTY_ROW())
      nums.forEach((sn, i) => {
        next[i] = { ...next[i], styleNo: sn }
        const s = getStyle(sn)
        if (s) {
          next[i].cutStyle = s.cutStyle
          if (isRS) next[i].category = s.category as OrderRow['category']
        }
      })
      return next
    })
  }

  function handleBulkLots(text: string) {
    setBulkLots(text)
    const lots = text.split('\n').map((x) => x.trim()).filter(Boolean)
    setRows((prev) => {
      const next = [...prev]
      lots.forEach((lot, i) => {
        if (next[i]) next[i] = { ...next[i], lotNo: lot }
      })
      return next
    })
  }

  function onDragStart(field: 'size' | 'qty' | 'category', idx: number, value: string) {
    dragField.current = field
    dragStartRow.current = idx
    dragValue.current = value
  }

  function onDragEnter(idx: number) {
    if (!dragField.current) return
    const from = Math.min(dragStartRow.current, idx)
    const to = Math.max(dragStartRow.current, idx)
    setRows((prev) => {
      const next = [...prev]
      for (let i = from; i <= to; i++) {
        next[i] = {
          ...next[i],
          [dragField.current!]:
            dragField.current === 'qty'
              ? Number(dragValue.current)
              : dragValue.current,
        }
      }
      return next
    })
  }

  function onDragEnd() {
    dragField.current = null
  }

  const totalPcs = rows.reduce((s, r) => s + (Number(r.qty) || 0), 0)

  async function handleSave() {
    const filledRows = rows.filter((r) => r.styleNo.trim())
    if (!filledRows.length) return
    setSaving(true)
    const order: Order = {
      orderNo,
      branch: activeBranch,
      orderType,
      date,
      delivery,
      customer,
      signedBy,
      remarks,
      rows: filledRows,
      totalPcs,
      savedAt: new Date().toISOString(),
    }
    if (isEditing) {
      await updateOrder(orderNo, { ...order })
    } else {
      await addOrder(order)
    }
    setSavedOrder(order)
    setSaving(false)
  }

  function handleClear() {
    if (isEditing) {
      window.location.href = '/orders'
      return
    }
    setDate(today())
    setDelivery('')
    setCustomer('')
    setSignedBy('')
    setRemarks('')
    setRows(Array.from({ length: 5 }, EMPTY_ROW))
    setBulkStyles('')
    setBulkLots('')
    setSavedOrder(null)
  }

  function copyColumn(field: keyof OrderRow) {
    if (!savedOrder) return
    const vals = savedOrder.rows.map((r) => String(r[field] ?? ''))
    navigator.clipboard.writeText(vals.join('\n'))
  }

  if (isRaas) {
    return (
      <div>
        <PageHeader title="New Order Form" subtitle="Raas — direct job sheets only" />
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-10 text-center">
          <div className="text-4xl mb-3">◈</div>
          <div className="text-xl font-bold text-purple-800 mb-2">No Order Form for Raas</div>
          <p className="text-purple-600 text-sm mb-4">Raas operates on direct job sheets only.</p>
          <button
            onClick={() => (window.location.href = '/job-sheet')}
            className="px-4 py-2 bg-purple-700 text-white rounded-lg text-sm font-medium"
          >
            New Job Sheet
          </button>
        </div>
      </div>
    )
  }

  const types = availableOrderTypes()
  const gridCols = isRS
    ? 'grid-cols-[24px_80px_90px_80px_80px_110px_60px_75px_28px]'
    : 'grid-cols-[24px_80px_80px_80px_110px_60px_75px_28px]'

  return (
    <div>
      <PageHeader
        title={isEditing ? `${lotsOnlyMode ? 'Add Lots' : 'Edit Order'} — ${orderNo}` : 'New Order Form'}
        subtitle={
          isEditing
            ? lotsOnlyMode
              ? 'Paste lot numbers from MIDAP then print updated form'
              : 'All fields editable'
            : 'Production or sampling order entry'
        }
        right={
          <div className="text-right">
            <div className="text-xs text-gray-400 font-mono mb-1">ORDER NO</div>
            <div className="text-xl font-mono font-medium text-gray-800">{orderNo}</div>
          </div>
        }
      />

      {isEditing && (
        <div className={`border rounded-xl px-5 py-3 mb-4 flex items-center gap-3 ${
          lotsOnlyMode ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'
        }`}>
          <span className={`text-sm font-medium ${lotsOnlyMode ? 'text-blue-700' : 'text-amber-700'}`}>
            {lotsOnlyMode
              ? 'Lot entry mode — only lot numbers are editable. Paste from MIDAP then print.'
              : 'Edit mode — all fields are editable.'}
          </span>
          <button
            onClick={() => (window.location.href = '/orders')}
            className="ml-auto text-xs border border-gray-300 text-gray-500 px-3 py-1.5 rounded-lg hover:border-gray-400 transition-colors"
          >
            Back to Orders
          </button>
        </div>
      )}

      {/* Type Tabs — hidden when editing */}
      {!isEditing && (
        <div className="flex gap-2 mb-5">
          {types.map((t) => {
            const key = `${activeBranch}-${t.key}`
            const isActive = orderType === t.key
            return (
              <button
                key={t.key}
                onClick={() => setOrderType(t.key)}
                className={`px-4 py-2 rounded-lg border text-sm font-semibold transition-all
                  ${isActive
                    ? TYPE_TAB_STYLES[key] ?? 'bg-gray-800 text-white border-gray-700'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                  }`}
              >
                {t.prefix}- &nbsp;{t.label}
              </button>
            )
          })}
        </div>
      )}

      {/* Order Details */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-sm font-semibold text-gray-700 mb-4">Order Details</div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Order No</label>
            <input
              value={orderNo}
              readOnly
              className="border border-red-200 bg-red-50 text-red-600 font-mono text-sm rounded-lg px-3 py-2"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Order Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              readOnly={lotsOnlyMode}
              className={`border border-gray-200 rounded-lg px-3 py-2 text-sm ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Delivery Date</label>
            <input
              type="date"
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
              readOnly={lotsOnlyMode}
              className={`border border-gray-200 rounded-lg px-3 py-2 text-sm ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Customer Name</label>
            <input
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              readOnly={lotsOnlyMode}
              placeholder="Party / Customer"
              className={`border border-gray-200 rounded-lg px-3 py-2 text-sm ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Signed By</label>
            <input
              value={signedBy}
              onChange={(e) => setSignedBy(e.target.value)}
              readOnly={lotsOnlyMode}
              placeholder="e.g. Pinky"
              className={`border border-gray-200 rounded-lg px-3 py-2 text-sm ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
            />
          </div>
          <div className="flex flex-col gap-1 col-span-2">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Remarks</label>
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              readOnly={lotsOnlyMode}
              placeholder="Any remarks"
              className={`border border-gray-200 rounded-lg px-3 py-2 text-sm ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
            />
          </div>
        </div>
      </div>

      {/* Style Rows */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-sm font-semibold text-gray-700 mb-1">
          {lotsOnlyMode ? 'Paste Lot Numbers' : 'Style Rows'}
        </div>
        <p className="text-xs text-gray-400 mb-4">
          {lotsOnlyMode
            ? 'Paste lot numbers from MIDAP below — fills in order automatically'
            : 'Drag the orange handle on Size, Qty or Category to fill down'}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-4">
          {!lotsOnlyMode && (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
                Paste Style Numbers
              </label>
              <textarea
                value={bulkStyles}
                onChange={(e) => handleBulkStyles(e.target.value)}
                rows={3}
                placeholder={'81940\n82743\n58608'}
                className="font-mono text-xs border border-gray-200 rounded-lg px-3 py-2 resize-none"
              />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
              {lotsOnlyMode ? 'Paste Lot Numbers from MIDAP (one per line)' : 'Paste Lot Numbers from FMS'}
            </label>
            <textarea
              value={bulkLots}
              onChange={(e) => handleBulkLots(e.target.value)}
              rows={3}
              placeholder={'541007\n541008\n540623'}
              className="font-mono text-xs border border-gray-200 rounded-lg px-3 py-2 resize-none"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-gray-200 rounded-lg">
          <div className={`grid gap-1 px-3 py-2 bg-gray-50 border-b border-gray-200 text-xs font-mono uppercase tracking-wider text-gray-400 ${gridCols}`}>
            <span>#</span>
            <span>Style No</span>
            {isRS && <span>Category</span>}
            <span>Cut Style</span>
            <span>PO No</span>
            <span>Size</span>
            <span>QTY</span>
            <span>Lot No</span>
            <span></span>
          </div>

          {rows.map((row, idx) => (
            <div
              key={idx}
              className={`grid gap-1 px-3 py-1.5 border-b border-gray-100 last:border-b-0 items-center ${gridCols}`}
            >
              <span className="text-xs text-gray-400 font-mono text-center">{idx + 1}</span>

              <input
                value={row.styleNo}
                onChange={(e) => updateRow(idx, 'styleNo', e.target.value)}
                placeholder="81940"
                readOnly={lotsOnlyMode}
                className={`border border-gray-200 rounded px-2 py-1 text-xs font-mono ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
              />

              {isRS && (
                <div className="relative">
                  <select
                    value={row.category ?? ''}
                    onChange={(e) => updateRow(idx, 'category', e.target.value)}
                    disabled={lotsOnlyMode}
                    className={`border border-gray-200 rounded px-2 py-1 text-xs w-full ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
                    onDragOver={(e) => e.preventDefault()}
                    onDragEnter={() => onDragEnter(idx)}
                  >
                    <option value="">—</option>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  {!lotsOnlyMode && (
                    <span
                      className="absolute right-0.5 bottom-0.5 w-2 h-2 bg-red-500 rounded-sm cursor-row-resize"
                      draggable
                      onDragStart={() => onDragStart('category', idx, row.category ?? '')}
                      onDragEnd={onDragEnd}
                      onDragOver={(e) => e.preventDefault()}
                    />
                  )}
                </div>
              )}

              <input
                value={row.cutStyle}
                onChange={(e) => updateRow(idx, 'cutStyle', e.target.value)}
                placeholder="Cut Style"
                className="border border-green-200 bg-green-50 rounded px-2 py-1 text-xs font-mono text-green-700"
              />

              <input
                value={row.poNo}
                onChange={(e) => updateRow(idx, 'poNo', e.target.value)}
                readOnly={lotsOnlyMode}
                placeholder="PO"
                className={`border border-gray-200 rounded px-2 py-1 text-xs font-mono ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
              />

              <div className="relative">
                <select
                  value={row.size}
                  onChange={(e) => updateRow(idx, 'size', e.target.value)}
                  disabled={lotsOnlyMode}
                  className={`border border-gray-200 rounded px-2 py-1 text-xs w-full ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDragEnter={() => onDragEnter(idx)}
                >
                  <option value="">—</option>
                  {SIZES.map((s) => <option key={s}>{s}</option>)}
                </select>
                {!lotsOnlyMode && (
                  <span
                    className="absolute right-0.5 bottom-0.5 w-2 h-2 bg-red-500 rounded-sm cursor-row-resize"
                    draggable
                    onDragStart={() => onDragStart('size', idx, row.size)}
                    onDragEnd={onDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                  />
                )}
              </div>

              <div className="relative">
                <input
                  type="number"
                  value={row.qty || ''}
                  onChange={(e) => updateRow(idx, 'qty', Number(e.target.value))}
                  readOnly={lotsOnlyMode}
                  placeholder="2"
                  min={1}
                  className={`border border-gray-200 rounded px-2 py-1 text-xs w-full ${lotsOnlyMode ? 'bg-gray-50 text-gray-400' : ''}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDragEnter={() => onDragEnter(idx)}
                />
                {!lotsOnlyMode && (
                  <span
                    className="absolute right-0.5 bottom-0.5 w-2 h-2 bg-red-500 rounded-sm cursor-row-resize"
                    draggable
                    onDragStart={() => onDragStart('qty', idx, String(row.qty))}
                    onDragEnd={onDragEnd}
                    onDragOver={(e) => e.preventDefault()}
                  />
                )}
              </div>

              <input
                value={row.lotNo}
                onChange={(e) => updateRow(idx, 'lotNo', e.target.value)}
                placeholder="541007"
                className={`border rounded px-2 py-1 text-xs font-mono ${
                  lotsOnlyMode
                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                    : 'border-gray-200'
                }`}
              />

              {!lotsOnlyMode ? (
                <button
                  onClick={() => removeRow(idx)}
                  className="text-gray-300 hover:text-red-500 text-xs font-bold transition-colors"
                >
                  ✕
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>

        {!lotsOnlyMode && (
          <div className="flex gap-2 mt-3 items-center">
            <button
              onClick={() => addRows(1)}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
            >
              + Row
            </button>
            <button
              onClick={() => addRows(5)}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
            >
              + 5 Rows
            </button>
            <span className="text-xs font-mono text-gray-400 ml-2">
              Total: <strong className="text-gray-700">{totalPcs}</strong> pcs
            </span>
          </div>
        )}

        <div className="flex gap-2 mt-4">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEditing ? 'Update Order' : 'Save Order'}
          </button>
          <button
            onClick={() => {
              const data: Order = {
                orderNo,
                branch: activeBranch,
                orderType,
                date,
                delivery,
                customer,
                signedBy,
                remarks,
                rows: rows.filter((r) => r.styleNo.trim()),
                totalPcs,
                savedAt: new Date().toISOString(),
              }
              printOrderForm(data)
            }}
            className="px-5 py-2 border border-gray-200 text-sm font-semibold rounded-lg hover:border-gray-400 transition-colors"
          >
            🖨 Print
          </button>
          <button
            onClick={handleClear}
            className="px-5 py-2 border border-gray-200 text-sm font-semibold rounded-lg hover:border-gray-400 transition-colors"
          >
            {isEditing ? 'Back' : 'Clear'}
          </button>
        </div>
      </div>

      {/* Tabular Copy View — manager only */}
      {savedOrder && isManager && (
        <div className="bg-white border border-gray-200 rounded-xl p-5">
          <div className="text-sm font-semibold text-gray-700 mb-1">Copy for MIDAP</div>
          <p className="text-xs text-gray-400 mb-3">
            Click any column header to copy that column. Paste into MIDAP bulk upload.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  {(
                    ['styleNo', ...(isRS ? ['category'] : []), 'cutStyle', 'poNo', 'size', 'qty', 'lotNo'] as (keyof OrderRow)[]
                  ).map((field) => (
                    <th
                      key={field}
                      onClick={() => copyColumn(field)}
                      className="border border-gray-200 px-3 py-2 bg-gray-50 font-mono uppercase tracking-wider text-gray-500 cursor-pointer hover:bg-red-50 hover:text-red-600 transition-colors text-left"
                    >
                      {field} ⎘
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {savedOrder.rows.map((r, i) => (
                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    <td className="border border-gray-200 px-3 py-1.5 font-mono">{r.styleNo}</td>
                    {isRS && <td className="border border-gray-200 px-3 py-1.5">{r.category}</td>}
                    <td className="border border-gray-200 px-3 py-1.5">{r.cutStyle}</td>
                    <td className="border border-gray-200 px-3 py-1.5 font-mono">{r.poNo}</td>
                    <td className="border border-gray-200 px-3 py-1.5">{r.size}</td>
                    <td className="border border-gray-200 px-3 py-1.5">{r.qty}</td>
                    <td className="border border-gray-200 px-3 py-1.5 font-mono">{r.lotNo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={() => printOrderForm(savedOrder)}
              className="px-3 py-1.5 text-xs bg-gray-900 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              🖨 Print Updated Form
            </button>
            <button
              onClick={() => setSavedOrder(null)}
              className="px-3 py-1.5 text-xs border border-gray-200 rounded-lg hover:border-gray-400"
            >
              Hide
            </button>
          </div>
        </div>
      )}

      {/* Print confirmation for printing role */}
      {savedOrder && !isManager && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-5">
          <div className="text-sm font-semibold text-green-700 mb-2">
            Lots updated successfully
          </div>
          <p className="text-xs text-green-600 mb-3">
            Print the updated form below — it now includes all lot numbers.
          </p>
          <button
            onClick={() => printOrderForm(savedOrder)}
            className="px-4 py-2 bg-green-700 text-white text-sm font-semibold rounded-lg hover:bg-green-600 transition-colors"
          >
            🖨 Print Updated Form with Lots
          </button>
        </div>
      )}
    </div>
  )
}