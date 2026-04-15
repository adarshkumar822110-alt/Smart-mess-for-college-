import { useEffect, useRef, useState, useCallback } from 'react'
import jsQR from 'jsqr'
import { api } from '../api/client'
import PageHeader from '../components/header'
import CustomSelect from '../components/select'

// IST-safe hour
const istHour = () => parseInt(
  new Date().toLocaleString('en-CA', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }), 10
)

const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner']
const MEAL_ACCENTS = { breakfast: '#d97706', lunch: '#1d6fce', snacks: '#059669', dinner: '#7c3aed' }
const MEAL_GRADIENTS = {
  breakfast: 'linear-gradient(135deg,#f59e0b,#d97706)',
  lunch:     'linear-gradient(135deg,#3b82f6,#1d6fce)',
  snacks:    'linear-gradient(135deg,#10b981,#059669)',
  dinner:    'linear-gradient(135deg,#8b5cf6,#7c3aed)',
}

const MEAL_OPTIONS = MEALS.map(m => ({ value: m, label: m.charAt(0).toUpperCase() + m.slice(1) }))

function getCurrentMeal() {
  const h = istHour()
  if (h < 10) return 'breakfast'
  if (h < 14) return 'lunch'
  if (h < 18) return 'snacks'
  return 'dinner'
}

export default function ScannerPage() {
  const videoRef   = useRef(null)
  const canvasRef  = useRef(null)
  const rafRef     = useRef(null)
  const streamRef  = useRef(null)
  const lastQR     = useRef(null)
  const lastQRTime = useRef(0)

  const [mealType,   setMealType]   = useState(getCurrentMeal)
  const [scanning,   setScanning]   = useState(false)
  const [processing, setProcessing] = useState(false)
  const [camError,   setCamError]   = useState('')
  const [result,     setResult]     = useState(null) // { student, isDuplicate, message }
  const [history,    setHistory]    = useState([])

  // ── Camera lifecycle ─────────────────────────────────────────────────────────
  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    setScanning(false)
  }, [])

  const startCamera = useCallback(async () => {
    setCamError('')
    setResult(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
      setScanning(true)
    } catch (e) {
      setCamError(`Camera error: ${e.message}. Please allow camera access and try again.`)
    }
  }, [])

  useEffect(() => () => stopCamera(), [stopCamera])

  // ── QR frame scanning loop ───────────────────────────────────────────────────
  useEffect(() => {
    if (!scanning) return
    let active = true

    const tick = () => {
      const video  = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas || video.readyState < 2) {
        if (active) rafRef.current = requestAnimationFrame(tick)
        return
      }
      canvas.width  = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0)
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' })

      if (code?.data) {
        const now = Date.now()
        // Debounce: only process same QR once per 3s
        if (code.data !== lastQR.current || now - lastQRTime.current > 3000) {
          lastQR.current     = code.data
          lastQRTime.current = now
          handleScan(code.data)
        }
      }
      if (active) rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => { active = false; cancelAnimationFrame(rafRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning, mealType])

  // ── Process scanned QR ───────────────────────────────────────────────────────
  const handleScan = useCallback(async (studentId) => {
    if (processing) return
    setProcessing(true)
    setResult(null)
    try {
      const res = await api('/qr-scans/process', {
        method: 'POST',
        body: JSON.stringify({ studentId, mealType, scanTime: new Date().toISOString() }),
      })
      setResult(res)
      setHistory(h => [{ ...res, time: new Date() }, ...h.slice(0, 19)])
    } catch (e) {
      setResult({ error: e.message })
    } finally {
      setProcessing(false)
    }
  }, [processing, mealType])

  const handleManualId = async (e) => {
    e.preventDefault()
    const id = e.target.elements.studentId.value.trim()
    if (!id) return
    handleScan(id)
    e.target.reset()
  }

  const accent   = MEAL_ACCENTS[mealType]
  const gradient = MEAL_GRADIENTS[mealType]

  return (
    <div className="page-enter">
      <PageHeader title="QR Scanner" subtitle="Scan student QR codes to record meal attendance" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20, alignItems: 'start' }}>

        {/* ── Left: Camera + controls ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Meal selector */}
          <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.07em', textTransform: 'uppercase', flexShrink: 0 }}>Meal</span>
            <div style={{ width: 180 }}>
              <CustomSelect value={mealType} onChange={setMealType} options={MEAL_OPTIONS} />
            </div>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: accent, boxShadow: `0 0 6px ${accent}` }} />
              <span style={{ fontSize: 12, fontWeight: 600, color: accent, fontFamily: 'var(--font-display)' }}>
                {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
              </span>
            </div>
          </div>

          {/* Camera viewfinder */}
          <div style={{
            position: 'relative', borderRadius: 'var(--radius-md)', overflow: 'hidden',
            background: '#0d1b2a', aspectRatio: '4/3',
            boxShadow: `0 8px 32px ${accent}30`,
            border: `2px solid ${scanning ? accent : 'rgba(255,255,255,0.1)'}`,
            transition: 'border-color 0.3s',
          }}>
            <video
              ref={videoRef}
              muted playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: scanning ? 'block' : 'none' }}
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Overlay when not scanning */}
            {!scanning && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
                <div style={{ width: 72, height: 72, borderRadius: 20, background: 'rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.3)' }}>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                    <circle cx="12" cy="13" r="4"/>
                  </svg>
                </div>
                {camError && <p style={{ color: '#f87171', fontSize: 12.5, textAlign: 'center', padding: '0 24px', margin: 0 }}>{camError}</p>}
                <button
                  className="btn btn-primary"
                  onClick={startCamera}
                  style={{ background: gradient, border: 'none', gap: 8 }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  Start Camera
                </button>
              </div>
            )}

            {/* Scanning overlay */}
            {scanning && (
              <>
                {/* Corner guides */}
                {['top:24px;left:24px;border-top:3px solid;border-left:3px solid',
                  'top:24px;right:24px;border-top:3px solid;border-right:3px solid',
                  'bottom:24px;left:24px;border-bottom:3px solid;border-left:3px solid',
                  'bottom:24px;right:24px;border-bottom:3px solid;border-right:3px solid',
                ].map((s, i) => (
                  <div key={i} style={Object.fromEntries([
                    ...s.split(';').map(p => { const [k, v] = p.split(':'); return [k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()), v] }),
                    ['position', 'absolute'], ['width', '28px'], ['height', '28px'],
                    ['borderColor', accent], ['borderRadius', i < 2 ? '12px 0 0 0' : '0 0 12px 12px'], ['pointerEvents', 'none'],
                  ])} />
                ))}

                {/* Scan line animation */}
                <div style={{
                  position: 'absolute', left: 52, right: 52, height: 2,
                  background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
                  boxShadow: `0 0 8px ${accent}`,
                  animation: 'scanLine 2s ease-in-out infinite',
                  top: '20%',
                }} />

                {/* Processing */}
                {processing && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ color: '#fff', fontSize: 14, fontFamily: 'var(--font-display)', fontWeight: 600 }}>Processing...</div>
                  </div>
                )}

                <button
                  onClick={stopCamera}
                  style={{ position: 'absolute', top: 12, right: 12, background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', fontSize: 12, fontFamily: 'var(--font-display)', fontWeight: 600, backdropFilter: 'blur(4px)' }}
                >
                  Stop
                </button>
              </>
            )}
          </div>

          {/* Manual ID fallback */}
          <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '14px 16px' }}>
            <p style={{ fontSize: 11.5, color: '#7a96aa', marginBottom: 10, fontWeight: 600, fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Or enter Student ID manually</p>
            <form onSubmit={handleManualId} style={{ display: 'flex', gap: 10 }}>
              <input
                name="studentId"
                className="input-glass"
                placeholder="Paste student ID…"
                style={{ flex: 1, fontSize: 13, fontFamily: 'monospace' }}
              />
              <button type="submit" className="btn btn-primary" disabled={processing}>Submit</button>
            </form>
          </div>
        </div>

        {/* ── Right: Result + history ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Scan result card */}
          {result && (
            <div style={{
              borderRadius: 'var(--radius-md)', overflow: 'hidden',
              boxShadow: result.error
                ? '0 4px 20px rgba(220,38,38,0.2)'
                : result.isDuplicate
                  ? '0 4px 20px rgba(217,119,6,0.25)'
                  : '0 4px 20px rgba(5,150,105,0.25)',
              animation: 'page-enter 0.3s ease',
            }}>
              {/* Status strip */}
              <div style={{
                padding: '12px 16px',
                background: result.error
                  ? 'linear-gradient(135deg,#ef4444,#dc2626)'
                  : result.isDuplicate
                    ? 'linear-gradient(135deg,#f59e0b,#d97706)'
                    : 'linear-gradient(135deg,#10b981,#059669)',
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <div style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(255,255,255,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {result.error ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  ) : result.isDuplicate ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  )}
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, color: '#fff' }}>
                    {result.error ? 'Error' : result.isDuplicate ? 'Already Scanned' : 'Checked In'}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>{result.message || result.error}</div>
                </div>
              </div>

              {/* Student info */}
              {result.student && (
                <div style={{ padding: '16px', background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(16px)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 14, background: gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, color: '#fff', flexShrink: 0 }}>
                      {(result.student.name || result.student.username || '?')[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: '#0d1b2a' }}>
                        {result.student.name || result.student.username}
                      </div>
                      {result.student.email && (
                        <div style={{ fontSize: 12, color: '#6a8090', marginTop: 2 }}>{result.student.email}</div>
                      )}
                      <div style={{ fontSize: 11, color: '#9ab6ca', marginTop: 1, fontFamily: 'monospace' }}>
                        {String(result.student.id).slice(-8)}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12, padding: '8px 12px', borderRadius: 9, background: `${accent}10`, border: `1px solid ${accent}25`, display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: accent, fontWeight: 600 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: accent }} />
                    {mealType.charAt(0).toUpperCase() + mealType.slice(1)} · {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Scan history */}
          <div className="glass" style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, color: '#0d1b2a' }}>Recent scans</span>
              {history.length > 0 && (
                <button onClick={() => setHistory([])} style={{ fontSize: 11, color: '#9ab6ca', background: 'none', border: 'none', cursor: 'pointer' }}>Clear</button>
              )}
            </div>
            <div style={{ maxHeight: 340, overflowY: 'auto' }}>
              {history.length === 0 ? (
                <div style={{ padding: '28px 16px', textAlign: 'center', color: '#9ab6ca', fontSize: 13 }}>
                  No scans yet
                </div>
              ) : (
                history.map((h, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                      background: h.error ? '#ef4444' : h.isDuplicate ? '#f59e0b' : '#10b981',
                    }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0d1b2a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {h.student?.name || h.student?.username || 'Unknown'}
                      </div>
                      <div style={{ fontSize: 11, color: '#9ab6ca' }}>
                        {h.scan?.mealType} · {h.isDuplicate ? 'Duplicate' : 'OK'}
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#b0c4d0', flexShrink: 0 }}>
                      {h.time?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scanLine {
          0%   { top: 20%; opacity: 1; }
          50%  { top: 78%; opacity: 1; }
          100% { top: 20%; opacity: 1; }
        }
      `}</style>
    </div>
  )
}