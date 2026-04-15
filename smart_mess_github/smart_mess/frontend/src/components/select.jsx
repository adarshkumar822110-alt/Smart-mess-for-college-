import { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronIcon } from './icons'

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  style,
  className = '',
  disabled = false,
}) {
  const [open, setOpen]   = useState(false)
  const [pos,  setPos]    = useState({ top:0, left:0, width:0 })
  const triggerRef = useRef(null)

  const selected = options.find(o => String(o.value) === String(value))

  const openDropdown = () => {
    if (disabled) return
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect()
      setPos({ top: r.bottom + 6, left: r.left, width: r.width })
    }
    setOpen(v => !v)
  }

  useEffect(() => {
    if (!open) return
    const onKey   = (e) => { if (e.key === 'Escape') setOpen(false) }
    const onClick = (e) => {
      const portal = document.getElementById('select-portal')
      if (triggerRef.current?.contains(e.target)) return
      if (portal?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [open])

  const handleSelect = useCallback((val) => { onChange(val); setOpen(false) }, [onChange])

  return (
    <div ref={triggerRef} style={{ position:'relative', display:'inline-block', width:'100%' }}>
      <button
        type="button"
        disabled={disabled}
        onClick={openDropdown}
        className={`input-glass ${className}`}
        style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, cursor: disabled?'not-allowed':'pointer', textAlign:'left', ...style }}
      >
        <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color: selected?'var(--text-primary)':'rgba(0,0,0,0.3)', fontSize:14 }}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronIcon size={15} style={{ flexShrink:0, color:'#4a6075', transition:'transform 0.2s', transform: open?'rotate(180deg)':'rotate(0deg)' }} />
      </button>

      {open && createPortal(
        <div id="select-portal" style={{
          position: 'fixed',
          top:   pos.top,
          left:  pos.left,
          width: pos.width,
          zIndex: 99999,
          borderRadius: 12,
          overflow: 'hidden',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 40px rgba(0,0,0,0.22)',
        }}>
          <style>{`@keyframes selIn { from { opacity:0; transform:translateY(-6px) scale(0.98); } to { opacity:1; transform:translateY(0) scale(1); } }`}</style>
          <div style={{ maxHeight:240, overflowY:'auto', animation:'selIn 0.15s cubic-bezier(0.4,0,0.2,1) both' }}>
            {options.map(opt => {
              const isSel = String(opt.value) === String(value)
              return (
                <button key={opt.value} type="button" onClick={() => handleSelect(opt.value)}
                  style={{
                    display:'block', width:'100%', textAlign:'left',
                    padding:'10px 14px', fontSize:13.5,
                    fontFamily:'var(--font-body)',
                    fontWeight: isSel?600:400,
                    color: isSel?'#1d6fce':'#1e293b',
                    background: isSel?'#eff6ff':'#ffffff',
                    border:'none', borderBottom:'1px solid #f1f5f9',
                    cursor:'pointer',
                  }}
                  onMouseEnter={e => { if (!isSel) e.currentTarget.style.background='#f8fafc' }}
                  onMouseLeave={e => { if (!isSel) e.currentTarget.style.background='#ffffff' }}
                >{opt.label}</button>
              )
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}