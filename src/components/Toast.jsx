import { useState, useCallback, createContext, useContext } from 'react'

const ToastContext = createContext()

export function useToast() {
  return useContext(ToastContext)
}

const TOAST_META = {
  ok:   { icon: '✓', color: 'var(--green)',  bg: 'var(--green-bg)',  border: 'var(--green-border)' },
  err:  { icon: '✗', color: 'var(--red)',    bg: 'var(--red-bg)',    border: 'var(--red-border)'   },
  info: { icon: 'i', color: 'rgba(148,163,184,0.9)', bg: 'rgba(148,163,184,0.08)', border: 'rgba(148,163,184,0.15)' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((msg, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev.slice(-3), { id, msg, type, out: false }])
    setTimeout(() => {
      setToasts(prev => prev.map(t => t.id === id ? { ...t, out: true } : t))
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 280)
    }, 2600)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div style={{
        position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
        zIndex: 1000, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center',
        pointerEvents: 'none',
      }}>
        {toasts.map(t => (
          <ToastItem key={t.id} msg={t.msg} type={t.type} out={t.out} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

function ToastItem({ msg, type, out }) {
  const meta = TOAST_META[type] || TOAST_META.info
  return (
    <div
      className={`toast${out ? ' out' : ''}`}
      style={{ borderColor: meta.border }}
    >
      <div style={{
        width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
        background: meta.bg, border: `1px solid ${meta.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 10, fontWeight: 700, color: meta.color,
      }}>
        {meta.icon}
      </div>
      <span style={{ color: meta.color }}>{msg}</span>
    </div>
  )
}
