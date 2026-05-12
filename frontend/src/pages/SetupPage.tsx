import { useState } from 'react'
import PageHeader from '../components/layout/PageHeader'

export default function SetupPage() {
  const [url, setUrl] = useState(import.meta.env.VITE_SUPABASE_URL ?? '')
  const [key, setKey] = useState(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '')
  const [jsStart, setJsStart] = useState('100576')
  const [connStatus, setConnStatus] = useState('')
  const [testing, setTesting] = useState(false)

  async function testConn() {
    if (!url || !key) return
    setTesting(true)
    setConnStatus('Testing...')
    try {
      const res = await fetch(`${url}/rest/v1/branches?select=code`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      })
      const data = await res.json()
      if (Array.isArray(data)) {
        setConnStatus(`✓ Connected — ${data.length} branches found`)
      } else {
        setConnStatus('⚠ Unexpected response')
      }
    } catch {
      setConnStatus('✗ Connection failed')
    }
    setTesting(false)
  }

  return (
    <div>
      <PageHeader title="Setup" subtitle="Supabase and system configuration" />

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4 max-w-2xl">
        <div className="text-sm font-semibold text-gray-700 mb-4">Supabase Credentials</div>
        <div className="space-y-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
              Project URL
            </label>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxx.supabase.co"
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
              Anon Public Key
            </label>
            <input
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="eyJhbGci..."
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-mono uppercase tracking-wider text-gray-400">
              Starting Job Sheet Number
            </label>
            <input
              value={jsStart}
              onChange={(e) => setJsStart(e.target.value)}
              type="number"
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono w-40"
            />
          </div>
        </div>
        <div className="flex items-center gap-3 mt-4">
          <button
            onClick={testConn}
            disabled={testing}
            className="px-4 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            Test Connection
          </button>
          {connStatus && (
            <span className={`text-sm ${connStatus.startsWith('✓') ? 'text-green-600' : connStatus.startsWith('✗') ? 'text-red-500' : 'text-gray-500'}`}>
              {connStatus}
            </span>
          )}
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 max-w-2xl">
        <div className="text-sm font-semibold text-gray-700 mb-3">System Info</div>
        <div className="space-y-2 text-xs font-mono text-gray-500">
          <div>Supabase URL: {import.meta.env.VITE_SUPABASE_URL || '—'}</div>
          <div>API URL: {import.meta.env.VITE_API_URL || '—'}</div>
          <div>Version: 1.0.0</div>
        </div>
      </div>
    </div>
  )
}