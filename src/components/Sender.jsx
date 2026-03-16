import { useState, useEffect } from 'react'
import { useToast } from './Toast'
import TokenManager from './TokenManager'
import KeyManager from './KeyManager'
import { useLocalStorage } from '../hooks/useLocalStorage'

const MODE_META = {
  start:  { icon: '▶', label: 'Start',  color: 'var(--green)', glow: 'var(--green-glow)', border: 'var(--green-border)', bg: 'var(--green-bg)' },
  update: { icon: '↻', label: 'Update', color: 'var(--amber)', glow: 'var(--amber-glow)', border: 'var(--amber-border)', bg: 'var(--amber-bg)' },
  end:    { icon: '■', label: 'End',    color: 'var(--red)',   glow: 'var(--red-glow)',   border: 'var(--red-border)',   bg: 'var(--red-bg)'   },
}

function fmt12h(d) {
  const h = d.getHours() % 12 || 12
  return `${h}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

function buildPayload(mode, fields) {
  const ts = Math.floor(Date.now() / 1000)
  const body = fields.startTime && fields.endTime
    ? `${fields.startTime} - ${fields.endTime}`
    : fields.startTime || fields.endTime || ''
  const cs = {
    appGroupId: 'group.xyz.neosapien.neo', mode: 'calendar_event',
    activityKey: fields.activityKey, eventTitle: fields.eventTitle,
    eventDescription: fields.eventDescription, eventBody: body,
    startTime: fields.startTime, endTime: fields.endTime,
    isOngoingCall: false, isGlassmorphic: false,
  }
  if (mode === 'start') return { aps: { timestamp: ts, event: 'start', 'attributes-type': 'LiveActivitiesAppAttributes', attributes: { id: fields.activityKey }, 'content-state': cs, alert: { title: fields.eventTitle, body: body || 'Starting now' } } }
  if (mode === 'update') return { aps: { timestamp: ts, event: 'update', 'content-state': cs } }
  return { aps: { timestamp: ts, event: 'end', 'dismissal-date': ts + 5, 'content-state': { mode: 'calendar_event', eventTitle: 'Meeting Ended', eventDescription: null, eventBody: null, startTime: '', endTime: '', isOngoingCall: false, isGlassmorphic: false } } }
}

function LiveActivityPreview({ mode, fields }) {
  const m = MODE_META[mode]
  const isEnding = mode === 'end'

  return (
    <div style={{ marginBottom: 12 }}>
      <div className="section-label">Live Activity Preview</div>
      <div
        className="preview-card"
        style={{
          background: `rgba(0,0,0,0.45)`,
          border: `1px solid ${m.border}`,
          boxShadow: `0 0 40px ${m.glow}, inset 0 1px 0 rgba(255,255,255,0.06)`,
        }}
      >
        {/* App icon */}
        <div className="preview-icon" style={{
          opacity: isEnding ? 0.4 : 1,
          filter: isEnding ? 'grayscale(0.6)' : 'none',
          transition: 'all 0.4s',
        }}>
          📅
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0, transition: 'opacity 0.3s', opacity: isEnding ? 0.5 : 1 }}>
          <div className="preview-title">
            {isEnding ? 'Meeting Ended' : (fields.eventTitle || 'Event Title')}
          </div>
          {!isEnding && (
            <div className="preview-time">
              {fields.startTime || '—'} → {fields.endTime || '—'}
            </div>
          )}
          {!isEnding && fields.eventDescription && (
            <div className="preview-desc">{fields.eventDescription}</div>
          )}
        </div>

        {/* Live indicator */}
        <div className="live-indicator">
          <div
            className={isEnding ? '' : 'pulse'}
            style={{
              width: 7, height: 7, borderRadius: '50%',
              background: m.color,
              boxShadow: `0 0 8px ${m.color}`,
            }}
          />
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: 0.6,
            color: m.color, textTransform: 'uppercase',
          }}>
            {isEnding ? 'ended' : 'live'}
          </span>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
    </div>
  )
}

function Row({ children, gap = 10 }) {
  return <div style={{ display: 'flex', gap, alignItems: 'flex-start' }}>{children}</div>
}

export default function Sender({ tokens, setTokens, onSent, loadRef, clearLoadRef }) {
  const toast = useToast()
  const [mode, setMode] = useState('start')
  const [env, setEnv] = useState('development')
  const [sending, setSending] = useState(false)
  const [response, setResponse] = useState(null)
  const [fetchingToken, setFetchingToken] = useState(false)

  const [token, setToken] = useState('')
  const [teamId, setTeamId] = useLocalStorage('la_team_id', 'ZS33M46WCV')
  const [keys, setKeys] = useLocalStorage('la_keys', [])
  const [activeKeyId, setActiveKeyId] = useLocalStorage('la_active_key_id', null)
  const activeKey = keys.find(k => k.id === activeKeyId) ?? null

  const [fields, setFields] = useState({
    activityKey: crypto.randomUUID(),
    eventTitle: 'Design Review',
    eventDescription: 'Weekly design sync',
    startTime: fmt12h(new Date()),
    endTime: fmt12h(new Date(Date.now() + 3600000)),
  })

  function updateField(key, val) {
    setFields(prev => ({ ...prev, [key]: val }))
  }

  async function fetchActivityToken(activityKey) {
    if (!activityKey) return
    setFetchingToken(true)
    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:8899'
    try {
      const r = await fetch(`${apiBase}/api/live-activity-token/${encodeURIComponent(activityKey)}`)
      const d = await r.json()
      if (d.found && d.push_token) {
        setToken(d.push_token)
        toast('Activity token loaded from DB', 'ok')
      } else {
        toast('No token found in DB for this activity key', 'err')
      }
    } catch (e) {
      toast(`DB fetch failed: ${e.message}`, 'err')
    }
    setFetchingToken(false)
  }

  // Auto-fetch token from DB when switching to update/end mode
  useEffect(() => {
    if (mode !== 'start' && fields.activityKey) {
      setToken('')
      fetchActivityToken(fields.activityKey)
    }
  }, [mode])

  async function send() {
    if (sending) return
    if (!token.trim()) { toast('Select or paste a token first', 'err'); return }
    setSending(true)
    const payload = buildPayload(mode, fields)
    const body = { environment: env, token: token.trim(), payload, team_id: teamId }
    if (activeKey) { body.key_id = activeKey.keyId; body.auth_key = activeKey.pem }

    const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:8899'
    try {
      const r = await fetch(`${apiBase}/api/send`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      const d = await r.json()
      setResponse(d)
      if (d.success) toast('Sent successfully', 'ok')
      else toast(`Failed: ${d.status}`, 'err')
      onSent({
        key: fields.activityKey, title: fields.eventTitle, token: token.trim(),
        lastEvent: mode, time: Date.now(), env, success: d.success,
        deviceToken: mode === 'start' ? token.trim() : '',
        activityToken: mode !== 'start' ? token.trim() : '',
      })
    } catch (e) {
      toast(e.message, 'err')
      onSent({
        key: fields.activityKey, title: fields.eventTitle, token: token.trim(),
        lastEvent: mode, time: Date.now(), env, success: false,
        deviceToken: mode === 'start' ? token.trim() : '',
        activityToken: mode !== 'start' ? token.trim() : '',
      })
    }
    setSending(false)
  }

  // Cmd/Ctrl+Enter to send
  useEffect(() => {
    function onKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); send() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [token, mode, env, fields, activeKey, teamId, sending])

  useEffect(() => {
    if (!loadRef) return
    const { h, mode: m } = loadRef
    setMode(m)
    setToken(h.activityToken || h.token || '')
    setFields(prev => ({ ...prev, activityKey: h.key || prev.activityKey, eventTitle: h.title || prev.eventTitle }))
    if (h.env) setEnv(h.env)
    clearLoadRef()
  }, [loadRef, clearLoadRef])

  const m = MODE_META[mode]

  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>

      {/* ── Left: Form ───────────────────────── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, minWidth: 0 }}>

        {/* ── Mode + Env ───────────────────────── */}
        <div className="card" style={{ padding: 20 }}>
          <Row gap={20}>
            <div style={{ flex: 2 }}>
              <div className="section-label">Mode</div>
              <div className="seg-wrap">
                {Object.entries(MODE_META).map(([key, meta]) => (
                  <button
                    key={key}
                    className={`seg-btn${mode === key ? ` seg-${key}` : ''}`}
                    onClick={() => { setMode(key); setResponse(null) }}
                  >
                    <span style={{ fontSize: 11 }}>{meta.icon}</span>
                    {meta.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div className="section-label">Environment</div>
              <div className="seg-wrap">
                {['development', 'production'].map(e => (
                  <button
                    key={e}
                    className={`seg-btn${env === e ? ' seg-start' : ''}`}
                    onClick={() => setEnv(e)}
                    style={env === e && e === 'production' ? { background: 'var(--amber-bg)', color: 'var(--amber)' } : {}}
                  >
                    {e === 'development' ? 'Dev' : 'Prod'}
                  </button>
                ))}
              </div>
            </div>
          </Row>
        </div>

        {/* ── Team ID ───────────────────────────── */}
        <div className="card" style={{ padding: 20 }}>
          <div className="section-label">Team</div>
          <Field label="Team ID">
            <input className="input" value={teamId} onChange={e => setTeamId(e.target.value)} placeholder="XYZ456" style={{ maxWidth: 160 }} />
          </Field>
        </div>

        {/* ── Auth Keys ─────────────────────────── */}
        <KeyManager keys={keys} setKeys={setKeys} activeKeyId={activeKeyId} onSelect={setActiveKeyId} />

        {/* ── Saved Tokens ─────────────────────── */}
        <TokenManager tokens={tokens} setTokens={setTokens} onSelect={setToken} />

        {/* ── Active Token ─────────────────────── */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div className="section-label" style={{ margin: 0 }}>
              {mode === 'start' ? 'Device Token' : 'Activity Token'}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {mode !== 'start' && (
                <button
                  className="btn"
                  style={{ padding: '4px 10px', fontSize: 10, opacity: fetchingToken ? 0.6 : 1 }}
                  disabled={fetchingToken}
                  onClick={() => fetchActivityToken(fields.activityKey)}
                >
                  {fetchingToken ? '↻' : '⟳'} Refresh
                </button>
              )}
              {token && (
                <button
                  className="btn"
                  style={{ padding: '4px 10px', fontSize: 10 }}
                  onClick={() => { navigator.clipboard.writeText(token); toast('Copied!', 'ok') }}
                >
                  Copy
                </button>
              )}
            </div>
          </div>
          <textarea
            className="input mono"
            rows={2}
            placeholder="Paste device token or select from saved..."
            value={token}
            onChange={e => setToken(e.target.value)}
            style={{ resize: 'none', fontSize: 12, lineHeight: 1.6 }}
          />
        </div>

        {/* ── Event Details ─────────────────────── */}
        {mode !== 'end' && (
          <div className="card fade-in" style={{ padding: 20 }}>
            <div className="section-label">Event Details</div>
            <Row gap={10} style={{ marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <Field label="Activity Key">
                  <input className="input mono" style={{ fontSize: 12 }} value={fields.activityKey} onChange={e => updateField('activityKey', e.target.value)} />
                </Field>
              </div>
              <div style={{ flex: 1 }}>
                <Field label="Title">
                  <input className="input" value={fields.eventTitle} onChange={e => updateField('eventTitle', e.target.value)} placeholder="Event title" />
                </Field>
              </div>
            </Row>
            <Row gap={10}>
              <div style={{ flex: 2 }}>
                <Field label="Description">
                  <input className="input" value={fields.eventDescription} onChange={e => updateField('eventDescription', e.target.value)} placeholder="Short description" />
                </Field>
              </div>
              <div style={{ flex: 1 }}>
                <Field label="Start">
                  <input className="input" value={fields.startTime} onChange={e => updateField('startTime', e.target.value)} placeholder="4:00 PM" />
                </Field>
              </div>
              <div style={{ flex: 1 }}>
                <Field label="End">
                  <input className="input" value={fields.endTime} onChange={e => updateField('endTime', e.target.value)} placeholder="5:00 PM" />
                </Field>
              </div>
            </Row>
          </div>
        )}

        {/* ── Response ─────────────────────────── */}
        {response && (
          <div className="response-box fade-in">
            {response.success ? (
              <span style={{ color: 'var(--green)' }}>✓ {response.status} — Sent{'\n'}</span>
            ) : (
              <span style={{ color: 'var(--red)' }}>✗ {response.status || 'Error'} — {response.error || 'Unknown error'}{'\n'}</span>
            )}
            {response.apns_id && <span style={{ color: 'var(--text2)' }}>apns-id: {response.apns_id}{'\n'}</span>}
            {'\n'}
            <span style={{ color: 'var(--text2)', opacity: 0.6 }}>{JSON.stringify(response.payload, null, 2)}</span>
          </div>
        )}
      </div>

      {/* ── Right: Preview + Send ─────────────── */}
      <div style={{ width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12, position: 'sticky', top: 20, alignSelf: 'flex-start' }}>
        <div className="card" style={{ padding: 20 }}>
          <LiveActivityPreview mode={mode} fields={fields} />
        </div>

        {/* ── Send Button ───────────────────────── */}
        <button
          className={`send-btn send-${mode}`}
          disabled={sending}
          onClick={send}
        >
          {sending
            ? <><span className="spin" style={{ fontSize: 16 }}>↻</span> Sending...</>
            : <>{m.icon} Send {m.label} Push <span style={{ opacity: 0.5, fontSize: 11, fontWeight: 400 }}>⌘↵</span></>
          }
        </button>
      </div>
    </div>
  )
}

export { fmt12h }
