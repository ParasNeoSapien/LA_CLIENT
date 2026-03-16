import { useRef, useState } from 'react'
import { useToast } from './Toast'

export default function KeyManager({ keys, setKeys, activeKeyId, onSelect }) {
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState({ name: '', keyId: '', pem: '', fileName: '' })
  const fileRef = useRef()
  const nameRef = useRef()
  const toast = useToast()

  function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    const match = file.name.match(/AuthKey_([A-Z0-9]+)\.p8/i)
    const reader = new FileReader()
    reader.onload = () => {
      setDraft(prev => ({
        ...prev,
        pem: reader.result,
        fileName: file.name,
        keyId: prev.keyId || match?.[1] || '',
      }))
    }
    reader.readAsText(file)
  }

  function save() {
    if (!draft.name.trim()) { toast('Label is required', 'err'); return }
    if (!draft.pem) { toast('Upload a .p8 file', 'err'); return }
    if (!draft.keyId.trim()) { toast('Key ID is required', 'err'); return }
    const entry = { id: crypto.randomUUID(), name: draft.name.trim(), keyId: draft.keyId.trim(), pem: draft.pem, fileName: draft.fileName, created: Date.now() }
    setKeys(prev => [entry, ...prev])
    onSelect(entry.id)
    setDraft({ name: '', keyId: '', pem: '', fileName: '' })
    setAdding(false)
    toast(`Saved "${entry.name}"`, 'ok')
  }

  function remove(id) {
    const k = keys.find(k => k.id === id)
    setKeys(prev => prev.filter(k => k.id !== id))
    toast(`Removed "${k.name}"`, 'info')
  }

  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: adding || keys.length > 0 ? 14 : 0 }}>
        <div className="section-label" style={{ margin: 0 }}>Auth Keys</div>
        <button
          className="btn"
          style={{ padding: '5px 12px', fontSize: 11, fontWeight: 600, ...(adding ? { color: 'var(--red)' } : {}) }}
          onClick={() => { setAdding(!adding); setTimeout(() => nameRef.current?.focus(), 50) }}
        >
          {adding ? '✕ Cancel' : '+ Add Key'}
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="fade-in" style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              ref={nameRef}
              className="input"
              placeholder="Label (e.g. NeoSapien Prod)"
              value={draft.name}
              onChange={e => setDraft(p => ({ ...p, name: e.target.value }))}
              style={{ flex: 2 }}
            />
            <input
              className="input mono"
              placeholder="Key ID"
              value={draft.keyId}
              onChange={e => setDraft(p => ({ ...p, keyId: e.target.value }))}
              style={{ flex: 1, fontSize: 12 }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn"
              style={{ padding: '8px 14px', fontSize: 12, whiteSpace: 'nowrap', flexShrink: 0 }}
              onClick={() => fileRef.current.click()}
            >
              {draft.fileName ? 'Replace .p8' : 'Upload .p8'}
            </button>
            <span style={{ fontSize: 11, color: draft.fileName ? 'var(--green)' : 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {draft.fileName || 'No file selected'}
            </span>
            <input ref={fileRef} type="file" accept=".p8" onChange={handleFile} style={{ display: 'none' }} />
          </div>
          <button
            className="btn"
            style={{ padding: '9px 0', fontSize: 12, fontWeight: 700, color: 'var(--green)', borderColor: 'var(--green-border)', background: 'var(--green-bg)' }}
            onClick={save}
          >
            Save Key
          </button>
        </div>
      )}

      {/* Empty state */}
      {keys.length === 0 && !adding && (
        <div style={{ textAlign: 'center', padding: '20px 0', fontSize: 12, color: 'var(--text3)' }}>
          No saved keys · click <span style={{ color: 'var(--text2)' }}>+ Add Key</span> to add one
        </div>
      )}

      {/* Key list */}
      {keys.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {keys.map(k => {
            const active = k.id === activeKeyId
            return (
              <div
                key={k.id}
                className="token-card"
                onClick={() => { onSelect(k.id); toast(`Using "${k.name}"`, 'info') }}
                style={active ? { borderColor: 'var(--green-border)', background: 'var(--green-bg)' } : {}}
              >
                <div style={{
                  width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                  background: active ? 'rgba(52,211,153,0.15)' : 'rgba(167,139,250,0.1)',
                  border: `1px solid ${active ? 'rgba(52,211,153,0.3)' : 'rgba(167,139,250,0.2)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
                }}>
                  🔑
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: active ? 'var(--green)' : 'var(--text)' }}>{k.name}</div>
                  <div className="mono" style={{ fontSize: 10, color: 'var(--text3)', marginTop: 1 }}>
                    {k.keyId} · {k.fileName}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 5, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                  {!active && (
                    <button
                      className="btn"
                      style={{ padding: '5px 10px', fontSize: 11, fontWeight: 600, color: 'var(--green)' }}
                      onClick={() => { onSelect(k.id); toast(`Using "${k.name}"`, 'info') }}
                    >
                      Use
                    </button>
                  )}
                  {active && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--green)', padding: '5px 6px' }}>✓ Active</span>
                  )}
                  <button
                    className="btn"
                    style={{ padding: '5px 9px', fontSize: 11, color: 'var(--text3)' }}
                    onClick={() => remove(k.id)}
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
