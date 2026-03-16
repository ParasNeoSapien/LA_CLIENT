import { useState, useRef } from 'react'
import { useToast } from './Toast'

export default function TokenManager({ tokens, setTokens, onSelect }) {
  const [name, setName] = useState('')
  const [value, setValue] = useState('')
  const [adding, setAdding] = useState(false)
  const nameRef = useRef()
  const toast = useToast()

  function save() {
    const n = name.trim()
    const v = value.trim()
    if (!n || !v) { toast('Name and token are required', 'err'); return }
    setTokens(prev => [{ name: n, value: v, created: Date.now() }, ...prev.filter(t => t.name !== n)])
    setName(''); setValue(''); setAdding(false)
    toast(`Saved "${n}"`, 'ok')
  }

  function remove(idx) {
    const t = tokens[idx]
    setTokens(prev => prev.filter((_, i) => i !== idx))
    toast(`Removed "${t.name}"`, 'info')
  }

  function use(t) {
    onSelect(t.value)
    toast(`Using "${t.name}"`, 'info')
  }

  return (
    <div className="card" style={{ padding: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: adding || tokens.length > 0 ? 14 : 0 }}>
        <div className="section-label" style={{ margin: 0 }}>Saved Tokens</div>
        <button
          className="btn"
          style={{ padding: '5px 12px', fontSize: 11, fontWeight: 600, ...(adding ? { color: 'var(--red)' } : {}) }}
          onClick={() => { setAdding(!adding); setTimeout(() => nameRef.current?.focus(), 50) }}
        >
          {adding ? '✕ Cancel' : '+ Add Token'}
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="fade-in" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              ref={nameRef}
              className="input"
              placeholder="Label (e.g. Paras's iPhone)"
              value={name}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && save()}
            />
            <textarea
              className="input mono"
              placeholder="Paste device or activity token..."
              value={value}
              onChange={e => setValue(e.target.value)}
              rows={2}
              style={{ resize: 'none', fontSize: 12, lineHeight: 1.6 }}
            />
            <button
              className="btn"
              style={{
                padding: '9px 0', fontSize: 12, fontWeight: 700,
                color: 'var(--green)', borderColor: 'var(--green-border)',
                background: 'var(--green-bg)',
              }}
              onClick={save}
            >
              Save Token
            </button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {tokens.length === 0 && !adding && (
        <div style={{ textAlign: 'center', padding: '20px 0', fontSize: 12, color: 'var(--text3)' }}>
          No saved tokens · click <span style={{ color: 'var(--text2)' }}>+ Add Token</span> to save one
        </div>
      )}

      {/* Token list */}
      {tokens.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {tokens.map((t, i) => (
            <div key={i} className="token-card" onClick={() => use(t)}>
              {/* Icon */}
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                background: 'rgba(96,165,250,0.1)',
                border: '1px solid rgba(96,165,250,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, color: '#60a5fa',
              }}>
                📱
              </div>

              {/* Info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{t.name}</div>
                <div className="mono" style={{
                  fontSize: 10, color: 'var(--text3)', marginTop: 1,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {t.value.slice(0, 36)}…
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                <button
                  className="btn"
                  style={{ padding: '5px 10px', fontSize: 11, fontWeight: 600, color: 'var(--green)' }}
                  onClick={() => use(t)}
                >
                  Use
                </button>
                <button
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 11, color: 'var(--text3)' }}
                  onClick={() => remove(i)}
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
