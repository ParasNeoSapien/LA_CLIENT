import { useToast } from './Toast'

function ago(t) {
  const s = Math.floor((Date.now() - t) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

const EVENT_META = {
  start:  { color: 'var(--green)', bg: 'var(--green-bg)', border: 'var(--green-border)', icon: '▶' },
  update: { color: 'var(--amber)', bg: 'var(--amber-bg)', border: 'var(--amber-border)', icon: '↻' },
  end:    { color: 'var(--red)',   bg: 'var(--red-bg)',   border: 'var(--red-border)',   icon: '■' },
}

export default function History({ history, setHistory, onLoad }) {
  const toast = useToast()

  function clear() {
    if (!history.length) return
    setHistory([])
    toast('History cleared', 'info')
  }

  function remove(idx) {
    setHistory(prev => prev.filter((_, i) => i !== idx))
  }

  function load(idx, mode) {
    const h = history[idx]
    if (!h) return
    onLoad(h, mode)
    toast(`Loaded "${h.title}" → ${mode}`, 'info')
  }

  if (history.length === 0) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: '64px 0', gap: 12,
      }}>
        <div style={{ fontSize: 40, opacity: 0.15 }}>📭</div>
        <div style={{ fontSize: 13, color: 'var(--text2)' }}>No activities sent yet</div>
        <div style={{ fontSize: 11, color: 'var(--text3)' }}>Your sent pushes will appear here</div>
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div className="section-label" style={{ margin: 0 }}>
          Sent Activities
          <span style={{ marginLeft: 8, color: 'var(--text3)', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>
            ({history.length})
          </span>
        </div>
        <button
          onClick={clear}
          style={{
            border: 'none', background: 'none', fontFamily: 'inherit',
            fontSize: 11, color: 'var(--text2)', cursor: 'pointer',
            transition: 'color 0.15s', padding: '4px 8px', borderRadius: 6,
          }}
          onMouseEnter={e => e.target.style.color = 'var(--red)'}
          onMouseLeave={e => e.target.style.color = 'var(--text2)'}
        >
          Clear all
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {history.map((h, i) => {
          const meta = EVENT_META[h.lastEvent] || EVENT_META.start
          return (
            <div key={h.key + h.time} className="hist-item fade-in">
              {/* Top row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                {/* Event badge */}
                <div style={{
                  width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                  background: meta.bg,
                  border: `1px solid ${meta.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, color: meta.color,
                }}>
                  {meta.icon}
                </div>

                {/* Title */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{
                      fontSize: 13, fontWeight: 600,
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {h.title}
                    </span>
                    {!h.success && (
                      <span style={{
                        fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 6,
                        color: 'var(--red)', background: 'var(--red-bg)', flexShrink: 0,
                      }}>
                        FAILED
                      </span>
                    )}
                  </div>
                  <div className="mono" style={{
                    fontSize: 10, color: 'var(--text3)', marginTop: 2,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {h.key} · {ago(h.time)}
                    {h.env && (
                      <span style={{ marginLeft: 6, color: h.env === 'production' ? 'var(--amber)' : 'var(--green)', opacity: 0.7 }}>
                        · {h.env === 'development' ? 'dev' : 'prod'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Remove */}
                <button
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 12, flexShrink: 0, color: 'var(--text3)' }}
                  onClick={() => remove(i)}
                  title="Remove"
                >
                  ✕
                </button>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 6, paddingLeft: 38 }}>
                <button
                  className="btn"
                  style={{ flex: 1, padding: '7px 0', fontSize: 11, fontWeight: 600, color: 'var(--amber)' }}
                  onClick={() => load(i, 'update')}
                >
                  ↻ Update
                </button>
                <button
                  className="btn"
                  style={{ flex: 1, padding: '7px 0', fontSize: 11, fontWeight: 600, color: 'var(--red)' }}
                  onClick={() => load(i, 'end')}
                >
                  ■ End
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
