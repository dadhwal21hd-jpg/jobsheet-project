import React, { useState } from 'react'
import { useJobSheetStore } from '../store/jobsheetStore'
import { useAuthStore } from '../store/authStore'
import PageHeader from '../components/layout/PageHeader'
import type { JobSheet } from '../types/index'

const STATUS_BADGE: Record<string, string> = {
  Draft:    'bg-gray-100 text-gray-600 border-gray-200',
  Sent:     'bg-green-50 text-green-700 border-green-200',
  Returned: 'bg-blue-50 text-blue-700 border-blue-200',
}

const BRANCH_BADGE: Record<string, string> = {
  rs:   'bg-blue-100 text-blue-800',
  kk:   'bg-red-100 text-red-800',
  raas: 'bg-purple-100 text-purple-800',
}

function buildPrintHTML(j: JobSheet): string {
  let trs = ''
  let rn = 1
  j.rows.forEach((r) => {
    trs += `<tr><td>${rn}</td><td class="dno">${r.styleNo}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
    rn++
    trs += `<tr><td>${rn}</td><td class="desc">${r.description}</td><td>${r.qty}</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
    rn++
  })
  while (rn <= 13) {
    trs += `<tr><td>${rn}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
    rn++
  }
  const brLabel = j.branch === 'rs' ? 'R.STUDIO' : j.branch === 'kk' ? 'KK' : 'RAAS'
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Job Sheet ${j.jobNo}</title>
      <style>
        body{font-family:Arial,sans-serif;font-size:10px;margin:0;padding:10px;}
        .sheet{page-break-after:always;}
        .sheet:last-child{page-break-after:avoid;}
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
      <div class="sheet">
        <div class="top">
          <div class="tc">
            <div style="font-size:9px;font-weight:bold;">No.</div>
            <div style="color:red;font-size:15px;font-weight:bold;">${j.jobNo}</div>
          </div>
          <div class="tc" style="text-align:center;">
            <div class="title">PRINTING JOBSHEET</div>
            <div style="font-size:9px;">${brLabel} — ${(j.type || '').toUpperCase()}</div>
          </div>
          <div class="tc" style="border-right:none;text-align:right;">
            <div style="font-size:12px;font-weight:bold;">${j.date || ''}</div>
          </div>
        </div>
        <table class="fab">
          <tr><th>SHIRT</th><td>${j.fabShirt || ''}</td><th>MACHINE PROFILE</th><td>${j.machine || ''}</td></tr>
          <tr><th>DUPATTA</th><td>${j.fabDupatta || ''}</td><th>EXTRA</th><td>${j.extra || ''}</td></tr>
          <tr><th>BOTTOM</th><td>${j.fabBottom || ''}</td><td colspan="2"></td></tr>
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
        ${j.notes ? `<div style="margin-top:5px;font-size:9px;"><b>Notes:</b> ${j.notes}</div>` : ''}
        <div class="foot">
          <div class="sign">PARTY NAME</div>
          <div style="flex:1;"></div>
          <div class="sign">OPERATOR SIGN</div>
          <div style="flex:1;"></div>
          <div class="sign">CHECKED BY</div>
        </div>
      </div>
    </body>
    </html>
  `
}

export default function JobSheetsListPage() {
  const { jobSheets, markSent, markReturned, deleteJobSheet } = useJobSheetStore()
  const { branch: authBranch, allBranches } = useAuthStore()

  const [search, setSearch] = useState('')
  const [filterBranch, setFilterBranch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [returnModal, setReturnModal] = useState<string | null>(null)
  const [returnOperator, setReturnOperator] = useState('')

  const filtered = [...jobSheets]
    .reverse()
    .filter((j) => allBranches ? true : j.branch === authBranch)
    .filter((j) => {
      if (filterBranch && j.branch !== filterBranch) return false
      if (filterStatus && j.status !== filterStatus) return false
      if (search) {
        const q = search.toLowerCase()
        return (
          j.jobNo.toLowerCase().includes(q) ||
          j.party.toLowerCase().includes(q) ||
          j.rows.some((r) => r.styleNo.toLowerCase().includes(q))
        )
      }
      return true
    })

  function toggleSelect(jobNo: string) {
    setSelected((prev) =>
      prev.includes(jobNo) ? prev.filter((j) => j !== jobNo) : [...prev, jobNo]
    )
  }

  function selectAll() {
    setSelected(filtered.map((j) => j.jobNo))
  }

  function selectNone() {
    setSelected([])
  }

  function printOne(j: JobSheet) {
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(buildPrintHTML(j))
    win.document.close()
    win.print()
  }

  function printSelected() {
    if (selected.length > 20) {
      alert('Maximum 20 sheets per print run')
      return
    }
    const sheets = jobSheets.filter((j) => selected.includes(j.jobNo))
    const combined = `
      <!DOCTYPE html><html><head><title>Job Sheets</title>
      <style>
        body{font-family:Arial,sans-serif;font-size:10px;margin:0;padding:10px;}
        .sheet{page-break-after:always;}
        .sheet:last-child{page-break-after:avoid;}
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
      </style></head><body>
      ${sheets.map((j) => {
        let trs = ''
        let rn = 1
        j.rows.forEach((r) => {
          trs += `<tr><td>${rn}</td><td class="dno">${r.styleNo}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
          rn++
          trs += `<tr><td>${rn}</td><td class="desc">${r.description}</td><td>${r.qty}</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
          rn++
        })
        while (rn <= 13) {
          trs += `<tr><td>${rn}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`
          rn++
        }
        const brLabel = j.branch === 'rs' ? 'R.STUDIO' : j.branch === 'kk' ? 'KK' : 'RAAS'
        return `
          <div class="sheet">
            <div class="top">
              <div class="tc"><div style="font-size:9px;font-weight:bold;">No.</div><div style="color:red;font-size:15px;font-weight:bold;">${j.jobNo}</div></div>
              <div class="tc" style="text-align:center;"><div class="title">PRINTING JOBSHEET</div><div style="font-size:9px;">${brLabel} — ${(j.type||'').toUpperCase()}</div></div>
              <div class="tc" style="border-right:none;text-align:right;"><div style="font-size:12px;font-weight:bold;">${j.date||''}</div></div>
            </div>
            <table class="fab">
              <tr><th>SHIRT</th><td>${j.fabShirt||''}</td><th>MACHINE PROFILE</th><td>${j.machine||''}</td></tr>
              <tr><th>DUPATTA</th><td>${j.fabDupatta||''}</td><th>EXTRA</th><td>${j.extra||''}</td></tr>
              <tr><th>BOTTOM</th><td>${j.fabBottom||''}</td><td colspan="2"></td></tr>
            </table>
            <table class="rows">
              <thead><tr>
                <th>SR.NO.</th><th style="text-align:left;">DESIGN NO. / DESCRIPTION</th><th>QTY</th>
                <th>SHIRT</th><th>OPERATOR</th><th>DUPATTA</th><th>OPERATOR</th><th>BOTTOM</th><th>OPERATOR</th>
              </tr></thead>
              <tbody>${trs}</tbody>
            </table>
            ${j.notes ? `<div style="margin-top:5px;font-size:9px;"><b>Notes:</b> ${j.notes}</div>` : ''}
            <div class="foot">
              <div class="sign">PARTY NAME</div><div style="flex:1;"></div>
              <div class="sign">OPERATOR SIGN</div><div style="flex:1;"></div>
              <div class="sign">CHECKED BY</div>
            </div>
          </div>`
      }).join('')}
      </body></html>
    `
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(combined)
    win.document.close()
    win.print()
  }

  return (
    <div>
      <PageHeader
        title="All Job Sheets"
        subtitle="Select up to 20 for batch print"
        right={
          <div className="flex gap-2">
            {selected.length > 0 && (
              <button
                onClick={printSelected}
                className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition-colors"
              >
                Print Selected ({selected.length})
              </button>
            )}
            <button
              onClick={() => (window.location.href = '/job-sheet')}
              className="px-4 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
            >
              + New
            </button>
          </div>
        }
      />

      <div className="flex gap-3 mb-5 flex-wrap">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search job no, party, style..."
          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm min-w-48"
        />
        {allBranches && (
          <select
            value={filterBranch}
            onChange={(e) => setFilterBranch(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-36"
          >
            <option value="">All Branches</option>
            <option value="rs">R-Studio</option>
            <option value="kk">KK</option>
            <option value="raas">Raas</option>
          </select>
        )}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-36"
        >
          <option value="">All Status</option>
          <option>Draft</option>
          <option>Sent</option>
          <option>Returned</option>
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
            No job sheets found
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
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Job No.</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Branch</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Type</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Date</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Party</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Fabrics</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Rows</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-400">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((j) => (
                <React.Fragment key={j.jobNo}>
                  <tr className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(j.jobNo)}
                        onChange={() => toggleSelect(j.jobNo)}
                        className="accent-red-500"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-gray-800">
                      {j.jobNo}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${BRANCH_BADGE[j.branch] ?? ''}`}>
                        {j.branch.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">{j.type}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{j.date || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{j.party || '—'}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {[j.fabShirt, j.fabDupatta, j.fabBottom].filter(Boolean).join(' / ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{j.rows.length}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_BADGE[j.status] ?? ''}`}>
                        {j.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 justify-end">
                        <button
                          onClick={() => printOne(j)}
                          className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-gray-400 transition-colors"
                        >
                          🖨
                        </button>
                        {j.status === 'Draft' && (
                          <button
                            onClick={() => markSent(j.jobNo)}
                            className="px-2 py-1 text-xs border border-green-200 text-green-700 rounded hover:bg-green-50 transition-colors"
                          >
                            Sent
                          </button>
                        )}
                        {j.status === 'Sent' && (
                          <button
                            onClick={() => {
                              setReturnModal(j.jobNo)
                              setReturnOperator('')
                            }}
                            className="px-2 py-1 text-xs border border-blue-200 text-blue-700 rounded hover:bg-blue-50 transition-colors"
                          >
                            Return
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Delete job sheet #${j.jobNo}?`)) {
                              deleteJobSheet(j.jobNo)
                            }
                          }}
                          className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-red-300 hover:text-red-500 transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Return Modal */}
      {returnModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-lg font-bold text-gray-800 mb-4">Mark as Returned</div>
            <div className="flex flex-col gap-1 mb-4">
              <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
                Operator Name
              </label>
              <input
                value={returnOperator}
                onChange={(e) => setReturnOperator(e.target.value)}
                placeholder="Who returned it?"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                autoFocus
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setReturnModal(null)}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:border-gray-400 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (returnModal) {
                    markReturned(returnModal, returnOperator)
                    setReturnModal(null)
                  }
                }}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-gray-700 transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}