import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { CalendarIcon, ChevronIcon } from './icons'

// YYYY-MM-DD of today in IST — used for "TODAY" highlight
const istTodayStr = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

export default function DatePicker({
  value = '',
  onChange,
  placeholder = 'Select date',
  style,
  className = '',
  disabled = false,
  minDate,
  maxDate,
}) {
  // ─── Helpers defined FIRST so they are available to all code below ──────────
  const parseDate = (str) => {
    if (!str) return null
    const [y, m, d] = str.split('-').map(Number)
    return new Date(y, m - 1, d)
  }

  const formatDisplay = (str) => {
    if (!str) return ''
    const d = parseDate(str)
    if (!d) return ''
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
  }

  const toYMD = (date) => {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  // ─── Now safe to call parseDate ─────────────────────────────────────────────
  const todayStr = istTodayStr()        // YYYY-MM-DD in IST
  const today    = parseDate(todayStr)  // local Date at y/m/d — safe for calendar grid

  const selected  = parseDate(value)
  const initView  = selected || today
  const [viewYear,  setViewYear]  = useState(initView.getFullYear())
  const [viewMonth, setViewMonth] = useState(initView.getMonth())
  const [open,      setOpen]      = useState(false)
  const [pos,       setPos]       = useState({ top: 0, left: null, right: null, width: 0 })
  const triggerRef = useRef(null)

  useEffect(() => {
    if (selected) { setViewYear(selected.getFullYear()); setViewMonth(selected.getMonth()) }
  }, [value]) // eslint-disable-line

  const openPopup = () => {
    if (disabled) return
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect()
      const calendarWidth = 280
      const spaceOnRight = window.innerWidth - r.left
      if (spaceOnRight < calendarWidth + 16) {
        setPos({ top: r.bottom + 8, left: null, right: window.innerWidth - r.right, width: r.width })
      } else {
        setPos({ top: r.bottom + 8, left: r.left, right: null, width: r.width })
      }
    }
    setOpen(v => !v)
  }

  useEffect(() => {
    if (!open) return
    const onKey   = (e) => { if (e.key === 'Escape') setOpen(false) }
    const onClick = (e) => {
      const portal = document.getElementById('dp-portal')
      if (triggerRef.current?.contains(e.target)) return
      if (portal?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick) }
  }, [open])

  const getDays = () => {
    const first = new Date(viewYear, viewMonth, 1)
    const days  = []
    for (let i = 0; i < first.getDay(); i++) days.push(null)
    for (let d = 1; d <= new Date(viewYear, viewMonth + 1, 0).getDate(); d++) days.push(new Date(viewYear, viewMonth, d))
    return days
  }

  const prevMonth = () => viewMonth === 0 ? (setViewMonth(11), setViewYear(y => y-1)) : setViewMonth(m => m-1)
  const nextMonth = () => viewMonth === 11 ? (setViewMonth(0),  setViewYear(y => y+1)) : setViewMonth(m => m+1)

  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
  const DAYS   = ['Su','Mo','Tu','We','Th','Fr','Sa']

  const isDisabled = (d) => (minDate && d < parseDate(minDate)) || (maxDate && d > parseDate(maxDate))
  const isToday    = (d) => d && toYMD(d) === todayStr
  const isSelected = (d) => d && value && toYMD(d) === value

  const handleSelect = (date) => { if (!isDisabled(date)) { onChange(toYMD(date)); setOpen(false) } }

  return (
    <div ref={triggerRef} style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
      <button
        type="button"
        disabled={disabled}
        onClick={openPopup}
        className={`input-glass ${className}`}
        style={{ display:'flex', alignItems:'center', gap:8, cursor: disabled?'not-allowed':'pointer', textAlign:'left', ...style }}
      >
        <CalendarIcon size={15} style={{ flexShrink:0, color: open?'#1d6fce':'#7a96aa' }} />
        <span style={{ flex:1, fontSize:14, color: value?'var(--text-primary)':'rgba(0,0,0,0.3)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        {value && (
          <button type="button" onClick={e => { e.stopPropagation(); onChange('') }}
            style={{ flexShrink:0, background:'none', border:'none', cursor:'pointer', color:'#9ab6ca', padding:'0 2px', fontSize:14, lineHeight:1, display:'flex', alignItems:'center' }}>×</button>
        )}
      </button>

      {open && createPortal(
        <div id="dp-portal" style={{
          position: 'fixed',
          top:   pos.top,
          ...(pos.left !== null ? { left: pos.left } : { right: pos.right }),
          zIndex: 99999,
          width: 280,
          borderRadius: 16,
          padding: '16px',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 40px rgba(0,0,0,0.22)',
          userSelect: 'none',
        }}>
          {/* Nav */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
            <button type="button" onClick={prevMonth} style={navBtn}><ChevronIcon size={14} style={{ transform:'rotate(90deg)' }} /></button>
            <span style={{ fontFamily:'var(--font-display)', fontSize:15, fontWeight:700, color:'#0d1b2a' }}>{MONTHS[viewMonth]}, {viewYear}</span>
            <button type="button" onClick={nextMonth} style={navBtn}><ChevronIcon size={14} style={{ transform:'rotate(-90deg)' }} /></button>
          </div>

          {/* Day headers */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', marginBottom:4 }}>
            {DAYS.map(d => <div key={d} style={{ textAlign:'center', fontSize:11, fontWeight:600, color:'#94a3b8', padding:'3px 0', fontFamily:'var(--font-display)' }}>{d}</div>)}
          </div>

          {/* Day grid */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gridAutoRows:'34px', gap:2 }}>
            {getDays().map((date, i) => {
              if (!date) return <div key={`b${i}`} />
              const sel = isSelected(date), tod = isToday(date), dis = isDisabled(date)
              return (
                <button key={i} type="button" disabled={dis} onClick={() => handleSelect(date)}
                  style={{
                    width:'100%', height:'100%',
                    border: tod&&!sel ? '1.5px solid #1d6fce' : '1.5px solid transparent',
                    borderRadius:9,
                    background: sel ? 'linear-gradient(135deg,#1d6fce,#0891b2)' : '#ffffff',
                    color: sel?'#fff': dis?'#cbd5e1': tod?'#1d6fce':'#1e293b',
                    fontSize:13, fontWeight: sel||tod?700:400,
                    fontFamily:'var(--font-display)',
                    cursor: dis?'not-allowed':'pointer',
                    display:'flex', alignItems:'center', justifyContent:'center',
                  }}
                  onMouseEnter={e => { if (!sel&&!dis) e.currentTarget.style.background='#eff6ff' }}
                  onMouseLeave={e => { if (!sel) e.currentTarget.style.background='#ffffff' }}
                >{date.getDate()}</button>
              )
            })}
          </div>

          {/* Footer */}
          <div style={{ display:'flex', justifyContent:'space-between', marginTop:12, paddingTop:10, borderTop:'1px solid #f1f5f9' }}>
            <button type="button" onClick={() => { onChange(''); setOpen(false) }} style={footerBtn}>Clear</button>
            <button type="button" onClick={() => handleSelect(today)} style={{ ...footerBtn, color:'#1d6fce', fontWeight:700 }}>Today</button>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}

const navBtn = { background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:9, width:30, height:30, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'#1e293b' }
const footerBtn = { background:'none', border:'none', cursor:'pointer', fontSize:12.5, fontFamily:'var(--font-display)', fontWeight:500, color:'#64748b', padding:'4px 8px', borderRadius:6 }