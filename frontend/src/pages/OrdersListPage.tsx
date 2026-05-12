import React, { useState } from 'react'
import { useOrderStore } from '../store/orderStore'
import { useAuthStore } from '../store/authStore'
import { useBranchStore } from '../store/branchStore'
import { printOrderForm } from '../utils/print'
import PageHeader from '../components/layout/PageHeader'
import type { Order, OrderRow, Branch } from '../types/index'

const TYPE_BADGE: Record<string, string> = {
  'Production': 'bg-blue-50 text-blue-700 border-blue-200',
  'Open Order': 'bg-yellow-50 text-yellow-700 border-yellow-200',
  'Sampling':   'bg-purple-50 text-purple-700 border-purple-200',
}

export default function OrdersListPage() {
  const { orders, deleteOrder } = useOrderStore()
  const { role, allBranches, branches } = useAuthStore()
  const { branch } = useBranchStore()
  const isManager = role === 'manager'

  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null)
  const [selected, setSelected] = useState<string[]>([])

  const filtered = [...orders]
    .reverse()
    .filter((o) => allBranches ? true : branches.includes(o.branch as Branch))
    .filter((o) => {
      if (filterType && o.orderType !== filterType) return false
      if (search) {
        const q = search.toLowerCase()
        return (
          o.orderNo.toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.rows.some((r) => r.styleNo.toLowerCase().includes(q))
        )
      }
      return true
    })

  function toggleSelect(orderNo: string) {
    setSelected((prev) =>
      prev.includes(orderNo)
        ? prev.filter((n) => n !== orderNo)
        : [...prev, orderNo]
    )
  }

  function selectAll() {
    setSelected(filtered.map((o) => o.orderNo))
  }

  function selectNone() {
    setSelected([])
  }

  function printSelected() {
    if (selected.length > 20) {
      alert('Maximum 20 order forms per print run')
      return
    }
    orders
      .filter((o) => selected.includes(o.orderNo))
      .forEach((o) => printOrderForm(o))
  }

  function copyColumn(order: Order, field: keyof OrderRow) {
    const vals = order.rows.map((r) => String(r[field] ?? ''))
    navigator.clipboard.writeText(vals.join('\n'))
  }

  function copyAllTSV(order: Order) {
    const isRS = order.branch === 'rs'
    const cols = [
      'styleNo',
      ...(isRS ? ['category'] : []),
      'cutStyle', 'poNo', 'size', 'qty', 'lotNo',
    ] as (keyof OrderRow)[]
    const header = cols.join('\t')
    const body = order.rows
      .map((r) => cols.map((c) => r[c] ?? '').join('\t'))
      .join('\n')
    navigator.clipboard.writeText(header + '\n' + body)
  }

  return (
    <div>
      <PageHeader
        title="All Orders"
        subtitle={allBranches ? 'All branches' : `${branch?.toUpperCase()} branch`}
        right={
          <div className="flex gap-2">
            {selected.length > 0 && (
              <button
                onClick={printSelected}
                className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition-colors"
              >
                🖨 Print Selected ({selected.length})
              </button>
            )}
            {isManager && (
              <button
                onClick={() => (window.location.href = '/order-form')}
                className="px-4 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
              >
                + New Order
              </button>
            )}
          </div>
        }
      />

      <div className="flex gap-3 mb-5 flex-wrap">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order no, customer, style..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm min-w-48"
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-40"
        >
          <option value="">All Types</option>
          <option>Production</option>
          <option>Sampling</option>
          <option>Open Order</option>
        </select>
        <button
          onClick={selectAll}
          className="px-3 py-2 text-xs border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
        >
          Select All
        </button>
        <button
          onClick={selectNone}
          className="px-3 py-2 text-xs border border-gray-200 rounded-lg hover:border-gray-400 transition-colors"
        >
          None
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {!filtered.length ? (
          <div className="text-center py-16 text-gray-400 text-sm">
            No orders found
          </div>
        ) : (
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selected.length === filtered.length && filtered.length > 0}
                    onChange={(e) => e.target.checked ? selectAll() : selectNone()}
                    className="accent-red-500"
                  />
                </th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Order No</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Branch</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Type</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Customer</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Date</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Delivery</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Styles</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Pcs</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((order) => {
                const isExpanded = expandedOrder === order.orderNo
                const isRS = order.branch === 'rs'
                const isSelected = selected.includes(order.orderNo)
                const cols = [
                  'styleNo',
                  ...(isRS ? ['category'] : []),
                  'cutStyle', 'poNo', 'size', 'qty', 'lotNo',
                ] as (keyof OrderRow)[]

                return (
                  <React.Fragment key={order.orderNo}>
                    <tr className={`border-b border-gray-100 transition-colors ${isSelected ? 'bg-red-50' : 'hover:bg-gray-50'}`}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(order.orderNo)}
                          className="accent-red-500"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-gray-800">
                        {order.orderNo}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-gray-100 text-gray-700">
                          {order.branch.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${TYPE_BADGE[order.orderType] ?? ''}`}>
                          {order.orderType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{order.customer || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{order.date || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{order.delivery || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{order.rows.length}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">{order.totalPcs}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5 justify-end">
                          <button
                            onClick={() => printOrderForm(order)}
                            className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-gray-400 transition-colors"
                          >
                            🖨
                          </button>
                          {isManager && (
                            <button
                              onClick={() => setExpandedOrder(isExpanded ? null : order.orderNo)}
                              className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-gray-400 transition-colors"
                            >
                              {isExpanded ? 'Hide' : '⎘ Copy'}
                            </button>
                          )}
                          <button
                            onClick={() => (window.location.href = `/order-form?edit=${order.orderNo}`)}
                            className="px-2 py-1 text-xs border border-blue-200 text-blue-600 rounded hover:bg-blue-50 transition-colors"
                          >
                            {isManager ? '✎ Edit' : '✎ Add Lots'}
                          </button>
                          {isManager && (
                            <button
                              onClick={() => {
                                if (confirm(`Delete order ${order.orderNo}?`)) {
                                  deleteOrder(order.orderNo)
                                  setSelected((prev) => prev.filter((n) => n !== order.orderNo))
                                }
                              }}
                              className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-red-300 hover:text-red-500 transition-colors"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {isExpanded && isManager && (
                      <tr>
                        <td colSpan={10} className="px-4 py-4 bg-gray-50 border-b border-gray-200">
                          <div className="text-xs text-gray-400 mb-2">
                            Click any column header to copy → paste into MIDAP
                          </div>
                          <div className="overflow-x-auto">
                            <table className="text-xs border-collapse">
                              <thead>
                                <tr>
                                  {cols.map((field) => (
                                    <th
                                      key={field}
                                      onClick={() => copyColumn(order, field)}
                                      className="border border-gray-200 px-3 py-1.5 bg-white font-mono uppercase tracking-wider text-gray-400 cursor-pointer hover:bg-red-50 hover:text-red-500 transition-colors text-left whitespace-nowrap"
                                    >
                                      {field} ⎘
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {order.rows.map((r, i) => (
                                  <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                    <td className="border border-gray-200 px-3 py-1 font-mono">{r.styleNo}</td>
                                    {isRS && <td className="border border-gray-200 px-3 py-1">{r.category}</td>}
                                    <td className="border border-gray-200 px-3 py-1">{r.cutStyle}</td>
                                    <td className="border border-gray-200 px-3 py-1 font-mono">{r.poNo}</td>
                                    <td className="border border-gray-200 px-3 py-1">{r.size}</td>
                                    <td className="border border-gray-200 px-3 py-1">{r.qty}</td>
                                    <td className="border border-gray-200 px-3 py-1 font-mono">{r.lotNo}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          <button
                            onClick={() => copyAllTSV(order)}
                            className="mt-2 px-3 py-1 text-xs border border-gray-200 rounded hover:border-gray-400 transition-colors"
                          >
                            ⎘ Copy All as TSV
                          </button>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}