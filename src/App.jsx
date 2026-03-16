import { useState, useCallback } from 'react'
import { ToastProvider } from './components/Toast'
import { useLocalStorage } from './hooks/useLocalStorage'
import Sender from './components/Sender'
import History from './components/History'

export default function App() {
  const [tab, setTab] = useState('sender')
  const [tokens, setTokens] = useLocalStorage('la_tokens', [])
  const [history, setHistory] = useLocalStorage('la_history', [])
  const [senderRef, setSenderRef] = useState(null)

  const handleSent = useCallback((entry) => {
    setHistory(prev => {
      const existing = prev.find(h => h.key === entry.key)
      if (existing) {
        return prev.map(h => h.key === entry.key ? {
          ...h, lastEvent: entry.lastEvent, time: entry.time,
          token: entry.token, success: entry.success,
          ...(entry.lastEvent === 'start' ? { deviceToken: entry.token } : { activityToken: entry.token }),
        } : h)
      }
      return [entry, ...prev].slice(0, 20)
    })
  }, [setHistory])

  const handleLoadFromHistory = useCallback((h, mode) => {
    setTab('sender')
    setSenderRef({ h, mode })
  }, [])

  return (
    <ToastProvider>
      <div className="ambient" />
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 960, margin: '0 auto', padding: '36px 20px 60px', minHeight: '100vh' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(145deg, rgba(52,211,153,0.25) 0%, rgba(139,92,246,0.25) 100%)',
              border: '1px solid rgba(255,255,255,0.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
              boxShadow: '0 4px 16px rgba(52,211,153,0.1)',
            }}>
              📡
            </div>
            <h1 style={{
              fontSize: 22, fontWeight: 800, letterSpacing: -0.6,
              background: 'linear-gradient(120deg, #e8e8f4 20%, #9090b0 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              Live Activity Sender
            </h1>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text2)', letterSpacing: 0.3 }}>
            APNs Push Notifications
          </p>
        </div>

        {/* Tab bar */}
        <div className="tab-bar">
          {[
            { id: 'sender',  icon: '⚡', label: 'Sender' },
            { id: 'history', icon: '📋', label: 'History', count: history.length },
          ].map(t => (
            <button
              key={t.id}
              className={`tab-btn${tab === t.id ? ' active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
              {t.count > 0 && <span className="tab-badge">{t.count}</span>}
            </button>
          ))}
        </div>

        {/* Page content */}
        <div className="fade-in" key={tab}>
          {tab === 'sender' ? (
            <Sender
              tokens={tokens}
              setTokens={setTokens}
              onSent={handleSent}
              loadRef={senderRef}
              clearLoadRef={() => setSenderRef(null)}
            />
          ) : (
            <History
              history={history}
              setHistory={setHistory}
              onLoad={handleLoadFromHistory}
            />
          )}
        </div>
      </div>
    </ToastProvider>
  )
}
