import { useState } from 'react'
import { useAuth } from '../context/auth'
import { useApi } from '../hooks/api'
import { api } from '../api/client'
import { useToast } from '../context/toast'
import PageHeader from '../components/header'
import TableCard from '../components/table'
import Modal from '../components/modal'
import CustomSelect from '../components/select'
import { PlusIcon, EditIcon, TrashIcon, LeafIcon, SearchIcon, XIcon } from '../components/icons'

const CATS = ['breakfast','main','side','snack','dessert','drink']
const CAT_COLORS = { breakfast: 'amber', main: 'blue', side: 'teal', snack: 'green', dessert: 'purple', drink: 'blue' }
const LS = { fontSize: 10.5, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.07em', textTransform: 'uppercase', minWidth: 52, flexShrink: 0 }

const CAT_ACCENTS = { breakfast: '#d97706', main: '#1d6fce', side: '#0891b2', snack: '#059669', dessert: '#7c3aed', drink: '#0ea5e9' }

// ─── Filter pill component ────────────────────────────────────────────────────

function FilterPill({ label, active, onClick, accent, dot }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '5px 13px',
        borderRadius: 9999,
        fontSize: 12.5,
        fontFamily: 'var(--font-display)',
        fontWeight: active ? 700 : 500,
        cursor: 'pointer',
        transition: 'all 0.18s cubic-bezier(0.4,0,0.2,1)',
        border: active ? `1.5px solid ${accent}` : '1.5px solid rgba(0,0,0,0.1)',
        background: active ? `${accent}18` : 'rgba(255,255,255,0.55)',
        color: active ? accent : '#4a6075',
        backdropFilter: 'blur(8px)',
        boxShadow: active ? `0 2px 8px ${accent}25` : 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {dot && <span style={{ width: 7, height: 7, borderRadius: '50%', background: active ? accent : 'rgba(0,0,0,0.2)', flexShrink: 0 }} />}
      {label}
    </button>
  )
}

// ─── Filter bar ───────────────────────────────────────────────────────────────

function ActiveTag({ label, color, onRemove }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontSize: 11.5, fontWeight: 600, color,
      background: `${color}15`, border: `1px solid ${color}35`,
      borderRadius: 9999, padding: '3px 9px', whiteSpace: 'nowrap',
    }}>
      {label}
      <button type="button" onClick={onRemove} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0, lineHeight: 1 }}>
        <XIcon size={10} />
      </button>
    </span>
  )
}

function FilterRow({ label, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 10, fontWeight: 700, color: '#9ab6ca', fontFamily: 'var(--font-display)', letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap', width: 52, flexShrink: 0 }}>{label}</span>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>{children}</div>
    </div>
  )
}

const CAT_OPTIONS = [
  { value: '', label: 'All categories' },
  ...CATS.map(c => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) })),
]

function FilterBar({ search, onSearch, catFilter, onCat, vegFilter, onVeg, statusFilter, onStatus }) {
  const activeTags = []
  if (catFilter)         activeTags.push({ label: catFilter.charAt(0).toUpperCase() + catFilter.slice(1), color: CAT_ACCENTS[catFilter], onRemove: () => onCat('') })
  if (vegFilter !== '')  activeTags.push({ label: vegFilter === 'true' ? '🌿 Veg' : '🥩 Non-veg', color: vegFilter === 'true' ? '#059669' : '#dc2626', onRemove: () => onVeg('') })
  if (statusFilter !=='')activeTags.push({ label: statusFilter === 'true' ? 'Active' : 'Inactive', color: statusFilter === 'true' ? '#0891b2' : '#dc2626', onRemove: () => onStatus('') })

  const clearAll = () => { onCat(''); onVeg(''); onStatus('') }

  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', marginBottom: 16, overflow: 'hidden' }}>

      {/* Search + Category dropdown on one line */}
      <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(0,0,0,0.06)', display: 'flex', gap: 10, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <SearchIcon size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7a96aa', pointerEvents: 'none' }} />
          <input
            className="input-glass"
            placeholder="Search dishes by name…"
            value={search}
            onChange={e => onSearch(e.target.value)}
            style={{ paddingLeft: 36, paddingRight: search ? 36 : 14, fontSize: 13.5, background: 'rgba(255,255,255,0.5)', border: 'none', boxShadow: 'none', borderRadius: 'var(--radius-sm)' }}
          />
          {search && (
            <button type="button" onClick={() => onSearch('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ab6ca', display: 'flex', padding: 2 }}>
              <XIcon size={13} />
            </button>
          )}
        </div>
        <div style={{ width: 180, flexShrink: 0 }}>
          <CustomSelect
            value={catFilter}
            onChange={v => onCat(v)}
            options={CAT_OPTIONS}
            placeholder="All categories"
            style={{ fontSize: 13.5, background: 'rgba(255,255,255,0.5)', border: 'none', boxShadow: 'none' }}
          />
        </div>
      </div>

      {/* Filter rows */}
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* Diet + Status side by side */}
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <FilterRow label="Diet">
            <FilterPill label="All"        active={vegFilter === ''}      onClick={() => onVeg('')}                                     accent="#1d6fce" />
            <FilterPill label="🌿 Veg"     active={vegFilter === 'true'}  onClick={() => onVeg(vegFilter === 'true'  ? '' : 'true')}  accent="#059669" />
            <FilterPill label="🥩 Non-veg" active={vegFilter === 'false'} onClick={() => onVeg(vegFilter === 'false' ? '' : 'false')} accent="#dc2626" />
          </FilterRow>

          <div style={{ width: 1, alignSelf: 'stretch', background: 'rgba(0,0,0,0.07)', flexShrink: 0 }} />

          <FilterRow label="Status">
            <FilterPill label="All"      active={statusFilter === ''}      onClick={() => onStatus('')}                                           accent="#1d6fce" />
            <FilterPill label="Active"   active={statusFilter === 'true'}  onClick={() => onStatus(statusFilter === 'true'  ? '' : 'true')}  accent="#0891b2" />
            <FilterPill label="Inactive" active={statusFilter === 'false'} onClick={() => onStatus(statusFilter === 'false' ? '' : 'false')} accent="#dc2626" />
          </FilterRow>
        </div>

        {/* Active tags + clear all */}
        {activeTags.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', paddingTop: 4, borderTop: '1px solid rgba(0,0,0,0.05)' }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: '#9ab6ca', fontFamily: 'var(--font-display)', letterSpacing: '0.08em', textTransform: 'uppercase', flexShrink: 0 }}>Active</span>
            {activeTags.map((t, i) => <ActiveTag key={i} {...t} />)}
            <button type="button" onClick={clearAll} style={{ marginLeft: 4, fontSize: 11.5, fontWeight: 600, color: '#7a96aa', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-display)', padding: '2px 4px', textDecoration: 'underline', textUnderlineOffset: 3, whiteSpace: 'nowrap' }}>
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function DishForm({ initial, onSave, onClose, saving }) {
  const [form, setForm] = useState({
    name: '', category: 'main', isVeg: true,
    caloriesPerServing: '', description: '', allergens: '',
    isActive: true, ...initial
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form) }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div style={{ gridColumn: '1/-1' }}>
          <label style={labelStyle}>Dish name *</label>
          <input className="input-glass" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Paneer Butter Masala" required />
        </div>
        <div>
          <label style={labelStyle}>Category *</label>
          <CustomSelect
            value={form.category}
            onChange={v => set('category', v)}
            options={CATS.map(c => ({ value: c, label: c.charAt(0).toUpperCase() + c.slice(1) }))}
          />
        </div>
        <div>
          <label style={labelStyle}>Calories / serving *</label>
          <input className="input-glass" type="number" min="1" value={form.caloriesPerServing} onChange={e => set('caloriesPerServing', e.target.value)} placeholder="e.g. 350" required />
        </div>
        <div style={{ gridColumn: '1/-1' }}>
          <label style={labelStyle}>Description</label>
          <textarea className="input-glass" rows={2} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Short description…" style={{ resize: 'vertical' }} />
        </div>
        <div style={{ gridColumn: '1/-1' }}>
          <label style={labelStyle}>Allergens (comma-separated)</label>
          <input className="input-glass" value={form.allergens} onChange={e => set('allergens', e.target.value)} placeholder="e.g. gluten, dairy" />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 20 }}>
        <ToggleField label="Vegetarian" value={form.isVeg} onChange={v => set('isVeg', v)} accent="#10b981" />
        <ToggleField label="Active" value={form.isActive} onChange={v => set('isActive', v)} accent="#4facfe" />
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
        <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : (initial ? 'Update dish' : 'Create dish')}
        </button>
      </div>
    </form>
  )
}

function ToggleField({ label, value, onChange, accent }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: '#2a3f55', userSelect: 'none' }}>
      <div
        onClick={() => onChange(!value)}
        style={{
          width: 36, height: 20, borderRadius: 10, position: 'relative',
          background: value ? `${accent}55` : 'rgba(255,255,255,0.1)',
          border: `1px solid ${value ? accent : 'rgba(255,255,255,0.2)'}`,
          transition: 'all 0.2s', cursor: 'pointer',
        }}
      >
        <div style={{
          position: 'absolute', top: 2, left: value ? 18 : 2, width: 14, height: 14,
          borderRadius: '50%', background: value ? accent : 'rgba(255,255,255,0.4)',
          transition: 'all 0.2s',
        }} />
      </div>
      {label}
    </label>
  )
}

export default function DishesPage() {
  const { user } = useAuth()
  const { success, error: err } = useToast()
  const canEdit = user?.role === 'admin' || user?.role === 'staff'

  const [page, setPage]           = useState(1)
  const [search, setSearch]       = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [vegFilter, setVegFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [modal, setModal]         = useState(null)
  const [saving, setSaving]       = useState(false)
  const [deleting, setDeleting]   = useState(null)

  const { data, loading, reload } = useApi('/dishes', {
    page, limit: 15,
    ...(search              ? { search }                 : {}),
    ...(catFilter           ? { category: catFilter }    : {}),
    ...(vegFilter !== ''    ? { isVeg: vegFilter }       : {}),
    ...(statusFilter !== '' ? { isActive: statusFilter } : {}),
  })

  const dishes = data?.data || []
  const meta   = data?.meta

  const handleSave = async (form) => {
    setSaving(true)
    try {
      const payload = {
        ...form,
        allergens: typeof form.allergens === 'string'
          ? form.allergens.split(',').map(s => s.trim()).filter(Boolean)
          : form.allergens,
        caloriesPerServing: Number(form.caloriesPerServing),
      }
      if (modal?.id) {
        await api(`/dishes/${modal.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        success('Dish updated')
      } else {
        await api('/dishes', { method: 'POST', body: JSON.stringify(payload) })
        success('Dish created')
      }
      setModal(null); reload()
    } catch (e) { err(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this dish?')) return
    setDeleting(id)
    try {
      await api(`/dishes/${id}`, { method: 'DELETE' })
      success('Dish deleted'); reload()
    } catch (e) { err(e.message) }
    finally { setDeleting(null) }
  }

  const cols = [
    { key: 'name',    label: 'Name',     render: (v, r) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: r.isVeg ? '#10b981' : '#f87171', flexShrink: 0 }} />
        <span style={{ fontWeight: 600, color: '#0d1b2a' }}>{v}</span>
      </div>
    )},
    { key: 'category', label: 'Category', render: v => <span className={`badge badge-${CAT_COLORS[v] || 'blue'}`}>{v}</span> },
    { key: 'caloriesPerServing', label: 'Calories', render: v => `${v} kcal` },
    { key: 'isVeg',    label: 'Diet',   render: v => v
      ? <span className="badge badge-green"><LeafIcon size={10} style={{ marginRight: 3 }} />Veg</span>
      : <span className="badge badge-red">Non-veg</span>
    },
    { key: 'isActive', label: 'Status', render: v => <span className={`badge badge-${v ? 'teal' : 'red'}`}>{v ? 'Active' : 'Inactive'}</span> },
    ...(canEdit ? [{
      key: 'id', label: 'Actions', render: (id, row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-glass btn-sm btn-icon" onClick={() => setModal({ ...row, allergens: (row.allergens || []).join(', ') })} title="Edit">
            <EditIcon size={13} />
          </button>
          {user?.role === 'admin' && (
            <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(id)} disabled={deleting === id} title="Delete">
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
        title="Dishes"
        subtitle="Manage the dish catalogue"
        action={canEdit && (
          <button className="btn btn-primary" onClick={() => setModal({})}>
            <PlusIcon size={15} /> Add dish
          </button>
        )}
      />

      <FilterBar
        search={search}
        onSearch={v => { setSearch(v); setPage(1) }}
        catFilter={catFilter}
        onCat={v => { setCatFilter(v); setPage(1) }}
        vegFilter={vegFilter}
        onVeg={v => { setVegFilter(v); setPage(1) }}
        statusFilter={statusFilter}
        onStatus={v => { setStatusFilter(v); setPage(1) }}
      />

      <TableCard
        columns={cols}
        data={dishes}
        loading={loading}
        meta={meta}
        onPageChange={setPage}
        emptyMsg="No dishes found"
      />

      {modal !== null && (
        <Modal title={modal?.id ? 'Edit dish' : 'New dish'} onClose={() => setModal(null)}>
          <DishForm
            initial={modal?.id ? modal : undefined}
            onSave={handleSave}
            onClose={() => setModal(null)}
            saving={saving}
          />
        </Modal>
      )}
    </div>
  )
}

const labelStyle = { display: 'block', fontSize: 11, fontWeight: 600, color: '#4a6075', fontFamily: 'var(--font-display)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 5 }