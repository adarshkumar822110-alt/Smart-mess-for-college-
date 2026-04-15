import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/auth'
import QRCode from 'qrcode'
import PageHeader from '../components/header'

export default function MyQRPage() {
  const { user } = useAuth()
  const canvasRef = useRef(null)
  const [dataUrl, setDataUrl] = useState('')
  const [copied, setCopied]   = useState(false)

  useEffect(() => {
    if (!user?.id) return
    QRCode.toDataURL(user.id, {
      width: 280,
      margin: 2,
      color: { dark: '#0d1b2a', light: '#ffffff' },
      errorCorrectionLevel: 'H',
    }).then(url => setDataUrl(url))
  }, [user?.id])

  const handleDownload = () => {
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `mess-qr-${user?.username || 'student'}.png`
    a.click()
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(user.id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="My QR Code"
        subtitle="Show this to staff when entering the mess"
      />

      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={{
          background: 'rgba(255,255,255,0.75)',
          backdropFilter: 'blur(24px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.85)',
          borderRadius: 24,
          boxShadow: '0 8px 40px rgba(29,111,206,0.18)',
          padding: '36px 40px',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          gap: 20, maxWidth: 380, width: '100%',
        }}>
          {/* Title */}
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 48, height: 48, borderRadius: 14, margin: '0 auto 12px',
              background: 'linear-gradient(135deg,#4facfe,#1d6fce)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(79,172,254,0.4)',
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="4" height="4"/>
                <line x1="20" y1="16" x2="20" y2="20"/><line x1="18" y1="20" x2="20" y2="20"/>
              </svg>
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: '#0d1b2a', marginBottom: 4 }}>
              {user?.name || user?.username}
            </h2>
            <span style={{
              fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em',
              color: '#1d6fce', background: 'rgba(29,111,206,0.1)', borderRadius: 9999, padding: '3px 10px',
            }}>Student</span>
          </div>

          {/* QR code */}
          <div style={{
            padding: 14, borderRadius: 16,
            background: '#fff',
            boxShadow: '0 2px 16px rgba(0,0,0,0.1)',
            border: '1px solid rgba(0,0,0,0.06)',
          }}>
            {dataUrl ? (
              <img src={dataUrl} alt="QR Code" width={220} height={220} style={{ display: 'block', borderRadius: 8 }} />
            ) : (
              <div style={{ width: 220, height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ab6ca', fontSize: 13 }}>
                Generating...
              </div>
            )}
          </div>

          {/* Info rows */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {user?.email && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#4a6075' }}>
                <span style={{ fontWeight: 600 }}>Email</span>
                <span>{user.email}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#4a6075' }}>
              <span style={{ fontWeight: 600 }}>Username</span>
              <span>{user?.username}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#7a96aa' }}>
              <span style={{ fontWeight: 600 }}>Student ID</span>
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#9ab6ca', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.id}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 10, width: '100%' }}>
            <button
              onClick={handleDownload}
              disabled={!dataUrl}
              className="btn btn-primary"
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Download
            </button>
            <button
              onClick={handleCopy}
              className="btn btn-glass"
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              {copied ? (
                <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copied!</>
              ) : (
                <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg> Copy ID</>
              )}
            </button>
          </div>

          <p style={{ fontSize: 11.5, color: '#9ab6ca', textAlign: 'center', margin: 0 }}>
            Show this QR at the mess counter. It is unique to your account.
          </p>
        </div>
      </div>
    </div>
  )
}
