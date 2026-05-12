import { useRef, useState } from 'react'
import { useStyleDb } from '../hooks/useStyleDb'
import { supabase } from '../lib/supabase'
import PageHeader from '../components/layout/PageHeader'

export default function StyleDatabasePage() {
  const { styles, loadFromCSV } = useStyleDb()
  const [search, setSearch] = useState('')
  const [lookup, setLookup] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const filtered = search
    ? styles.filter((s) =>
        s.styleNo.toLowerCase().includes(search.toLowerCase()) ||
        s.cutStyle.toLowerCase().includes(search.toLowerCase()) ||
        s.category.toLowerCase().includes(search.toLowerCase())
      )
    : styles

  const lookedUp = lookup.trim()
    ? styles.find(
        (s) => s.styleNo.trim().toLowerCase() === lookup.trim().toLowerCase()
      )
    : null

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      loadFromCSV(text)
    }
    reader.readAsText(file)
  }

  async function syncToSupabase() {
    if (!styles.length) {
      setSyncMsg('No styles loaded. Upload CSV first.')
      return
    }
    setSyncing(true)
    setSyncMsg('Syncing...')
    try {
      const rows = styles.map((s) => ({
        style_no: s.styleNo,
        cut_style: s.cutStyle,
        category: s.category,
        updated_at: new Date().toISOString(),
      }))
      const batchSize = 500
      let inserted = 0
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize)
        const { error } = await supabase
          .from('styles')
          .upsert(batch, { onConflict: 'style_no' })
        if (error) throw error
        inserted += batch.length
        setSyncMsg(`Syncing... ${inserted}/${rows.length}`)
      }
      setSyncMsg(`✓ ${rows.length} styles synced to Supabase`)
    } catch (err) {
      setSyncMsg(`✗ Sync failed: ${String(err)}`)
    }
    setSyncing(false)
  }

  return (
    <div>
      <PageHeader
        title="Style Database"
        subtitle="Upload historical CSV then sync to Supabase"
      />

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-sm font-semibold text-gray-700 mb-3">Upload CSV</div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-xs text-blue-700 mb-4">
          Required columns: <strong>Style Number, Cut Style, Category</strong> — extra columns ignored.
        </div>
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-gray-400 transition-colors"
        >
          <div className="text-3xl mb-2">📂</div>
          <div className="text-sm text-gray-500">Click to upload CSV</div>
          {styles.length > 0 && (
            <div className="font-mono text-xs text-green-600 mt-2">
              ✓ {styles.length} styles loaded
            </div>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          onChange={handleFile}
          className="hidden"
        />
        {styles.length > 0 && (
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={syncToSupabase}
              disabled={syncing}
              className="px-4 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : '↑ Sync to Supabase'}
            </button>
            {syncMsg && (
              <span className={`text-xs font-mono ${
                syncMsg.startsWith('✓') ? 'text-green-600' :
                syncMsg.startsWith('✗') ? 'text-red-500' : 'text-gray-500'
              }`}>
                {syncMsg}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
        <div className="text-sm font-semibold text-gray-700 mb-3">Quick Lookup</div>
        <input
          value={lookup}
          onChange={(e) => setLookup(e.target.value)}
          placeholder="Enter style number e.g. 81940"
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-72"
        />
        {lookup && (
          <div className="mt-3">
            {lookedUp ? (
              <div className="grid grid-cols-3 gap-3 bg-gray-50 rounded-lg p-4 max-w-md">
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-0.5">Style No</div>
                  <div className="text-sm font-semibold">{lookedUp.styleNo}</div>
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-0.5">Cut Style</div>
                  <div className="text-sm font-semibold">{lookedUp.cutStyle || '—'}</div>
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-0.5">Category</div>
                  <div className="text-sm font-semibold">{lookedUp.category || '—'}</div>
                </div>
              </div>
            ) : (
              <div className="text-sm text-gray-400 mt-2">
                Style #{lookup} not found
              </div>
            )}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200 flex justify-between items-center">
          <span className="text-xs font-mono text-gray-400 uppercase tracking-wider">
            {styles.length} styles loaded
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs w-48"
          />
        </div>
        {!styles.length ? (
          <div className="text-center py-16 text-gray-400 text-sm">
            Upload a CSV to load styles
          </div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2 font-mono uppercase tracking-wider text-gray-400">Style No</th>
                <th className="text-left px-4 py-2 font-mono uppercase tracking-wider text-gray-400">Cut Style</th>
                <th className="text-left px-4 py-2 font-mono uppercase tracking-wider text-gray-400">Category</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 300).map((s, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-4 py-2 font-mono font-semibold">{s.styleNo}</td>
                  <td className="px-4 py-2">{s.cutStyle || '—'}</td>
                  <td className="px-4 py-2">{s.category || '—'}</td>
                </tr>
              ))}
              {filtered.length > 300 && (
                <tr>
                  <td colSpan={3} className="text-center py-3 text-gray-400 font-mono">
                    ...and {filtered.length - 300} more
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}