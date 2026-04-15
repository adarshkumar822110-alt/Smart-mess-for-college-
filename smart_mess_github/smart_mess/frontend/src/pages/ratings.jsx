import { useState } from 'react'
import { useAuth } from '../context/auth'
import { useApi } from '../hooks/api'
import { api } from '../api/client'
import { useToast } from '../context/toast'
import PageHeader from '../components/header'
import TableCard from '../components/table'
import Modal from '../components/modal'
import DatePicker from '../components/datepicker'
import { StarIcon, TrashIcon, EditIcon, XIcon } from '../components/icons'

// IST-safe today string
const istToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

const MEALS       = ['breakfast', 'lunch', 'snacks', 'dinner']
const SENTIMENTS  = ['positive', 'neutral', 'negative']

const SENT_COLORS  = { positive: 'green', neutral: 'blue', negative: 'red' }
const SENT_ACCENTS = { positive: '#059669', neutral: '#4a6075', negative: '#dc2626' }
const SENT_EMOJI   = { positive: '😊', neutral: '😐', negative: '😞' }

const MEAL_BADGE    = { breakfast: 'amber', lunch: 'blue', snacks: 'green', dinner: 'purple' }
const MEAL_ACCENTS  = { breakfast: '#d97706', lunch: '#1d6fce', snacks: '#059669', dinner: '#7c3aed' }
const MEAL_GRADIENTS = {
  breakfast: 'linear-gradient(135deg,#f59e0b,#d97706)',
  lunch:     'linear-gradient(135deg,#4facfe,#1d6fce)',
  snacks:    'linear-gradient(135deg,#43e97b,#059669)',
  dinner:    'linear-gradient(135deg,#a78bfa,#7c3aed)',
}

const L = { display: 'block', fontSize: 11, fontWeight: 600, color: '#4a6075', fontFamily: 'var(--font-display)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 5 }
const labelStyle = { fontSize: 10.5, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.07em', textTransform: 'uppercase', minWidth: 60, flexShrink: 0 }

/* ─── Shared sub-components ────────────────────────────────────────────────── */

function StarRater({ value, onChange, size = 22, readonly = false }) {
  const [hover, setHover] = useState(0)
  return (
    <div style={{ display: 'flex', gap: 3 }}>
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button"
          disabled={readonly}
          onMouseEnter={() => !readonly && setHover(n)}
          onMouseLeave={() => !readonly && setHover(0)}
          onClick={() => !readonly && onChange(n)}
          style={{ background: 'none', border: 'none', cursor: readonly ? 'default' : 'pointer', padding: 1, transition: 'transform 0.13s' }}
          onMouseDown={e => !readonly && (e.currentTarget.style.transform = 'scale(0.88)')}
          onMouseUp={e => (e.currentTarget.style.transform = '')}
        >
          <StarIcon size={size} style={{
            color:      n <= (hover || value) ? '#d97706' : 'rgba(0,0,0,0.14)',
            fill:       n <= (hover || value) ? '#d97706' : 'none',
            transition: 'color 0.13s, fill 0.13s',
          }} />
        </button>
      ))}
    </div>
  )
}

function Stars({ value, size = 13 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {[1,2,3,4,5].map(n => (
        <StarIcon key={n} size={size} style={{ color: n <= value ? '#d97706' : 'rgba(0,0,0,0.14)', fill: n <= value ? '#d97706' : 'none' }} />
      ))}
      <span style={{ fontSize: size - 1, color: '#d97706', marginLeft: 4, fontWeight: 700 }}>{value}</span>
    </div>
  )
}

function FilterPill({ label, active, onClick, accent = '#1d6fce' }) {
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

/* ─── Admin: Summary cards ─────────────────────────────────────────────────── */

function AdminSummaryCards({ allStats, listMeta, loading }) {
  const total    = allStats.reduce((s, d) => s + d.count, 0)
  const avgRaw   = total > 0 ? allStats.reduce((s, d) => s + d.averageRating * d.count, 0) / total : 0
  const avg      = avgRaw.toFixed(1)
  const positive = allStats.reduce((s, d) => s + (d.sentiment?.positive || 0), 0)
  const negative = allStats.reduce((s, d) => s + (d.sentiment?.negative || 0), 0)
  const neutral  = allStats.reduce((s, d) => s + (d.sentiment?.neutral  || 0), 0)
  const posPct   = total ? Math.round((positive / total) * 100) : 0
  const negPct   = total ? Math.round((negative / total) * 100) : 0
  const topDish  = allStats[0]

  const cards = [
    {
      label: 'Total Reviews',
      value: loading ? '…' : (listMeta?.total ?? total).toLocaleString(),
      sub: `across ${allStats.length} dishes`,
      accent: '#1d6fce',
      bar: null,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
        </svg>
      ),
    },
    {
      label: 'Avg Rating',
      value: loading ? '…' : (avgRaw > 0 ? avg : '—'),
      sub: 'out of 5 stars',
      accent: '#d97706',
      bar: avgRaw > 0 ? avgRaw / 5 : 0,
      barColor: 'linear-gradient(90deg,#fbbf24,#d97706)',
      icon: <StarIcon size={20} style={{ fill: 'currentColor' }} />,
    },
    {
      label: 'Positive',
      value: loading ? '…' : `${posPct}%`,
      sub: `${positive.toLocaleString()} reviews`,
      accent: '#059669',
      bar: posPct / 100,
      barColor: 'linear-gradient(90deg,#34d399,#059669)',
      icon: <span style={{ fontSize: 20 }}>😊</span>,
    },
    {
      label: 'Negative',
      value: loading ? '…' : `${negPct}%`,
      sub: `${negative.toLocaleString()} reviews`,
      accent: '#dc2626',
      bar: negPct / 100,
      barColor: 'linear-gradient(90deg,#f87171,#dc2626)',
      icon: <span style={{ fontSize: 20 }}>😞</span>,
    },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
      {cards.map((c, i) => (
        <div key={i} className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '16px 18px', overflow: 'hidden' }}>
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 10 }}>
            {c.label}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: c.bar != null ? 10 : 4 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 800, color: '#0d1b2a', lineHeight: 1, letterSpacing: '-0.03em' }}>
              {c.value}
            </div>
            <div style={{ color: c.accent, marginBottom: 4, opacity: 0.85 }}>{c.icon}</div>
          </div>
          {c.bar != null && (
            <div style={{ height: 4, borderRadius: 9999, background: 'rgba(0,0,0,0.07)', overflow: 'hidden', marginBottom: 8 }}>
              <div style={{
                height: '100%', width: `${Math.min(100, c.bar * 100)}%`,
                borderRadius: 9999, background: c.barColor,
                transition: 'width 0.7s cubic-bezier(0.4,0,0.2,1)',
              }} />
            </div>
          )}
          <div style={{ fontSize: 11.5, color: '#7a96aa' }}>{c.sub}</div>
        </div>
      ))}
    </div>
  )
}

/* ─── Admin: Dish Leaderboard (horizontal strip) ───────────────────────────── */

function DishLeaderboard({ allStats, loading }) {
  const top = allStats.slice(0, 6)
  const MEDAL = ['🥇', '🥈', '🥉']

  if (loading) {
    return (
      <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '16px 18px', marginBottom: 16 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 14 }}>Top Dishes</div>
        <div style={{ display: 'flex', gap: 10 }}>
          {[1,2,3,4,5].map(i => <div key={i} style={{ flex: 1, height: 82, borderRadius: 12, background: 'rgba(0,0,0,0.05)', animation: 'pulse 1.6s ease-in-out infinite' }} />)}
        </div>
      </div>
    )
  }

  if (top.length === 0) return null

  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '16px 18px', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, color: '#7a96aa', fontFamily: 'var(--font-display)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Top Dishes by Rating
        </div>
        <div style={{ fontSize: 11.5, color: '#9ab6ca' }}>All time</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(top.length, 6)}, 1fr)`, gap: 10 }}>
        {top.map((s, i) => {
          const total = (s.sentiment?.positive || 0) + (s.sentiment?.neutral || 0) + (s.sentiment?.negative || 0)
          const posPct = total ? Math.round(((s.sentiment?.positive || 0) / total) * 100) : 0
          const negPct = total ? Math.round(((s.sentiment?.negative || 0) / total) * 100) : 0
          const neuPct = 100 - posPct - negPct
          return (
            <div key={i} style={{
              borderRadius: 12,
              background: i === 0 ? 'rgba(217,119,6,0.07)' : 'rgba(255,255,255,0.5)',
              border: `1.5px solid ${i === 0 ? 'rgba(217,119,6,0.25)' : 'rgba(0,0,0,0.06)'}`,
              padding: '12px 12px 10px',
              display: 'flex', flexDirection: 'column', gap: 6,
              transition: 'transform 0.18s, box-shadow 0.18s',
            }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.1)' }}
              onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '' }}
            >
              {/* Rank + score */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 16 }}>{MEDAL[i] || `#${i + 1}`}</span>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15, color: '#d97706', letterSpacing: '-0.02em' }}>
                  {s.averageRating}
                </span>
              </div>

              {/* Name */}
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 12.5, color: '#0d1b2a',
                overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                lineHeight: 1.3, minHeight: 32,
              }}>
                {s.dishName || 'Unknown'}
              </div>

              {/* Sentiment bar */}
              {total > 0 && (
                <div style={{ height: 4, borderRadius: 9999, overflow: 'hidden', display: 'flex', gap: 1 }}>
                  {posPct > 0 && <div style={{ width: `${posPct}%`, background: '#059669', borderRadius: 9999 }} />}
                  {neuPct > 0 && <div style={{ width: `${neuPct}%`, background: '#9ab6ca', borderRadius: 9999 }} />}
                  {negPct > 0 && <div style={{ width: `${negPct}%`, background: '#dc2626', borderRadius: 9999 }} />}
                </div>
              )}

              {/* Count */}
              <div style={{ fontSize: 11, color: '#9ab6ca', fontFamily: 'var(--font-display)' }}>
                {s.count} review{s.count !== 1 ? 's' : ''}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─── Admin: Edit Rating Modal ─────────────────────────────────────────────── */

function EditRatingModal({ rating, onClose, onSaved }) {
  const [form, setForm]   = useState({ rating: rating.rating, sentiment: rating.sentiment || '', comment: rating.comment || '' })
  const [saving, setSaving] = useState(false)
  const { success, error: err } = useToast()

  const handleSave = async () => {
    setSaving(true)
    try {
      await api(`/ratings/${rating.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          rating:    form.rating,
          sentiment: form.sentiment || undefined,
          comment:   form.comment   || undefined,
        }),
      })
      success('Rating updated')
      onSaved()
      onClose()
    } catch (e) { err(e.message) }
    finally { setSaving(false) }
  }

  return (
    <Modal title="Edit Rating" onClose={onClose} maxWidth={460}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Context chip */}
        <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.07)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: '#0d1b2a' }}>{rating.dishName || 'Unknown dish'}</div>
            <div style={{ fontSize: 11.5, color: '#7a96aa', marginTop: 1, textTransform: 'capitalize' }}>
              {rating.mealType} · {new Date(rating.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}
            </div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 600, color: '#7a96aa', fontFamily: 'var(--font-display)' }}>
            ID …{String(rating.studentId).slice(-6)}
          </span>
        </div>

        {/* Stars */}
        <div>
          <label style={L}>Rating</label>
          <StarRater value={form.rating} onChange={v => setForm(f => ({ ...f, rating: v }))} size={26} />
        </div>

        {/* Sentiment */}
        <div>
          <label style={L}>Sentiment</label>
          <div style={{ display: 'flex', gap: 7 }}>
            {[...SENTIMENTS, ''].map(s => {
              const accent = SENT_ACCENTS[s] || '#9ab6ca'
              const active = form.sentiment === s
              return (
                <button key={s || 'none'} type="button"
                  onClick={() => setForm(f => ({ ...f, sentiment: s }))}
                  style={{
                    fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 9999,
                    border: `1.5px solid ${active ? accent : 'rgba(0,0,0,0.12)'}`,
                    background: active ? `${accent}15` : 'transparent',
                    color: active ? accent : '#7a96aa',
                    cursor: 'pointer', fontFamily: 'var(--font-display)', textTransform: 'capitalize',
                    transition: 'all 0.15s',
                  }}
                >
                  {s ? `${SENT_EMOJI[s]} ${s}` : 'None'}
                </button>
              )
            })}
          </div>
        </div>

        {/* Comment */}
        <div>
          <label style={L}>Comment</label>
          <textarea className="input-glass" rows={3} value={form.comment}
            onChange={e => setForm(f => ({ ...f, comment: e.target.value }))}
            placeholder="Student's comment…"
            style={{ resize: 'none', fontSize: 13 }}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid rgba(0,0,0,0.07)', paddingTop: 14 }}>
          <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || form.rating === 0}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

/* ─── Admin: Filter bar ────────────────────────────────────────────────────── */

function AdminFilterBar({ mealFilter, setMealFilter, sentimentFilter, setSentimentFilter, dateFilter, setDateFilter, onClearAll }) {
  const hasFilters = mealFilter || sentimentFilter || dateFilter
  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* Meal row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '6px 0' }}>
        <span style={labelStyle}>Meal</span>
        <FilterPill label="All" active={!mealFilter} onClick={() => setMealFilter('')} accent="#1d6fce" />
        {MEALS.map(m => (
          <FilterPill key={m} label={m.charAt(0).toUpperCase() + m.slice(1)}
            active={mealFilter === m} onClick={() => setMealFilter(mealFilter === m ? '' : m)}
            accent={MEAL_ACCENTS[m]} />
        ))}
      </div>

      <div style={{ height: 1, background: 'rgba(0,0,0,0.05)', margin: '2px 0' }} />

      {/* Sentiment + date row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '6px 0' }}>
        <span style={labelStyle}>Sentiment</span>
        <FilterPill label="All" active={!sentimentFilter} onClick={() => setSentimentFilter('')} accent="#1d6fce" />
        {SENTIMENTS.map(s => (
          <FilterPill key={s} label={`${SENT_EMOJI[s]} ${s.charAt(0).toUpperCase() + s.slice(1)}`}
            active={sentimentFilter === s} onClick={() => setSentimentFilter(sentimentFilter === s ? '' : s)}
            accent={SENT_ACCENTS[s]} />
        ))}
        {/* Date pushed right */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, paddingLeft: 12, borderLeft: '1px solid rgba(0,0,0,0.08)' }}>
          <span style={{ ...labelStyle, minWidth: 'unset' }}>Date</span>
          <div style={{ width: 170 }}>
            <DatePicker value={dateFilter} onChange={setDateFilter} placeholder="Pick a date" />
          </div>
          {dateFilter && (
            <button type="button" onClick={() => setDateFilter('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ab6ca', display: 'flex', padding: 2, flexShrink: 0 }}>
              <XIcon size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Active filter chips */}
      {hasFilters && (
        <>
          <div style={{ height: 1, background: 'rgba(0,0,0,0.05)', margin: '4px 0' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 0', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, color: '#4a6075' }}>Active filters:</span>
              {mealFilter && (
                <ActiveTag label={mealFilter} color={MEAL_ACCENTS[mealFilter]} onRemove={() => setMealFilter('')} />
              )}
              {sentimentFilter && (
                <ActiveTag label={`${SENT_EMOJI[sentimentFilter]} ${sentimentFilter}`} color={SENT_ACCENTS[sentimentFilter]} onRemove={() => setSentimentFilter('')} />
              )}
              {dateFilter && (
                <ActiveTag label={dateFilter} color="#1d6fce" onRemove={() => setDateFilter('')} />
              )}
            </div>
            <button type="button" onClick={onClearAll}
              style={{ fontSize: 12, fontWeight: 600, color: '#4a6075', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-display)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
              Clear all
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/* ─── Admin: Rich table row (comment expand) ───────────────────────────────── */

function CommentCell({ comment }) {
  const [expanded, setExpanded] = useState(false)
  if (!comment) return <span style={{ color: '#c0d0dc', fontSize: 12 }}>—</span>
  const isLong = comment.length > 48
  return (
    <div style={{ maxWidth: 200 }}>
      <span style={{ fontSize: 12, color: '#4a6075', fontStyle: 'italic' }}>
        "{isLong && !expanded ? comment.slice(0, 48) + '…' : comment}"
      </span>
      {isLong && (
        <button type="button" onClick={() => setExpanded(v => !v)}
          style={{ marginLeft: 4, fontSize: 11, color: '#1d6fce', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-display)', fontWeight: 600, padding: 0 }}>
          {expanded ? 'less' : 'more'}
        </button>
      )}
    </div>
  )
}

/* ─── Student sub-components (unchanged) ───────────────────────────────────── */

const MEAL_ICONS = {
  breakfast: () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v2M4.93 4.93l1.41 1.41M2 12h2M20 12h2M18.66 4.93l-1.41 1.41"/><path d="M6 16a6 6 0 0 1 12 0"/><path d="M3 19h18"/></svg>,
  lunch:     () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>,
  snacks:    () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>,
  dinner:    () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
}

function MealRatingModal({ mealType, onClose, onDone }) {
  const today = istToday()
  const { data: menuData, loading: menuLoading } = useApi('/menus/today', { mealType })
  const { success, error: err } = useToast()

  const [ratings, setRatings] = useState({})
  const [saving, setSaving]   = useState(false)

  const menus  = menuData?.data || []
  const dishes = menus.flatMap(m => m.dishes || []).filter(d => d.dishId)

  const setRating = (dishId, k, v) =>
    setRatings(prev => ({ ...prev, [dishId]: { rating: 0, comment: '', sentiment: '', ...prev[dishId], [k]: v } }))

  const handleSubmit = async () => {
    const toSubmit = dishes.filter(d => (ratings[d.dishId]?.rating || 0) > 0)
    if (toSubmit.length === 0) { err('Rate at least one dish'); return }
    setSaving(true)
    let submitted = 0
    for (const d of toSubmit) {
      const r = ratings[d.dishId]
      try {
        await api('/ratings', {
          method: 'POST',
          body: JSON.stringify({ date: today, mealType, dishId: d.dishId, rating: r.rating, comment: r.comment || undefined, sentiment: r.sentiment || undefined }),
        })
        submitted++
      } catch (e) {
        if (e.message?.includes('already rated')) continue
        err(`${d.name}: ${e.message}`)
      }
    }
    setSaving(false)
    if (submitted > 0) { success(`${submitted} rating${submitted > 1 ? 's' : ''} submitted!`); onDone() }
    onClose()
  }

  const accent   = MEAL_ACCENTS[mealType] || '#1d6fce'
  const gradient = MEAL_GRADIENTS[mealType]
  const Icon     = MEAL_ICONS[mealType] || MEAL_ICONS.lunch
  const hasAnyRating = dishes.some(d => (ratings[d.dishId]?.rating || 0) > 0)

  return (
    <Modal title="" onClose={onClose} maxWidth={520}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22, marginTop: -4 }}>
        <div style={{ width: 46, height: 46, borderRadius: 14, background: gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: `0 6px 18px ${accent}40`, flexShrink: 0 }}>
          <Icon />
        </div>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: '#0d1b2a', letterSpacing: '-0.01em', margin: 0 }}>
            Rate {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
          </h2>
          <p style={{ fontSize: 12.5, color: '#6a8090', margin: '2px 0 0' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}
          </p>
        </div>
      </div>

      {menuLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {[1,2,3].map(i => <div key={i} style={{ height: 90, borderRadius: 14, background: 'rgba(0,0,0,0.05)', animation: 'pulse 1.6s ease-in-out infinite' }} />)}
        </div>
      ) : dishes.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '32px 0', color: '#7a96aa' }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
            <StarIcon size={24} style={{ color: 'rgba(0,0,0,0.2)' }} />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14, marginBottom: 4 }}>No menu for this meal</div>
          <div style={{ fontSize: 12.5 }}>Today's {mealType} menu hasn't been published yet.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {dishes.map(d => {
            const r = ratings[d.dishId] || { rating: 0, comment: '', sentiment: '' }
            const isRated = r.rating > 0
            return (
              <div key={d.dishId} style={{
                borderRadius: 14,
                border: `1.5px solid ${isRated ? accent + '40' : 'rgba(0,0,0,0.08)'}`,
                background: isRated ? `${accent}08` : 'rgba(255,255,255,0.7)',
                padding: '14px 16px', transition: 'all 0.18s',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: d.isVeg ? '#059669' : '#ef4444', flexShrink: 0 }} />
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: '#0d1b2a', flex: 1 }}>{d.name}</span>
                  {d.category && <span style={{ fontSize: 10.5, color: '#9ab6ca', fontFamily: 'var(--font-display)', textTransform: 'capitalize', background: 'rgba(0,0,0,0.06)', borderRadius: 5, padding: '2px 7px' }}>{d.category}</span>}
                </div>
                <StarRater value={r.rating} onChange={v => setRating(d.dishId, 'rating', v)} size={24} />
                {isRated && (
                  <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {SENTIMENTS.map(s => (
                        <button key={s} type="button"
                          onClick={() => setRating(d.dishId, 'sentiment', r.sentiment === s ? '' : s)}
                          style={{
                            fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 9999,
                            border: `1.5px solid ${r.sentiment === s ? accent : 'rgba(0,0,0,0.12)'}`,
                            background: r.sentiment === s ? `${accent}15` : 'transparent',
                            color: r.sentiment === s ? accent : '#7a96aa',
                            cursor: 'pointer', fontFamily: 'var(--font-display)', textTransform: 'capitalize',
                            transition: 'all 0.15s',
                          }}
                        >{s}</button>
                      ))}
                    </div>
                    <textarea className="input-glass" rows={2} value={r.comment}
                      onChange={e => setRating(d.dishId, 'comment', e.target.value)}
                      placeholder="Add a comment… (optional)"
                      style={{ resize: 'none', fontSize: 13 }}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', borderTop: '1px solid rgba(0,0,0,0.08)', paddingTop: 16 }}>
        <button type="button" className="btn btn-glass" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" disabled={saving || !hasAnyRating} onClick={handleSubmit} style={{ minWidth: 130 }}>
          {saving ? 'Submitting…' : `Submit${hasAnyRating ? ` (${dishes.filter(d => (ratings[d.dishId]?.rating || 0) > 0).length})` : ''}`}
        </button>
      </div>
    </Modal>
  )
}

function TodayMealsStrip({ onRateMeal }) {
  const todayStr = istToday()
  const { data, loading }  = useApi('/menus/today')
  const { data: scanData } = useApi('/qr-scans/mine', { date: todayStr })

  const menus        = data?.data || []
  const scannedMeals = new Set((scanData?.data || []).map(s => s.mealType))
  const byMeal = {}
  menus.forEach(m => { byMeal[m.mealType] = m })

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14, marginBottom: 24 }}>
      {MEALS.map(meal => {
        const menu      = byMeal[meal]
        const dishes    = menu?.dishes || []
        const isScanned = scannedMeals.has(meal)
        const canRate   = !!menu && isScanned
        const Icon      = MEAL_ICONS[meal] || MEAL_ICONS.lunch
        const accent    = MEAL_ACCENTS[meal]
        const gradient  = MEAL_GRADIENTS[meal]
        return (
          <div key={meal} className="glass" style={{ borderRadius: 18, overflow: 'hidden', border: `1px solid ${menu ? accent + '25' : 'rgba(0,0,0,0.07)'}`, opacity: menu ? 1 : 0.6 }}>
            <div style={{ background: gradient, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ color: '#fff', opacity: 0.92 }}><Icon /></div>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, color: '#fff', textTransform: 'capitalize' }}>{meal}</span>
              {dishes.length > 0 && <span style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.25)', borderRadius: 9999, padding: '2px 8px', fontSize: 11, fontWeight: 700, color: '#fff' }}>{dishes.length}</span>}
            </div>
            <div style={{ padding: '12px 14px' }}>
              {loading ? (
                <div style={{ height: 40, borderRadius: 8, background: 'rgba(0,0,0,0.05)', animation: 'pulse 1.6s infinite' }} />
              ) : !menu ? (
                <p style={{ fontSize: 12, color: '#9ab6ca', margin: '0 0 12px', fontStyle: 'italic' }}>Menu not published</p>
              ) : (
                <div style={{ marginBottom: 12 }}>
                  {dishes.slice(0, 3).map((d, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <span style={{ width: 5, height: 5, borderRadius: '50%', background: d.isVeg ? '#059669' : '#ef4444', flexShrink: 0 }} />
                      <span style={{ fontSize: 12.5, color: '#1a3347', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
                    </div>
                  ))}
                  {dishes.length > 3 && <span style={{ fontSize: 11, color: '#9ab6ca' }}>+{dishes.length - 3} more</span>}
                </div>
              )}
              <button className="btn btn-primary btn-sm"
                style={{ width: '100%', background: canRate ? gradient : undefined, border: 'none', fontSize: 12, gap: 5, opacity: canRate ? 1 : 0.45, cursor: canRate ? 'pointer' : 'not-allowed' }}
                disabled={!canRate}
                onClick={() => canRate && onRateMeal(meal)}
                title={!menu ? 'Menu not published' : !isScanned ? 'QR must be scanned for this meal before rating' : undefined}
              >
                <StarIcon size={12} style={{ fill: 'currentColor' }} />
                {!menu ? 'Not available' : !isScanned ? 'Scan QR first' : 'Rate this meal'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function MyRatingHistory() {
  const [page, setPage] = useState(1)
  const { data, loading } = useApi('/ratings/mine', { page, limit: 15 })
  const items = data?.data || []
  const meta  = data?.meta

  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      <div style={{ padding: '16px 20px', background: 'linear-gradient(90deg, rgba(217,119,6,0.1) 0%, rgba(251,191,36,0.07) 100%)', borderBottom: '1px solid rgba(255,255,255,0.5)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#f59e0b,#d97706)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 4px 12px rgba(217,119,6,0.35)' }}>
          <StarIcon size={16} style={{ fill: '#fff', color: '#fff' }} />
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>My ratings</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 1 }}>All feedback you've submitted</div>
        </div>
        {meta && (
          <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700, background: 'rgba(217,119,6,0.1)', border: '1px solid rgba(217,119,6,0.2)', color: '#d97706', borderRadius: 9999, padding: '3px 10px' }}>
            {meta.total} total
          </span>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[1,2,3,4].map(i => <div key={i} style={{ height: 64, borderRadius: 12, background: 'rgba(0,0,0,0.05)', animation: 'pulse 1.6s ease-in-out infinite' }} />)}
        </div>
      ) : items.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 20px', gap: 12 }}>
          <div style={{ width: 54, height: 54, borderRadius: 14, background: 'rgba(217,119,6,0.1)', border: '1.5px dashed rgba(217,119,6,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <StarIcon size={22} style={{ color: '#d97706', fill: 'none' }} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14, color: 'var(--text-secondary)' }}>No ratings yet</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-hint)', marginTop: 4 }}>After your QR is scanned at a meal, you can rate the dishes.</div>
          </div>
        </div>
      ) : (
        <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((r, i) => {
            const accent  = MEAL_ACCENTS[r.mealType] || '#1d6fce'
            const dateStr = new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })
            return (
              <div key={r.id || i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 12, background: 'rgba(255,255,255,0.55)', border: '1px solid rgba(0,0,0,0.06)', transition: 'background 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.78)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.55)'}
              >
                <div style={{ width: 36, height: 36, borderRadius: 10, background: MEAL_GRADIENTS[r.mealType] || 'linear-gradient(135deg,#4facfe,#1d6fce)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: '#fff', fontFamily: 'var(--font-display)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {(r.mealType || '?')[0].toUpperCase()}
                  </span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13.5, color: '#0d1b2a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.dishName || 'Unknown dish'}
                    </span>
                    <span className={`badge badge-${MEAL_BADGE[r.mealType] || 'blue'}`} style={{ textTransform: 'capitalize', fontSize: 10.5 }}>{r.mealType}</span>
                    {r.sentiment && <span className={`badge badge-${SENT_COLORS[r.sentiment] || 'blue'}`} style={{ fontSize: 10.5 }}>{r.sentiment}</span>}
                  </div>
                  {r.comment && <div style={{ fontSize: 12, color: '#5a7890', fontStyle: 'italic', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>"{r.comment}"</div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
                  <Stars value={r.rating} />
                  <span style={{ fontSize: 11, color: '#9ab6ca', fontFamily: 'var(--font-display)' }}>{dateStr}</span>
                </div>
              </div>
            )
          })}
          {meta && meta.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '12px 0 4px' }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="btn btn-glass btn-sm">← Prev</button>
              <span style={{ fontSize: 12, color: '#7a96aa', fontFamily: 'var(--font-display)' }}>Page {page} / {meta.pages}</span>
              <button onClick={() => setPage(p => Math.min(meta.pages, p + 1))} disabled={page >= meta.pages} className="btn btn-glass btn-sm">Next →</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ─── Main page ─────────────────────────────────────────────────────────────── */

export default function RatingsPage() {
  const { user }  = useAuth()
  const { success, error: err } = useToast()
  const isAdmin   = user?.role === 'admin' || user?.role === 'staff'
  const isStudent = user?.role === 'student'

  // Shared state
  const [ratingMeal, setRatingMeal] = useState(null)
  const [historyKey, setHistoryKey] = useState(0)

  // Admin state
  const [page, setPage]               = useState(1)
  const [mealFilter, setMealFilter]   = useState('')
  const [sentFilter, setSentFilter]   = useState('')
  const [dateFilter, setDateFilter]   = useState('')
  const [editTarget, setEditTarget]   = useState(null)   // rating object to edit

  // Admin: filtered list
  const { data, loading, reload } = useApi(isAdmin ? '/ratings' : null, isAdmin ? {
    page, limit: 20,
    ...(mealFilter  ? { mealType:  mealFilter }  : {}),
    ...(sentFilter  ? { sentiment: sentFilter }  : {}),
    ...(dateFilter  ? { date:      dateFilter }  : {}),
  } : {})

  // Admin: global stats (unfiltered — for summary cards + leaderboard)
  const { data: allStats, loading: statsLoading } = useApi(isAdmin ? '/ratings/stats' : null, {})

  const ratings    = data?.data  || []
  const meta       = data?.meta
  const statsArr   = allStats    || []

  const handleDelete = async (id) => {
    if (!confirm('Delete this rating?')) return
    try { await api(`/ratings/${id}`, { method: 'DELETE' }); success('Deleted'); reload() }
    catch (e) { err(e.message) }
  }

  const handleClearFilters = () => { setMealFilter(''); setSentFilter(''); setDateFilter(''); setPage(1) }

  // Reset page when filters change
  const setMeal = (v) => { setMealFilter(v); setPage(1) }
  const setSent = (v) => { setSentFilter(v); setPage(1) }
  const setDate = (v) => { setDateFilter(v); setPage(1) }

  const adminCols = [
    {
      key: 'dishName',
      label: 'Dish',
      render: (v, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 140 }}>
          <div style={{ flexShrink: 0, width: 7, height: 7, borderRadius: '50%', background: 'rgba(0,0,0,0.15)' }} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13, color: '#0d1b2a' }}>
            {v || <span style={{ color: '#9ab6ca', fontWeight: 400 }}>—</span>}
          </span>
        </div>
      ),
    },
    {
      key: 'mealType',
      label: 'Meal',
      render: v => <span className={`badge badge-${MEAL_BADGE[v] || 'blue'}`} style={{ textTransform: 'capitalize' }}>{v}</span>,
    },
    {
      key: 'rating',
      label: 'Rating',
      render: v => <Stars value={v} />,
    },
    {
      key: 'sentiment',
      label: 'Sentiment',
      render: v => v
        ? (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 11.5, fontWeight: 600,
            color: SENT_ACCENTS[v], background: `${SENT_ACCENTS[v]}12`,
            border: `1px solid ${SENT_ACCENTS[v]}30`, borderRadius: 9999,
            padding: '3px 9px',
          }}>
            {SENT_EMOJI[v]} {v}
          </span>
        )
        : <span style={{ color: '#c0d0dc', fontSize: 12 }}>—</span>,
    },
    {
      key: 'comment',
      label: 'Comment',
      render: v => <CommentCell comment={v} />,
    },
    {
      key: 'date',
      label: 'Date',
      render: v => (
        <span style={{ fontSize: 12, color: '#5a7890', whiteSpace: 'nowrap', fontFamily: 'var(--font-display)' }}>
          {new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' })}
        </span>
      ),
    },
    {
      key: 'studentId',
      label: 'Student',
      render: v => (
        <span style={{
          fontSize: 11.5, color: '#7a96aa', fontFamily: 'var(--font-display)',
          background: 'rgba(0,0,0,0.05)', borderRadius: 6, padding: '2px 7px',
          letterSpacing: '0.04em',
        }}>
          …{String(v).slice(-6)}
        </span>
      ),
    },
    {
      key: 'id',
      label: '',
      render: (id, row) => (
        <div style={{ display: 'flex', gap: 5 }}>
          <button className="btn btn-glass btn-sm btn-icon" onClick={() => setEditTarget(row)} title="Edit">
            <EditIcon size={12} />
          </button>
          <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(id)} title="Delete">
            <TrashIcon size={12} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Ratings"
        subtitle={isStudent ? 'Rate meals after your QR is scanned — view your history below' : 'Student dish feedback and analytics'}
      />

      {/* ── Admin view ──────────────────────────────────────────────── */}
      {isAdmin && (
        <>
          <AdminSummaryCards allStats={statsArr} listMeta={meta} loading={statsLoading} />
          <DishLeaderboard allStats={statsArr} loading={statsLoading} />
          <AdminFilterBar
            mealFilter={mealFilter}     setMealFilter={setMeal}
            sentimentFilter={sentFilter} setSentimentFilter={setSent}
            dateFilter={dateFilter}      setDateFilter={setDate}
            onClearAll={handleClearFilters}
          />
          <TableCard columns={adminCols} data={ratings} loading={loading} meta={meta} onPageChange={setPage} emptyMsg="No ratings match your filters" />
        </>
      )}

      {/* ── Student view ─────────────────────────────────────────────── */}
      {isStudent && (
        <>
          <div style={{ marginBottom: 8 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: '#0d1b2a', marginBottom: 4 }}>Today's meals</h3>
            <p style={{ fontSize: 12.5, color: '#6a8090' }}>Tap a meal to rate the dishes served</p>
          </div>
          <TodayMealsStrip onRateMeal={setRatingMeal} />
          <MyRatingHistory key={historyKey} />
        </>
      )}

      {/* ── Modals ────────────────────────────────────────────────────── */}
      {ratingMeal && (
        <MealRatingModal
          mealType={ratingMeal}
          onClose={() => setRatingMeal(null)}
          onDone={() => setHistoryKey(k => k + 1)}
        />
      )}

      {editTarget && (
        <EditRatingModal
          rating={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={reload}
        />
      )}
    </div>
  )
}