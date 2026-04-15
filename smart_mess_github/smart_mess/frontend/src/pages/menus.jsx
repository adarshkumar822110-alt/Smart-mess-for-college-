import { useState } from 'react'
import { useAuth } from '../context/auth'
import { useApi } from '../hooks/api'
import { api } from '../api/client'
import { useToast } from '../context/toast'
import PageHeader from '../components/header'
import TableCard from '../components/table'
import Modal from '../components/modal'
import CustomSelect from '../components/select'
import DatePicker from '../components/datepicker'
import { PlusIcon, EditIcon, TrashIcon, CheckIcon, CalendarIcon, XIcon } from '../components/icons'

// IST-safe date helpers — avoids UTC midnight shift on Vercel (UTC server/browser)
const IST = 'Asia/Kolkata'
const istToday   = ()       => new Date().toLocaleDateString('en-CA', { timeZone: IST })
const istDateStr = (date)   => date.toLocaleDateString('en-CA', { timeZone: IST })
const istAddDays = (str, n) => {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d + n, 12, 0, 0).toLocaleDateString('en-CA', { timeZone: IST })
}

const MEAL_TYPES  = ['breakfast','lunch','snacks','dinner']
const MEAL_COLORS = { breakfast: 'amber', lunch: 'blue', snacks: 'green', dinner: 'purple' }
const MEAL_ACCENTS = { breakfast: '#d97706', lunch: '#1d6fce', snacks: '#059669', dinner: '#7c3aed' }

const labelStyle = {
  fontSize: 10.5, fontWeight: 700, color: '#7a96aa',
  fontFamily: 'var(--font-display)', letterSpacing: '0.07em',
  textTransform: 'uppercase', minWidth: 52, flexShrink: 0,
}

function FilterPill({ label, active, onClick, accent }) {
  return (
    <button type="button" onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '5px 13px', borderRadius: 9999, fontSize: 12.5,
      fontFamily: 'var(--font-display)', fontWeight: active ? 700 : 500,
      cursor: 'pointer', transition: 'all 0.18s cubic-bezier(0.4,0,0.2,1)',
      border: active ? `1.5px solid ${accent}` : '1.5px solid rgba(0,0,0,0.1)',
      background: active ? `${accent}18` : 'rgba(255,255,255,0.55)',
      color: active ? accent : '#4a6075',
      backdropFilter: 'blur(8px)',
      boxShadow: active ? `0 2px 8px ${accent}25` : 'none',
      whiteSpace: 'nowrap',
    }}>{label}</button>
  )
}

function ActiveTag({ label, color, onRemove }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5,
      fontWeight: 600, color, background: `${color}12`,
      border: `1px solid ${color}30`, borderRadius: 9999, padding: '2px 8px',
    }}>
      {label}
      <button type="button" onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0 }}>
        <XIcon size={10} />
      </button>
    </span>
  )
}

const L = { display: 'block', fontSize: 11, fontWeight: 600, color: '#4a6075', fontFamily: 'var(--font-display)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 5 }

function DishSelector({ selected, onChange }) {
  const { data } = useApi('/dishes', { limit: 100 })
  const dishes = data?.data || []
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])

  return (
    <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, borderRadius: 10, border: '1px solid #e2e8f0', padding: 6, background: '#fff' }}>
      {dishes.map(d => {
        const sel = selected.includes(d.id)
        return (
          <div
            key={d.id}
            onClick={() => toggle(d.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
              borderRadius: 8, cursor: 'pointer',
              background: sel ? '#eff6ff' : '#ffffff',
              border: `1px solid ${sel ? 'rgba(29,111,206,0.4)' : '#f1f5f9'}`,
              transition: 'all 0.15s',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: d.isVeg ? '#10b981' : '#f87171', flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 13, color: sel ? '#1d6fce' : '#1e293b', fontWeight: sel ? 600 : 400 }}>{d.name}</span>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>{d.category}</span>
            {sel && <CheckIcon size={13} style={{ color: '#1d6fce', flexShrink: 0 }} />}
          </div>
        )
      })}
    </div>
  )
}

function MenuForm({ initial, onSave, onClose, saving }) {
  const today = istToday()
  const [form, setForm] = useState({
    date: today, mealType: 'lunch', finalized: false, notes: '', dishes: [], ...initial
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form) }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={L}>Date *</label>
          <DatePicker
            value={form.date || ''}
            onChange={v => set('date', v)}
            placeholder="Pick a date"
          />
        </div>
        <div>
          <label style={L}>Meal type *</label>
          <CustomSelect
            value={form.mealType}
            onChange={v => set('mealType', v)}
            options={MEAL_TYPES.map(m => ({ value: m, label: m.charAt(0).toUpperCase() + m.slice(1) }))}
          />
        </div>
        <div style={{ gridColumn: '1/-1' }}>
          <label style={L}>Notes</label>
          <input className="input-glass" value={form.notes || ''} onChange={e => set('notes', e.target.value)} placeholder="Optional notes…" />
        </div>
      </div>

      <div>
        <label style={{ ...L, marginBottom: 8 }}>Select dishes ({form.dishes.length} selected)</label>
        <DishSelector
          selected={form.dishes}
          onChange={v => set('dishes', v)}
        />
      </div>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: '#2a3f55', userSelect: 'none' }}>
        <input type="checkbox" checked={form.finalized} onChange={e => set('finalized', e.target.checked)} style={{ accentColor: '#4facfe' }} />
        Publish (finalize) this menu
      </label>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : (initial?.id ? 'Update' : 'Create')}</button>
      </div>
    </form>
  )
}

/* ─── Student Week Menu View ─────────────────────────────────────────────── */

const MEAL_META_STUDENT = {
  breakfast: { label: 'Breakfast', gradient: 'linear-gradient(135deg,#f59e0b,#d97706)', glow: 'rgba(217,119,6,0.18)', accent: '#d97706', lightBg: 'rgba(251,191,36,0.08)' },
  lunch:     { label: 'Lunch',     gradient: 'linear-gradient(135deg,#3b82f6,#1d6fce)', glow: 'rgba(29,111,206,0.18)',  accent: '#1d6fce', lightBg: 'rgba(59,130,246,0.08)'  },
  snacks:    { label: 'Snacks',    gradient: 'linear-gradient(135deg,#10b981,#059669)', glow: 'rgba(5,150,105,0.18)',   accent: '#059669', lightBg: 'rgba(16,185,129,0.08)' },
  dinner:    { label: 'Dinner',    gradient: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', glow: 'rgba(124,58,237,0.18)', accent: '#7c3aed', lightBg: 'rgba(139,92,246,0.08)'  },
}

function StudentMealCard({ menu }) {
  const meta   = MEAL_META_STUDENT[menu.mealType] || MEAL_META_STUDENT.lunch
  const dishes = menu.dishes || []
  const veg    = dishes.filter(d => d.isVeg).length
  const nonVeg = dishes.length - veg
  return (
    <div style={{
      borderRadius: 'var(--radius-md)', overflow: 'hidden',
      background: 'rgba(255,255,255,0.62)',
      backdropFilter: 'blur(20px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.75)',
      boxShadow: `0 4px 20px ${meta.glow}`,
      transition: 'transform 0.22s, box-shadow 0.22s',
    }}
    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 12px 32px ${meta.glow}` }}
    onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = `0 4px 20px ${meta.glow}` }}
    >
      <div style={{ background: meta.gradient, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.15)' }}>{meta.label}</span>
        <div style={{ display: 'flex', gap: 5 }}>
          {veg    > 0 && <span style={{ background: 'rgba(255,255,255,0.22)', border: '1px solid rgba(255,255,255,0.38)', borderRadius: 9999, padding: '2px 8px', fontSize: 10.5, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 3 }}><span style={{ width: 5, height: 5, borderRadius: 1, background: '#4ade80' }} />{veg}V</span>}
          {nonVeg > 0 && <span style={{ background: 'rgba(255,255,255,0.22)', border: '1px solid rgba(255,255,255,0.38)', borderRadius: 9999, padding: '2px 8px', fontSize: 10.5, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 3 }}><span style={{ width: 5, height: 5, borderRadius: 1, background: '#f87171' }} />{nonVeg}N</span>}
        </div>
      </div>
      <div style={{ padding: '10px 14px 12px', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {dishes.length === 0 ? (
          <span style={{ fontSize: 12, color: '#9ab6ca', textAlign: 'center', padding: '8px 0' }}>No dishes added yet</span>
        ) : dishes.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#1a3347', padding: '5px 8px', borderRadius: 7, background: meta.lightBg, border: `1px solid ${meta.accent}15` }}>
            <span style={{ width: 6, height: 6, borderRadius: 1, flexShrink: 0, background: d.isVeg ? '#10b981' : '#ef4444' }} />
            <span style={{ flex: 1, fontWeight: 500 }}>{d.name || 'Unknown dish'}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function StudentMenusView() {
  const mealOrder = ['breakfast', 'lunch', 'snacks', 'dinner']
  const DAY_NAMES   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  // All week arithmetic anchored to IST — never use new Date() arithmetic + toISOString()
  const todayKey  = istToday()
  // Day of week: parse the IST date string to get a reliable local Date at noon IST
  const todayDate = new Date(todayKey + 'T12:00:00+05:30')
  const dayOfWeek = todayDate.getDay()                         // 0=Sun … 6=Sat
  const sundayKey = istAddDays(todayKey, -dayOfWeek)
  const saturdayKey = istAddDays(todayKey, 6 - dayOfWeek)

  // Build 7 YYYY-MM-DD keys for the week
  const weekKeys = Array.from({ length: 7 }, (_, i) => istAddDays(sundayKey, i))
  // Build Date objects at noon IST (safe for getDate / month display)
  const weekDays = weekKeys.map(k => new Date(k + 'T12:00:00+05:30'))

  const [selectedIdx, setSelectedIdx] = useState(dayOfWeek)
  const { data, loading } = useApi('/menus', { startDate: sundayKey, endDate: saturdayKey, limit: 56 })

  const byDay = {}
  ;(data?.data || []).forEach(m => {
    const key = istDateStr(new Date(m.date))
    if (!byDay[key]) byDay[key] = []
    byDay[key].push(m)
  })

  const selectedKey   = weekKeys[selectedIdx]
  const selectedMenus = (byDay[selectedKey] || []).slice().sort(
    (a, b) => mealOrder.indexOf(a.mealType) - mealOrder.indexOf(b.mealType)
  )

  return (
    <div className="page-enter">
      <PageHeader
        title="This week's menu"
        subtitle={`${sundayKey} – ${saturdayKey}`}
      />

      {/* Day tabs */}
      <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '14px 16px', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4, paddingTop: 14, scrollbarWidth: 'none' }}>
          {weekDays.map((d, i) => {
            const key     = weekKeys[i]
            const isToday = key === todayKey
            const isSel   = i === selectedIdx
            const hasMenu = Boolean(byDay[key]?.length)
            return (
              <button key={i} type="button" onClick={() => setSelectedIdx(i)} style={{
                flex: 1, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center',
                padding: '9px 8px', borderRadius: 12, cursor: 'pointer', position: 'relative',
                border:     isSel ? '2px solid #1d6fce' : isToday ? '2px solid rgba(29,111,206,0.3)' : '1.5px solid rgba(0,0,0,0.08)',
                background: isSel ? 'rgba(29,111,206,0.12)' : isToday ? 'rgba(29,111,206,0.05)' : 'rgba(255,255,255,0.55)',
                transition: 'all 0.18s',
              }}>
                {isToday && (
                  <span style={{ position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)', background: '#1d6fce', color: '#fff', fontSize: 9, fontWeight: 700, borderRadius: 9999, padding: '1px 7px', letterSpacing: '0.05em', fontFamily: 'var(--font-display)', whiteSpace: 'nowrap' }}>TODAY</span>
                )}
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: isSel ? 700 : 500, fontSize: 11, color: isSel ? '#1d6fce' : '#6a8090', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{DAY_NAMES[i]}</span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, color: isSel ? '#1d6fce' : '#0d1b2a', lineHeight: 1.2, marginTop: 2 }}>{d.getDate()}</span>
                <span style={{ fontSize: 10, color: '#9ab6ca', marginTop: 1 }}>{MONTH_SHORT[d.getMonth()]}</span>
                {hasMenu && <span style={{ width: 5, height: 5, borderRadius: '50%', marginTop: 4, background: isSel ? '#1d6fce' : '#10b981' }} />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Meal cards */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px,1fr))', gap: 14 }}>
          {[1,2,3,4].map(i => (
            <div key={i} style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', background: 'rgba(255,255,255,0.3)', animation: 'pulse 1.6s ease-in-out infinite' }}>
              <div style={{ height: 48, background: 'rgba(0,0,0,0.08)' }} />
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 7 }}>
                {[80,65,75].map(w => <div key={w} style={{ height: 30, borderRadius: 7, background: 'rgba(0,0,0,0.06)', width: `${w}%` }} />)}
              </div>
            </div>
          ))}
        </div>
      ) : selectedMenus.length === 0 ? (
        <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '52px 24px', textAlign: 'center' }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(0,0,0,0.15)', margin: '0 auto 14px' }}>
            <CalendarIcon size={26} />
          </div>
          <p style={{ color: '#7a96aa', fontSize: 14, fontWeight: 500 }}>No menu published for this day.</p>
          <p style={{ color: '#a0b8c8', fontSize: 12, marginTop: 4 }}>Check back later or contact your mess manager.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px,1fr))', gap: 14 }}>
          {selectedMenus.map(menu => <StudentMealCard key={menu.id} menu={menu} />)}
        </div>
      )}
    </div>
  )
}

export default function MenusPage() {
  const { user } = useAuth()
  const { success, error: err } = useToast()
  const canEdit = user?.role === 'admin' || user?.role === 'staff'

  // All hooks must be declared before any conditional return (Rules of Hooks)
  const [page, setPage]             = useState(1)
  const [dateFilter, setDateFilter] = useState('')
  const [mealFilter, setMealFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal]           = useState(null)
  const [saving, setSaving]         = useState(false)

  const { data, loading, reload } = useApi(canEdit ? '/menus' : null, {
    page, limit: 15,
    ...(dateFilter ? { date: dateFilter } : {}),
    ...(mealFilter ? { mealType: mealFilter } : {}),
    ...(statusFilter !== '' ? { finalized: statusFilter } : {}),
  })

  if (!canEdit) return <StudentMenusView />

  const menus = data?.data || []
  const meta  = data?.meta

  const handleSave = async (form) => {
    setSaving(true)
    try {
      const payload = {
        ...form,
        dishes: (form.dishes || []).map(dishId => ({ dishId })),
      }
      if (form.id) {
        await api(`/menus/${form.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        success('Menu updated')
      } else {
        await api('/menus', { method: 'POST', body: JSON.stringify(payload) })
        success('Menu created')
      }
      setModal(null); reload()
    } catch (e) { err(e.message) }
    finally { setSaving(false) }
  }

  const handleFinalize = async (menu) => {
    try {
      await api(`/menus/${menu.id}/finalized`, { method: 'PATCH', body: JSON.stringify({ finalized: !menu.finalized }) })
      success(menu.finalized ? 'Menu unpublished' : 'Menu published!')
      reload()
    } catch (e) { err(e.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this menu?')) return
    try {
      await api(`/menus/${id}`, { method: 'DELETE' })
      success('Menu deleted'); reload()
    } catch (e) { err(e.message) }
  }

  const editInitial = (menu) => ({
    ...menu,
    date: istDateStr(new Date(menu.date)),
    dishes: (menu.dishes || []).map(d => d.dishId?.toString?.() || d.dishId),
  })

  const cols = [
    { key: 'date',     label: 'Date',      render: v => new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) },
    { key: 'mealType', label: 'Meal',      render: v => <span className={`badge badge-${MEAL_COLORS[v] || 'blue'}`}>{v}</span> },
    { key: 'dishes',   label: 'Dishes',    render: v => (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {(v || []).slice(0, 3).map((d, i) => (
          <span key={i} style={{ fontSize: 11, color: '#3a5268', background: 'rgba(255,255,255,0.08)', padding: '2px 7px', borderRadius: 5 }}>
            {d.name || '—'}
          </span>
        ))}
        {(v || []).length > 3 && <span style={{ fontSize: 11, color: '#7a96aa' }}>+{v.length - 3}</span>}
      </div>
    )},
    { key: 'finalized', label: 'Status', render: v => <span className={`badge badge-${v ? 'green' : 'amber'}`}>{v ? 'Published' : 'Draft'}</span> },
    ...(canEdit ? [{
      key: 'id', label: 'Actions', render: (id, row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className={`btn btn-sm btn-icon ${row.finalized ? 'btn-glass' : 'btn-success'}`} onClick={() => handleFinalize(row)} title={row.finalized ? 'Unpublish' : 'Publish'}>
            <CheckIcon size={13} />
          </button>
          <button className="btn btn-glass btn-sm btn-icon" onClick={() => setModal(editInitial(row))} title="Edit">
            <EditIcon size={13} />
          </button>
          {user?.role === 'admin' && (
            <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(id)} title="Delete">
              <TrashIcon size={13} />
            </button>
          )}
        </div>
      )
    }] : []),
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Menus"
        subtitle="Manage daily meal menus"
        action={canEdit && (
          <button className="btn btn-primary" onClick={() => setModal({})}>
            <PlusIcon size={15} /> New menu
          </button>
        )}
      />

      {/* Filter bar */}
      <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '14px 16px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 0 }}>

        {/* Meal row + Date pinned right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '7px 0' }}>
          <span style={labelStyle}>Meal</span>
          <FilterPill label="All" active={!mealFilter} onClick={() => { setMealFilter(''); setPage(1) }} accent="#1d6fce" />
          {MEAL_TYPES.map(m => (
            <FilterPill key={m} label={m.charAt(0).toUpperCase() + m.slice(1)}
              active={mealFilter === m} onClick={() => { setMealFilter(mealFilter === m ? '' : m); setPage(1) }}
              accent={MEAL_ACCENTS[m]} />
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 12, borderLeft: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
            <span style={{ ...labelStyle, minWidth: 'unset' }}>Date</span>
            <div style={{ width: 170 }}>
              <DatePicker value={dateFilter} onChange={v => { setDateFilter(v); setPage(1) }} placeholder="Pick a date" />
            </div>
            {dateFilter && (
              <button type="button" onClick={() => { setDateFilter(''); setPage(1) }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ab6ca', display: 'flex', padding: 2, flexShrink: 0 }}>
                <XIcon size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Status row — admin/staff only */}
        {canEdit && (
          <>
            <div style={{ height: 1, background: 'rgba(0,0,0,0.055)', margin: '2px 0' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '7px 0' }}>
              <span style={labelStyle}>Status</span>
              <FilterPill label="All"       active={statusFilter === ''}      onClick={() => { setStatusFilter(''); setPage(1) }}                                                   accent="#1d6fce" />
              <FilterPill label="Published" active={statusFilter === 'true'}  onClick={() => { setStatusFilter(statusFilter === 'true'  ? '' : 'true');  setPage(1) }} accent="#059669" />
              <FilterPill label="Draft"     active={statusFilter === 'false'} onClick={() => { setStatusFilter(statusFilter === 'false' ? '' : 'false'); setPage(1) }} accent="#d97706" />
            </div>
          </>
        )}

        {/* Active filter summary */}
        {(dateFilter || mealFilter || statusFilter !== '') && (
          <>
            <div style={{ height: 1, background: 'rgba(0,0,0,0.055)', margin: '4px 0' }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11.5, color: '#4a6075' }}>Active filters:</span>
                {mealFilter      && <ActiveTag label={mealFilter} color={MEAL_ACCENTS[mealFilter]} onRemove={() => { setMealFilter(''); setPage(1) }} />}
                {statusFilter !== '' && <ActiveTag label={statusFilter === 'true' ? 'Published' : 'Draft'} color={statusFilter === 'true' ? '#059669' : '#d97706'} onRemove={() => { setStatusFilter(''); setPage(1) }} />}
                {dateFilter      && <ActiveTag label={dateFilter} color="#1d6fce" onRemove={() => { setDateFilter(''); setPage(1) }} />}
              </div>
              <button type="button" onClick={() => { setDateFilter(''); setMealFilter(''); setStatusFilter(''); setPage(1) }} style={{ fontSize: 12, fontWeight: 600, color: '#4a6075', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-display)', textDecoration: 'underline', textUnderlineOffset: 3 }}>Clear all</button>
            </div>
          </>
        )}
      </div>

      <TableCard columns={cols} data={menus} loading={loading} meta={meta} onPageChange={setPage} emptyMsg="No menus found" />

      {modal !== null && (
        <Modal title={modal?.id ? 'Edit menu' : 'New menu'} onClose={() => setModal(null)} maxWidth={560}>
          <MenuForm initial={modal?.id ? modal : undefined} onSave={handleSave} onClose={() => setModal(null)} saving={saving} />
        </Modal>
      )}
    </div>
  )
}