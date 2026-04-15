import { useState } from 'react'
import { useAuth } from '../context/auth'
import { useApi } from '../hooks/api'
import { api } from '../api/client'
import { useToast } from '../context/toast'
import PageHeader from '../components/header'
import TableCard from '../components/table'
import Modal from '../components/modal'
import CustomSelect from '../components/select'
import { PlusIcon, EditIcon, TrashIcon, SearchIcon, XIcon } from '../components/icons'

const ROLES = ['student','staff','admin']
const ROLE_COLORS  = { student: 'blue',    staff: 'teal',   admin: 'amber' }
const LS = { fontSize: 10.5, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.07em', textTransform: 'uppercase', minWidth: 52, flexShrink: 0 }

const ROLE_ACCENTS = { student: '#1d6fce', staff: '#0891b2', admin: '#d97706' }

const L = { display: 'block', fontSize: 11, fontWeight: 600, color: '#4a6075', fontFamily: 'var(--font-display)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 5 }

function FilterPill({ label, active, onClick, accent }) {
  return (
    <button type="button" onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', padding: '5px 13px',
      borderRadius: 9999, fontSize: 12.5, fontFamily: 'var(--font-display)',
      fontWeight: active ? 700 : 500, cursor: 'pointer',
      transition: 'all 0.18s cubic-bezier(0.4,0,0.2,1)',
      border: active ? `1.5px solid ${accent}` : '1.5px solid rgba(0,0,0,0.1)',
      background: active ? `${accent}18` : 'rgba(255,255,255,0.55)',
      color: active ? accent : '#4a6075',
      boxShadow: active ? `0 2px 8px ${accent}25` : 'none',
      whiteSpace: 'nowrap',
    }}>{label}</button>
  )
}

function UserForm({ initial, onSave, onClose, saving }) {
  const [form, setForm] = useState({
    username: '', password: '', name: '', email: '', role: 'student', isActive: true, ...initial
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const isEdit = Boolean(initial?.id)

  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form) }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {!isEdit && (
          <div>
            <label style={L}>Username *</label>
            <input className="input-glass" value={form.username} onChange={e => set('username', e.target.value)} placeholder="username" required={!isEdit} />
          </div>
        )}
        {!isEdit && (
          <div>
            <label style={L}>Password *</label>
            <input className="input-glass" type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder="min 6 chars" required={!isEdit} minLength={6} />
          </div>
        )}
        <div>
          <label style={L}>Full name</label>
          <input className="input-glass" value={form.name || ''} onChange={e => set('name', e.target.value)} placeholder="Full name" />
        </div>
        <div>
          <label style={L}>Email</label>
          <input className="input-glass" type="email" value={form.email || ''} onChange={e => set('email', e.target.value)} placeholder="email@example.com" />
        </div>
        <div>
          <label style={L}>Role *</label>
          <CustomSelect
            value={form.role}
            onChange={v => set('role', v)}
            options={ROLES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) }))}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', paddingTop: 22 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: '#2a3f55', userSelect: 'none' }}>
            <input type="checkbox" checked={form.isActive} onChange={e => set('isActive', e.target.checked)} style={{ accentColor: '#4facfe' }} />
            Active account
          </label>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : (isEdit ? 'Update' : 'Create user')}</button>
      </div>
    </form>
  )
}

export default function UsersPage() {
  const { user: me } = useAuth()
  const { success, error: err } = useToast()

  const [page, setPage]     = useState(1)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [modal, setModal]   = useState(null)
  const [saving, setSaving] = useState(false)

  const { data, loading, reload } = useApi('/users', {
    page, limit: 15,
    ...(search     ? { search }          : {}),
    ...(roleFilter ? { role: roleFilter } : {}),
  })

  const users = data?.data || []
  const meta  = data?.meta

  const handleSave = async (form) => {
    setSaving(true)
    try {
      if (form.id) {
        const { username, password, ...rest } = form
        await api(`/users/${form.id}`, { method: 'PATCH', body: JSON.stringify(rest) })
        success('User updated')
      } else {
        await api('/auth/register', { method: 'POST', body: JSON.stringify(form) })
        success('User created')
      }
      setModal(null); reload()
    } catch (e) { err(e.message) }
    finally { setSaving(false) }
  }

  const handleToggleActive = async (u) => {
    try {
      await api(`/users/${u.id}/active`, { method: 'PATCH', body: JSON.stringify({ isActive: !u.isActive }) })
      success(u.isActive ? 'User deactivated' : 'User activated')
      reload()
    } catch (e) { err(e.message) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Permanently delete this user?')) return
    try {
      await api(`/users/${id}`, { method: 'DELETE' })
      success('User deleted'); reload()
    } catch (e) { err(e.message) }
  }

  const cols = [
    { key: 'username', label: 'Username', render: (v, r) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 30, height: 30, borderRadius: 8, flexShrink: 0,
          background: 'linear-gradient(135deg, #4facfe40 0%, #43e97b40 100%)',
          border: '1px solid rgba(255,255,255,0.15)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12, color: '#1d6fce',
        }}>
          {(r.name || v)[0].toUpperCase()}
        </div>
        <div>
          <div style={{ fontWeight: 600, color: '#0d1b2a', fontSize: 13 }}>{r.name || v}</div>
          <div style={{ fontSize: 11, color: '#6a8090' }}>@{v}</div>
        </div>
      </div>
    )},
    { key: 'email',    label: 'Email',  render: v => <span style={{ color: '#4a6075', fontSize: 12.5 }}>{v || '—'}</span> },
    { key: 'role',     label: 'Role',   render: v => <span className={`badge badge-${ROLE_COLORS[v] || 'blue'}`}>{v}</span> },
    { key: 'isActive', label: 'Status', render: v => <span className={`badge badge-${v ? 'green' : 'red'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'lastLoginAt', label: 'Last login', render: v => v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit', timeZone: 'Asia/Kolkata' }) : 'Never' },
    { key: 'id', label: 'Actions', render: (id, row) => (
      <div style={{ display: 'flex', gap: 6 }}>
        <button className={`btn btn-sm ${row.isActive ? 'btn-danger' : 'btn-success'} btn-icon`} onClick={() => handleToggleActive(row)} title={row.isActive ? 'Deactivate' : 'Activate'} disabled={id === me?.id}>
          <span style={{ fontSize: 10, fontWeight: 700 }}>{row.isActive ? 'OFF' : 'ON'}</span>
        </button>
        <button className="btn btn-glass btn-sm btn-icon" onClick={() => setModal(row)} title="Edit">
          <EditIcon size={13} />
        </button>
        {me?.role === 'admin' && id !== me?.id && (
          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(id)} title="Delete">
            <TrashIcon size={13} />
          </button>
        )}
      </div>
    )},
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Users"
        subtitle="Manage system users"
        action={me?.role === 'admin' && (
          <button className="btn btn-primary" onClick={() => setModal({})}>
            <PlusIcon size={15} /> Add user
          </button>
        )}
      />

      {/* Filter bar */}
      <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '14px 16px', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 0 }}>
        <div style={{ padding: '7px 0', position: 'relative' }}>
          <SearchIcon size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7a96aa', pointerEvents: 'none' }} />
          <input
            className="input-glass"
            placeholder="Search by name, username or email…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            style={{ paddingLeft: 36, paddingRight: search ? 36 : 14, fontSize: 13.5 }}
          />
          {search && (
            <button type="button" onClick={() => { setSearch(''); setPage(1) }} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ab6ca', display: 'flex', padding: 2 }}>
              <XIcon size={13} />
            </button>
          )}
        </div>
        <div style={{ height: 1, background: 'rgba(0,0,0,0.055)', margin: '2px 0' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '7px 0' }}>
          <span style={LS}>Role</span>
          <FilterPill label="All" active={!roleFilter} onClick={() => { setRoleFilter(''); setPage(1) }} accent="#1d6fce" />
          {ROLES.map(r => (
            <FilterPill key={r} label={r.charAt(0).toUpperCase() + r.slice(1)}
              active={roleFilter === r} onClick={() => { setRoleFilter(roleFilter === r ? '' : r); setPage(1) }}
              accent={ROLE_ACCENTS[r]} />
          ))}
        </div>
      </div>

      <TableCard columns={cols} data={users} loading={loading} meta={meta} onPageChange={setPage} emptyMsg="No users found" />

      {modal !== null && (
        <Modal title={modal?.id ? 'Edit user' : 'New user'} onClose={() => setModal(null)}>
          <UserForm initial={modal?.id ? modal : undefined} onSave={handleSave} onClose={() => setModal(null)} saving={saving} />
        </Modal>
      )}
    </div>
  )
}