import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { XIcon } from './icons'

export default function Modal({ title, onClose, children, maxWidth = 480 }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return createPortal(
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99998,
        background: 'rgba(13,27,42,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        animation: 'modalIn 0.2s ease both',
      }}
    >
      <style>{`@keyframes modalIn { from { opacity:0; } to { opacity:1; } } @keyframes modalBoxIn { from { opacity:0; transform:translateY(12px) scale(0.98); } to { opacity:1; transform:translateY(0) scale(1); } }`}</style>
      <div
        style={{
          width: '100%',
          maxWidth,
          borderRadius: 20,
          padding: 28,
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
          animation: 'modalBoxIn 0.2s cubic-bezier(0.4,0,0.2,1) both',
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 600, color: '#0d1b2a', letterSpacing: '-0.01em' }}>
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748b' }}
          >
            <XIcon size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}