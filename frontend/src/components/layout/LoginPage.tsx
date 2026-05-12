import { useState } from 'react'
import { useAuthStore } from '../../store/authStore'
import { useBranchStore } from '../../store/branchStore'
import type { Branch } from '../../types/index'

const PIN_BRANCH: Record<string, Branch> = {
  '9810': 'rs',
  '9988': 'kk',
  '1010': 'raas',
}

export default function LoginPage() {
  const { login } = useAuthStore()
  const { setBranch } = useBranchStore()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const success = login(pin)
    if (success) {
      const branch = PIN_BRANCH[pin.trim()]
      if (branch) setBranch(branch)
    } else {
      setError('Incorrect PIN')
      setPin('')
    }
  }

  function handleKey(digit: string) {
    if (pin.length < 6) {
      setPin((p) => p + digit)
      setError('')
    }
  }

  function handleBackspace() {
    setPin((p) => p.slice(0, -1))
    setError('')
  }

  const keys = ['1','2','3','4','5','6','7','8','9','backspace','0','']

  return (
    <div style={{ minHeight: '100vh', background: '#030712', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: 320, padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ color: '#fff', fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em' }}>
            KK Systems
          </div>
          <div style={{ color: '#4b5563', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 4, fontFamily: 'monospace' }}>
            Production Management
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 32 }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 16, height: 16, borderRadius: '50%',
                border: '2px solid',
                borderColor: i < pin.length ? '#fff' : '#374151',
                background: i < pin.length ? '#fff' : 'transparent',
                transition: 'all 0.15s',
              }}
            />
          ))}
        </div>

        {error && (
          <div style={{ textAlign: 'center', color: '#f87171', fontSize: 13, marginBottom: 16, fontFamily: 'monospace' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
            {keys.map((k, i) => {
              if (k === '') return <div key={i} />
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => k === 'backspace' ? handleBackspace() : handleKey(k)}
                  style={{
                    height: 56, borderRadius: 12, border: 'none',
                    background: '#1f2937', color: '#fff',
                    fontSize: k === 'backspace' ? 20 : 22,
                    fontWeight: 500, cursor: 'pointer',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#374151')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#1f2937')}
                >
                  {k === 'backspace' ? '⌫' : k}
                </button>
              )
            })}
          </div>

          <button
            type="submit"
            disabled={pin.length < 4}
            style={{
              width: '100%', height: 48, borderRadius: 12, border: 'none',
              background: pin.length >= 4 ? '#fff' : '#374151',
              color: pin.length >= 4 ? '#111' : '#6b7280',
              fontWeight: 600, fontSize: 14, cursor: pin.length >= 4 ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s',
            }}
          >
            Enter
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, color: '#4b5563', fontSize: 11, fontFamily: 'monospace' }}>
          Enter your branch PIN to continue
        </div>
      </div>
    </div>
  )
}