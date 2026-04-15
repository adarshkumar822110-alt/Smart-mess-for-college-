import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/auth'
import { useApi } from '../hooks/api'
import { api } from '../api/client'
import { useToast } from '../context/toast'
import PageHeader from '../components/header'

// IST-safe date helpers
const IST = 'Asia/Kolkata'
const istToday   = ()       => new Date().toLocaleDateString('en-CA', { timeZone: IST })
const istAddDays = (str, n) => {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d + n, 12, 0, 0).toLocaleDateString('en-CA', { timeZone: IST })
}
import Modal from '../components/modal'
import DatePicker from '../components/datepicker'
import CustomSelect from '../components/select'
import { PlusIcon, TrashIcon, ThumbsIcon, CheckIcon, ChartIcon, XIcon } from '../components/icons'

const MEALS       = ['breakfast', 'lunch', 'snacks', 'dinner']
const MEAL_COLORS = { breakfast: 'amber', lunch: 'blue', snacks: 'green', dinner: 'purple' }
const MEAL_ACCENTS = { breakfast: '#d97706', lunch: '#1d6fce', snacks: '#059669', dinner: '#7c3aed' }
const MEAL_GRADIENTS = {
  breakfast: 'linear-gradient(135deg,#f59e0b,#d97706)',
  lunch:     'linear-gradient(135deg,#3b82f6,#1d6fce)',
  snacks:    'linear-gradient(135deg,#10b981,#059669)',
  dinner:    'linear-gradient(135deg,#8b5cf6,#7c3aed)',
}
const CLOSE_HINT = { breakfast: '12:00 AM', lunch: '8:00 AM', snacks: '12:00 PM', dinner: '4:00 PM' }

const L = {
  display: 'block', fontSize: 11, fontWeight: 600, color: '#4a6075',
  fontFamily: 'var(--font-display)', letterSpacing: '0.06em',
  textTransform: 'uppercase', marginBottom: 5,
}

function fmtDate(v) {
  return new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
}
function fmtClose(v) {
  return new Date(v).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })
}

/* ─── Dish selector ──────────────────────────────────────────────────────────── */
function DishSelector({ selected, onChange }) {
  const { data } = useApi('/dishes', { limit: 100, isActive: true })
  const dishes   = data?.data || []
  const toggle   = (id) =>
    onChange(selected.includes(id) ? selected.filter(x => x !== id) : [...selected, id])

  return (
    <div style={{
      maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column',
      gap: 4, borderRadius: 10, border: '1px solid #e2e8f0', padding: 6, background: '#fff',
    }}>
      {dishes.length === 0 && (
        <span style={{ padding: '12px 10px', fontSize: 13, color: '#7a96aa' }}>No active dishes found.</span>
      )}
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

/* ─── Create poll form ───────────────────────────────────────────────────────── */
function PollForm({ onSave, onClose, saving }) {
  const tomorrowIST = istAddDays(istToday(), 1)
  const [form, setForm] = useState({
    title: '', targetDate: tomorrowIST,
    mealType: 'lunch', dishes: [],
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <form
      onSubmit={e => { e.preventDefault(); if (form.dishes.length < 2) return; onSave(form) }}
      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <div>
        <label style={L}>Poll title *</label>
        <input
          className="input-glass"
          value={form.title}
          onChange={e => set('title', e.target.value)}
          placeholder="e.g. What would you like for lunch?"
          required
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div>
          <label style={L}>Target date *</label>
          <DatePicker
            value={form.targetDate}
            onChange={v => set('targetDate', v)}
            placeholder="Pick a date"
            minDate={tomorrowIST}
          />
        </div>
        <div>
          <label style={L}>Meal type *</label>
          <CustomSelect
            value={form.mealType}
            onChange={v => set('mealType', v)}
            options={MEALS.map(m => ({ value: m, label: m.charAt(0).toUpperCase() + m.slice(1) }))}
          />
        </div>
      </div>

      {form.mealType && form.targetDate && (
        <div style={{
          background: 'rgba(29,111,206,0.07)', border: '1px solid rgba(29,111,206,0.2)',
          borderRadius: 8, padding: '8px 12px', fontSize: 12.5, color: '#1d6fce',
          display: 'flex', alignItems: 'center', gap: 6,
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
          Poll will close on <strong>{form.targetDate}</strong> at <strong>{CLOSE_HINT[form.mealType]}</strong>
        </div>
      )}

      <div>
        <label style={{ ...L, marginBottom: 8 }}>
          Select dishes *{' '}
          <span style={{ color: form.dishes.length < 2 ? '#dc2626' : '#059669', fontWeight: 600 }}>
            ({form.dishes.length} selected, min 2)
          </span>
        </label>
        <DishSelector selected={form.dishes} onChange={v => set('dishes', v)} />
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving || form.dishes.length < 2}>
          {saving ? 'Creating...' : 'Create poll'}
        </button>
      </div>
    </form>
  )
}

/* ─── Results bar ────────────────────────────────────────────────────────────── */
function ResultsBar({ results = [], totalVotes = 0, myVote = null, accent = '#1d6fce' }) {
  if (!results || results.length === 0) {
    return <span style={{ fontSize: 12, color: '#7a96aa' }}>No votes yet</span>
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {results.map((r, i) => {
        const pct      = totalVotes ? Math.round((r.count / totalVotes) * 100) : 0
        const isWinner = i === 0 && r.count > 0
        const isMine   = String(r.dishId) === String(myVote)
        return (
          <div key={i}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span style={{ width: 7, height: 7, borderRadius: 2, background: r.isVeg ? '#10b981' : '#f87171', flexShrink: 0 }} />
                <span style={{ color: isMine ? accent : '#0d1b2a', fontWeight: isMine ? 700 : 500 }}>
                  {r.name}
                </span>
                {isMine && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: accent, background: `${accent}15`, borderRadius: 5, padding: '1px 6px' }}>
                    your vote
                  </span>
                )}
                {isWinner && !isMine && (
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#d97706', background: 'rgba(217,119,6,0.1)', borderRadius: 5, padding: '1px 6px' }}>
                    leading
                  </span>
                )}
              </div>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: isWinner ? '#d97706' : '#4a6075', fontSize: 12 }}>
                {pct}%
                <span style={{ fontWeight: 400, color: '#9ab6ca', marginLeft: 4 }}>({r.count})</span>
              </span>
            </div>
            <div style={{ height: 7, borderRadius: 9999, background: 'rgba(0,0,0,0.07)', overflow: 'hidden' }}>
              <div style={{
                height: '100%', width: `${pct}%`, borderRadius: 9999,
                background: isMine
                  ? `linear-gradient(90deg,${accent},${accent}bb)`
                  : isWinner
                    ? 'linear-gradient(90deg,#d97706,#fbbf24)'
                    : 'rgba(0,0,0,0.14)',
                transition: 'width 0.6s cubic-bezier(0.4,0,0.2,1)',
              }} />
            </div>
          </div>
        )
      })}
      <div style={{ fontSize: 11, color: '#9ab6ca', textAlign: 'right', marginTop: 2, fontFamily: 'var(--font-display)' }}>
        {totalVotes} total vote{totalVotes !== 1 ? 's' : ''}
      </div>
    </div>
  )
}

/* ─── Student vote card ──────────────────────────────────────────────────────── */
function VoteCard({ poll, onVoted }) {
  const { success, error: err } = useToast()
  const [voting, setVoting]       = useState(false)
  const [localPoll, setLocalPoll] = useState(poll)

  const handleVote = async (dishId) => {
    if (voting) return
    setVoting(true)
    try {
      const res = await api(`/polls/${localPoll.id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ dishId }),
      })
      setLocalPoll(p => ({ ...p, myVote: res.myVote, results: res.results, totalVotes: res.totalVotes }))
      success('Vote cast!')
      onVoted?.()
    } catch (e) { err(e.message) }
    finally { setVoting(false) }
  }

  const isOpen     = localPoll.isOpen
  const hasVoted   = Boolean(localPoll.myVote)
  const totalVotes = localPoll.totalVotes ?? (localPoll.results?.reduce((s, r) => s + r.count, 0) ?? 0)
  const accent     = MEAL_ACCENTS[localPoll.mealType] || '#1d6fce'
  const gradient   = MEAL_GRADIENTS[localPoll.mealType] || MEAL_GRADIENTS.lunch

  return (
    <div style={{
      borderRadius: 'var(--radius-md)',
      background: 'rgba(255,255,255,0.62)',
      backdropFilter: 'blur(20px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.75)',
      boxShadow: `0 4px 24px ${accent}22, 0 1px 0 rgba(255,255,255,0.9) inset`,
      overflow: 'hidden',
      transition: 'transform 0.22s, box-shadow 0.22s',
    }}
    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 14px 36px ${accent}30, 0 1px 0 rgba(255,255,255,0.9) inset` }}
    onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = `0 4px 24px ${accent}22, 0 1px 0 rgba(255,255,255,0.9) inset` }}
    >
      {/* Coloured top strip */}
      <div style={{ background: gradient, padding: '14px 18px 12px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: '#fff', letterSpacing: '-0.01em', textShadow: '0 1px 3px rgba(0,0,0,0.15)', marginBottom: 4 }}>
            {localPoll.title}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.9)', background: 'rgba(255,255,255,0.2)', borderRadius: 9999, padding: '2px 9px', textTransform: 'capitalize' }}>
              {localPoll.mealType}
            </span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)' }}>
              {fmtDate(localPoll.targetDate)}
            </span>
          </div>
        </div>
        <span style={{
          flexShrink: 0, fontSize: 11, fontWeight: 700,
          background: isOpen ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)',
          color: '#fff', borderRadius: 9999, padding: '3px 10px',
          border: '1px solid rgba(255,255,255,0.3)',
        }}>
          {isOpen ? 'Open' : 'Closed'}
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 18px 16px' }}>
        {!isOpen && !hasVoted && (
          <div style={{ marginBottom: 10, fontSize: 12, color: '#dc2626', background: 'rgba(220,38,38,0.07)', border: '1px solid rgba(220,38,38,0.15)', borderRadius: 8, padding: '6px 10px' }}>
            This poll has closed.
          </div>
        )}

        {hasVoted ? (
          <ResultsBar results={localPoll.results} totalVotes={totalVotes} myVote={localPoll.myVote} accent={accent} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(localPoll.dishes || []).map(dish => (
              <button
                key={dish.id}
                disabled={!isOpen || voting}
                onClick={() => handleVote(dish.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '11px 14px', borderRadius: 10,
                  cursor: isOpen && !voting ? 'pointer' : 'not-allowed',
                  background: '#fff', border: `1.5px solid rgba(0,0,0,0.08)`,
                  transition: 'all 0.15s', textAlign: 'left',
                  opacity: !isOpen ? 0.55 : 1,
                }}
                onMouseEnter={e => { if (isOpen) { e.currentTarget.style.borderColor = accent; e.currentTarget.style.background = `${accent}0d` } }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,0,0,0.08)'; e.currentTarget.style.background = '#fff' }}
              >
                <span style={{ width: 8, height: 8, borderRadius: 2, background: dish.isVeg ? '#10b981' : '#f87171', flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: 13.5, color: '#0d1b2a', fontWeight: 500 }}>{dish.name}</span>
                <span style={{ fontSize: 11, color: '#94a3b8', textTransform: 'capitalize' }}>{dish.category}</span>
              </button>
            ))}
          </div>
        )}

        {/* Closes at */}
        {isOpen && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 12, fontSize: 11, color: '#7a96aa' }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            Closes {fmtClose(localPoll.closesAt)}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Admin poll detail modal ────────────────────────────────────────────────── */
function PollDetailModal({ poll, onClose }) {
  const [detail, setDetail] = useState(null)

  useEffect(() => {
    api(`/polls/${poll.id}`)
      .then(setDetail)
      .catch(() => setDetail(poll))
  }, [poll.id])

  const totalVotes = detail?.totalVotes ?? 0
  const accent     = MEAL_ACCENTS[detail?.mealType] || '#1d6fce'

  return (
    <Modal title={detail?.title || 'Poll results'} onClose={onClose} maxWidth={520}>
      {!detail ? (
        <div style={{ color: '#6a8090', fontSize: 13, padding: '20px 0' }}>Loading...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Meta row */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className={`badge badge-${MEAL_COLORS[detail.mealType] || 'blue'}`} style={{ textTransform: 'capitalize' }}>{detail.mealType}</span>
            <span style={{ fontSize: 12, color: '#4a6075' }}>{fmtDate(detail.targetDate)}</span>
            <span style={{
              fontSize: 11.5, fontWeight: 600,
              color: detail.isOpen ? '#059669' : '#6a8090',
              background: detail.isOpen ? 'rgba(5,150,105,0.1)' : 'rgba(0,0,0,0.06)',
              borderRadius: 9999, padding: '2px 9px',
            }}>
              {detail.isOpen ? `Closes ${fmtClose(detail.closesAt)}` : 'Closed'}
            </span>
          </div>

          {/* Total votes summary */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 14px', borderRadius: 12,
            background: `${accent}0c`, border: `1px solid ${accent}22`,
          }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, color: '#0d1b2a' }}>{totalVotes}</div>
              <div style={{ fontSize: 11.5, color: '#6a8090' }}>total votes cast</div>
            </div>
          </div>

          <ResultsBar results={detail.results} totalVotes={totalVotes} accent={accent} />
        </div>
      )}
    </Modal>
  )
}

/* ─── Admin poll card ────────────────────────────────────────────────────────── */
function AdminPollCard({ poll, onViewResults, onDelete }) {
  const accent   = MEAL_ACCENTS[poll.mealType] || '#1d6fce'
  const gradient = MEAL_GRADIENTS[poll.mealType] || MEAL_GRADIENTS.lunch

  return (
    <div style={{
      borderRadius: 'var(--radius-md)',
      background: 'rgba(255,255,255,0.62)',
      backdropFilter: 'blur(20px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.75)',
      boxShadow: `0 4px 20px ${accent}18`,
      overflow: 'hidden',
      transition: 'transform 0.22s, box-shadow 0.22s',
    }}
    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = `0 10px 32px ${accent}28` }}
    onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = `0 4px 20px ${accent}18` }}
    >
      {/* Top strip */}
      <div style={{ background: gradient, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.9)', background: 'rgba(255,255,255,0.22)', borderRadius: 9999, padding: '2px 9px', textTransform: 'capitalize' }}>
          {poll.mealType}
        </span>
        <span style={{
          fontSize: 11, fontWeight: 700,
          background: poll.isOpen ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)',
          color: '#fff', borderRadius: 9999, padding: '2px 9px',
          border: '1px solid rgba(255,255,255,0.3)',
        }}>
          {poll.isOpen ? 'Open' : 'Closed'}
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: '14px 16px' }}>
        <div
          style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: '#0d1b2a', marginBottom: 8, cursor: 'pointer' }}
          onClick={() => onViewResults(poll)}
        >
          {poll.title}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12, color: '#6a8090', marginBottom: 14 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            {fmtDate(poll.targetDate)}
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            {fmtClose(poll.closesAt)}
          </span>
        </div>

        {/* Mini vote count */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: `${accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="23" y1="11" x2="17" y2="11"/><line x1="20" y1="8" x2="20" y2="14"/></svg>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: '#0d1b2a', lineHeight: 1 }}>{poll.totalVotes ?? 0}</div>
              <div style={{ fontSize: 10.5, color: '#9ab6ca' }}>votes</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-glass btn-sm btn-icon"
              onClick={() => onViewResults(poll)}
              title="View results"
              style={{ borderColor: `${accent}40`, color: accent }}
            >
              <ChartIcon size={13} />
            </button>
            <button
              className="btn btn-danger btn-sm btn-icon"
              onClick={() => onDelete(poll.id)}
              title="Delete"
            >
              <TrashIcon size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Admin view ─────────────────────────────────────────────────────────────── */
function AdminPollsView() {
  const { success, error: err } = useToast()
  const [page, setPage]          = useState(1)
  const [openFilter, setOpen]    = useState('')
  const [createModal, setCreate] = useState(false)
  const [detailPoll, setDetail]  = useState(null)
  const [saving, setSaving]      = useState(false)

  const { data, loading, reload } = useApi('/polls', {
    page, limit: 12,
    ...(openFilter !== '' ? { open: openFilter } : {}),
  })

  const pollsList = data?.data || []
  const meta      = data?.meta

  const handleCreate = async (form) => {
    setSaving(true)
    try {
      await api('/polls', { method: 'POST', body: JSON.stringify({ ...form, dishes: form.dishes }) })
      success('Poll created'); setCreate(false); reload()
    } catch (e) { err(e.message) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this poll and all its votes?')) return
    try {
      await api(`/polls/${id}`, { method: 'DELETE' })
      success('Poll deleted'); reload()
    } catch (e) { err(e.message) }
  }

  return (
    <>
      <PageHeader
        title="Polls"
        subtitle="Create meal polls for students to vote on"
        action={
          <button className="btn btn-primary" onClick={() => setCreate(true)}>
            <PlusIcon size={15} /> New poll
          </button>
        }
      />

      {/* Filter bar */}
      <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '10px 16px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.07em', textTransform: 'uppercase', flexShrink: 0 }}>Status</span>
        {[
          { label: 'All',    val: '',      accent: '#1d6fce' },
          { label: 'Open',   val: 'true',  accent: '#059669' },
          { label: 'Closed', val: 'false', accent: '#dc2626' },
        ].map(({ label, val, accent }) => (
          <button key={val} type="button" onClick={() => { setOpen(openFilter === val ? '' : val); setPage(1) }}
            style={{
              display: 'inline-flex', alignItems: 'center', padding: '5px 13px', borderRadius: 9999,
              fontSize: 12.5, fontFamily: 'var(--font-display)', fontWeight: openFilter === val ? 700 : 500,
              cursor: 'pointer', transition: 'all 0.18s',
              border: openFilter === val ? `1.5px solid ${accent}` : '1.5px solid rgba(0,0,0,0.1)',
              background: openFilter === val ? `${accent}18` : 'rgba(255,255,255,0.55)',
              color: openFilter === val ? accent : '#4a6075',
              boxShadow: openFilter === val ? `0 2px 8px ${accent}25` : 'none',
            }}
          >{label}</button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {[1,2,3].map(i => (
            <div key={i} style={{ height: 180, borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.3)', animation: 'pulse 1.6s ease-in-out infinite' }} />
          ))}
        </div>
      ) : pollsList.length === 0 ? (
        <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '52px 24px', textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', color: 'rgba(0,0,0,0.2)' }}>
            <ChartIcon size={26} />
          </div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, color: '#0d1b2a', marginBottom: 6 }}>No polls yet</h3>
          <p style={{ color: '#7a96aa', fontSize: 13, marginBottom: 18 }}>Create your first poll to gather student feedback.</p>
          <button className="btn btn-primary" onClick={() => setCreate(true)}><PlusIcon size={14} /> New poll</button>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16, marginBottom: 20 }}>
            {pollsList.map(poll => (
              <AdminPollCard key={poll.id} poll={poll} onViewResults={setDetail} onDelete={handleDelete} />
            ))}
          </div>

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn btn-glass btn-sm">Prev</button>
              <span style={{ fontSize: 12.5, color: '#4a6075', alignSelf: 'center' }}>{page} / {meta.totalPages}</span>
              <button disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)} className="btn btn-glass btn-sm">Next</button>
            </div>
          )}
        </>
      )}

      {createModal && (
        <Modal title="Create poll" onClose={() => setCreate(false)} maxWidth={560}>
          <PollForm onSave={handleCreate} onClose={() => setCreate(false)} saving={saving} />
        </Modal>
      )}
      {detailPoll && (
        <PollDetailModal poll={detailPoll} onClose={() => setDetail(null)} />
      )}
    </>
  )
}

/* ─── Student view ───────────────────────────────────────────────────────────── */
function StudentPollsView() {
  const [polls, setPolls]     = useState(null)
  const [loading, setLoading] = useState(true)
  const { error: err }        = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api('/polls/active')
      setPolls(res.data || [])
    } catch (e) {
      err(e.message)
      setPolls([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <>
      <PageHeader title="Polls" subtitle="Vote on upcoming meal dishes" />

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {[1,2].map(i => (
            <div key={i} style={{ height: 220, borderRadius: 'var(--radius-md)', background: 'rgba(255,255,255,0.3)', animation: 'pulse 1.6s ease-in-out infinite' }} />
          ))}
        </div>
      ) : polls.length === 0 ? (
        <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '60px 24px', textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg,#4facfe,#0891b2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', boxShadow: '0 8px 24px rgba(79,172,254,0.35)' }}>
            <ThumbsIcon size={28} style={{ color: '#fff' }} />
          </div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: '#0d1b2a', marginBottom: 8 }}>
            No open polls right now
          </h3>
          <p style={{ color: '#6a8090', fontSize: 13.5 }}>
            Check back soon — staff will post polls before each meal.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {polls.map(poll => (
            <VoteCard key={poll.id} poll={poll} onVoted={load} />
          ))}
        </div>
      )}
    </>
  )
}

/* ─── Entry point ────────────────────────────────────────────────────────────── */
export default function PollsPage() {
  const { user } = useAuth()
  const isAdmin  = user?.role === 'admin' || user?.role === 'staff'
  return (
    <div className="page-enter">
      {isAdmin ? <AdminPollsView /> : <StudentPollsView />}
    </div>
  )
}