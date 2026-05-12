import { useState } from 'react'
import { useStyleDb } from '../hooks/useStyleDb'
import { useAuthStore } from '../store/authStore'
import PageHeader from '../components/layout/PageHeader'
import type { CutStyle } from '../types/index'

const CHIPS = [
  'SHIRT', 'DUPATTA', 'BOTTOM', 'BORDER', 'NECK PATCH',
  'GARARA', 'SHARARA', 'ALL OVER', 'SLEEVE', 'BLOUSE',
  'LEHNGA', 'CHOLI', 'ODHNI', 'KALIDAR', 'ANARKALI',
  'FARSHI BOTTOM', 'ATTACHMENT', 'INNER', 'KAPE',
]

function AddChip({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  function add(chip: string) {
    onChange(value ? value + ' + ' + chip : chip)
  }
  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {CHIPS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => add(c)}
          className="px-2 py-1 text-xs border border-gray-200 rounded-lg hover:border-gray-400 hover:bg-gray-50 transition-colors"
        >
          {c}
        </button>
      ))}
    </div>
  )
}

export default function CutStyleMasterPage() {
  const { branch } = useAuthStore()
  const activeBranch = branch ?? 'rs'
  const { getCutStyles, updateCutStyle, addCutStyle, deleteCutStyle } = useStyleDb()
  const cutStyles = getCutStyles(activeBranch)

  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingCode, setEditingCode] = useState<string | null>(null)
  const [formCode, setFormCode] = useState('')
  const [formName, setFormName] = useState('')
  const [formCombo, setFormCombo] = useState('')

  const filtered = search
    ? cutStyles.filter(
        (c) =>
          c.code.toLowerCase().includes(search.toLowerCase()) ||
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.combo.toLowerCase().includes(search.toLowerCase())
      )
    : cutStyles

  function openAdd() {
    setEditingCode(null)
    setFormCode('')
    setFormName('')
    setFormCombo('')
    setModalOpen(true)
  }

  function openEdit(cs: CutStyle) {
    setEditingCode(cs.code)
    setFormCode(cs.code)
    setFormName(cs.name)
    setFormCombo(cs.combo)
    setModalOpen(true)
  }

  function handleSave() {
    if (!formCode.trim()) return
    const code = formCode.trim().toUpperCase()
    if (editingCode) {
      updateCutStyle(editingCode, { name: formName, combo: formCombo }, activeBranch)
    } else {
      if (cutStyles.find((c) => c.code.toUpperCase() === code)) {
        alert('Cut style code already exists')
        return
      }
      addCutStyle({ code, name: formName, combo: formCombo }, activeBranch)
    }
    setModalOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Cut Style Master"
        subtitle={`${activeBranch.toUpperCase()} — default print combinations`}
        right={
          <button
            onClick={openAdd}
            className="px-4 py-2 bg-gray-900 text-white text-sm font-semibold rounded-lg hover:bg-gray-700 transition-colors"
          >
            + Add Cut Style
          </button>
        }
      />

      <div className="mb-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search cut styles..."
          className="w-full max-w-sm border border-gray-200 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div className="space-y-2">
        {filtered.map((cs) => {
          const parts = cs.combo
            ? cs.combo.split('+').map((p) => p.trim()).filter(Boolean)
            : []
          return (
            <div
              key={cs.code}
              className="bg-white border border-gray-200 rounded-xl px-4 py-3 flex items-center gap-4"
            >
              <div className="font-mono text-sm font-bold text-gray-800 w-24 shrink-0">
                {cs.code}
              </div>
              <div className="text-sm text-gray-500 w-48 shrink-0">
                {cs.name || '—'}
              </div>
              <div className="flex flex-wrap gap-1.5 flex-1">
                {parts.length > 0 ? (
                  parts.map((p) => (
                    <span
                      key={p}
                      className="px-2 py-0.5 bg-gray-100 border border-gray-200 rounded-full text-xs text-gray-600"
                    >
                      {p}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-gray-300 italic">
                    No combination set — click Edit to add
                  </span>
                )}
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => openEdit(cs)}
                  className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-gray-400 transition-colors"
                >
                  ✎ Edit
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Delete cut style ${cs.code}?`)) {
                      deleteCutStyle(cs.code, activeBranch)
                    }
                  }}
                  className="px-2 py-1 text-xs border border-gray-200 rounded hover:border-red-300 hover:text-red-500 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
          )
        })}

        {!filtered.length && (
          <div className="text-center py-16 text-gray-400 text-sm">
            No cut styles found
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <div className="text-lg font-bold text-gray-800 mb-4">
              {editingCode ? `Edit — ${editingCode}` : 'Add Cut Style'}
            </div>
            <div className="space-y-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Code</label>
                <input
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                  readOnly={!!editingCode}
                  placeholder="e.g. RNCG"
                  className={`border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono uppercase ${editingCode ? 'bg-gray-50 text-gray-400' : ''}`}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Full Name</label>
                <input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Nayra Cut Garara"
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-mono uppercase tracking-wider text-gray-400">Default Print Combination</label>
                <input
                  value={formCombo}
                  onChange={(e) => setFormCombo(e.target.value)}
                  placeholder="e.g. SHIRT + DUPATTA + GARARA + NECK PATCH"
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                />
                <AddChip value={formCombo} onChange={setFormCombo} />
              </div>
            </div>
            <div className="flex gap-2 justify-end mt-5">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:border-gray-400 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-gray-700 transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}