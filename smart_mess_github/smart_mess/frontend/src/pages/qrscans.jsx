import { useState } from 'react'
import { useApi } from '../hooks/api'
import PageHeader from '../components/header'
import DatePicker from '../components/datepicker'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, PieChart, Pie,
} from 'recharts'
import { XIcon } from '../components/icons'

// IST-safe today string — avoids UTC midnight shift on Vercel (UTC server)
const istToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })

const MEALS = ['breakfast', 'lunch', 'snacks', 'dinner']

const MEAL_META = {
  breakfast: { color: '#d97706', bg: '#fef3c7', border: '#fcd34d', label: 'Breakfast', emoji: '🌅' },
  lunch:     { color: '#1d6fce', bg: '#eff6ff', border: '#93c5fd', label: 'Lunch',     emoji: '☀️'  },
  snacks:    { color: '#059669', bg: '#ecfdf5', border: '#6ee7b7', label: 'Snacks',    emoji: '🍎'  },
  dinner:    { color: '#7c3aed', bg: '#f5f3ff', border: '#c4b5fd', label: 'Dinner',    emoji: '🌙'  },
}

// ─── Tooltips ─────────────────────────────────────────────────────────────────

function SlotTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 13px', fontSize: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}>
      <div style={{ color: '#64748b', marginBottom: 3, fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 600 }}>Slot {label}</div>
      <div style={{ color: '#0d1b2a', fontWeight: 700 }}>{payload[0].value} scans</div>
    </div>
  )
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, emoji, accent, active, onClick, total }) {
  const pct = (total && value) ? Math.round((value / total) * 100) : null
  const barW = pct ?? 0

  return (
    <div
      onClick={onClick}
      style={{
        borderRadius: 'var(--radius-sm)',
        background: active ? accent : 'rgba(255,255,255,0.7)',
        border: `1.5px solid ${active ? accent : 'rgba(0,0,0,0.06)'}`,
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.22s cubic-bezier(0.4,0,0.2,1)',
        boxShadow: active
          ? `0 10px 32px ${accent}45`
          : '0 2px 8px rgba(0,0,0,0.06)',
        overflow: 'hidden',
        position: 'relative',
      }}
      onMouseEnter={e => { if (onClick) e.currentTarget.style.transform = 'translateY(-3px)' }}
      onMouseLeave={e => { e.currentTarget.style.transform = '' }}
    >
      {/* Shine overlay on active */}
      {active && (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, transparent 60%)', pointerEvents: 'none' }} />
      )}

      <div style={{ padding: '16px 18px 14px', position: 'relative' }}>
        {/* Label */}
        <div style={{ fontSize: 10.5, fontWeight: 700, color: active ? 'rgba(255,255,255,0.75)' : '#8aa5b8', fontFamily: 'var(--font-display)', letterSpacing: '0.09em', textTransform: 'uppercase', marginBottom: 10 }}>
          {label}
        </div>

        {/* Value + pct side by side */}
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 6 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 800, color: active ? '#fff' : '#0d1b2a', lineHeight: 1, letterSpacing: '-0.04em' }}>
            {value ?? '\u2014'}
          </div>
          {pct !== null && (
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, color: active ? 'rgba(255,255,255,0.85)' : accent, lineHeight: 1, marginBottom: 3 }}>
              {pct}%
            </div>
          )}
        </div>

        {/* Sub */}
        {sub && (
          <div style={{ fontSize: 11.5, color: active ? 'rgba(255,255,255,0.65)' : '#9ab6ca', fontWeight: 500, marginBottom: pct !== null ? 12 : 0 }}>
            {sub}
          </div>
        )}

        {/* Progress bar */}
        {pct !== null && (
          <div style={{ height: 3, borderRadius: 9999, background: active ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.07)', overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${barW}%`, borderRadius: 9999,
              background: active ? 'rgba(255,255,255,0.7)' : accent,
              transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1)',
            }} />
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionLabel({ children }) {
  return (
    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: '#0d1b2a', marginBottom: 4 }}>{children}</h3>
  )
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ message }) {
  return (
    <div style={{ height: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5"><path d="M18 20V10M12 20V4M6 20v-6" /></svg>
      <span style={{ fontSize: 13, color: '#9ab6ca' }}>{message}</span>
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function QRScansPage() {
  const today = istToday()
  const [dateFilter, setDate] = useState(today)
  const [mealFilter, setMeal] = useState('')

  // Meal totals (all meals for the date)
  const { data: mealStats, loading: mealLoading } = useApi(
    dateFilter ? '/qr-scans/stats/meals' : null,
    dateFilter ? { date: dateFilter } : {}
  )

  // Slot breakdown (filtered by meal if selected)
  const { data: slotData, loading: slotLoading } = useApi(
    dateFilter ? '/qr-scans/stats/slots' : null,
    dateFilter ? { date: dateFilter, ...(mealFilter ? { mealType: mealFilter } : {}) } : {}
  )

  // Build per-meal counts map
  const mealCounts = {}
  ;(mealStats || []).forEach(m => { mealCounts[m.mealType] = m.count })
  const totalScans = Object.values(mealCounts).reduce((a, b) => a + b, 0)
  const activeMeals = MEALS.filter(m => mealCounts[m] > 0).length

  // Slot chart data — always show all 6 slots
  const slotChartData = [1, 2, 3, 4, 5, 6].map(n => ({
    slot: `S${n}`,
    count: (slotData || []).find(x => x.slotIn === n)?.count || 0,
  }))
  const hasSlotData = slotChartData.some(s => s.count > 0)

  const pieData = MEALS.filter(m => mealCounts[m] > 0).map(m => ({
    name: MEAL_META[m].label,
    value: mealCounts[m],
    color: MEAL_META[m].color,
  }))

  const activeMealMeta = MEAL_META[mealFilter]

  return (
    <div className="page-enter">
      <PageHeader
        title="QR Scans"
        subtitle={
          dateFilter === today
            ? "Today's meal attendance"
            : `Attendance — ${new Date(dateFilter + 'T12:00:00+05:30').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}`
        }
      />

      {/* ── Date filter ───────────────────────────────────────────── */}
      <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '12px 14px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: '#9ab6ca', fontFamily: 'var(--font-display)', letterSpacing: '0.08em', textTransform: 'uppercase', flexShrink: 0 }}>Date</span>
        <div style={{ width: 180 }}>
          <DatePicker value={dateFilter} onChange={v => setDate(v)} placeholder="Pick a date" />
        </div>
        {dateFilter !== today && (
          <button type="button" onClick={() => setDate(today)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#1d6fce', background: 'rgba(29,111,206,0.08)', border: '1px solid rgba(29,111,206,0.2)', borderRadius: 9999, padding: '4px 11px', cursor: 'pointer', fontFamily: 'var(--font-display)' }}>
            ↩ Today
          </button>
        )}
        {mealFilter && (
          <>
            <div style={{ marginLeft: 'auto', width: 1, height: 18, background: 'rgba(0,0,0,0.1)' }} />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: activeMealMeta?.color, background: `${activeMealMeta?.color}12`, border: `1px solid ${activeMealMeta?.color}35`, borderRadius: 9999, padding: '3px 10px', fontFamily: 'var(--font-display)' }}>
              {activeMealMeta?.emoji} {activeMealMeta?.label}
              <button type="button" onClick={() => setMeal('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', display: 'flex', padding: 0, lineHeight: 1 }}>
                <XIcon size={10} />
              </button>
            </span>
          </>
        )}
      </div>

      {/* ── Stat cards ────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12, marginBottom: 16 }}>
        <StatCard
          label="Total Scans"
          value={mealLoading ? '…' : totalScans}
          sub={`${activeMeals} meal${activeMeals !== 1 ? 's' : ''} served`}
          emoji="📊"
          accent="#1d6fce"
        />
        {MEALS.map(m => (
          <StatCard
            key={m}
            label={MEAL_META[m].label}
            value={mealLoading ? '…' : (mealCounts[m] ?? 0)}
            sub="unique scans"
            emoji={MEAL_META[m].emoji}
            accent={MEAL_META[m].color}
            active={mealFilter === m}
            onClick={() => setMeal(mealFilter === m ? '' : m)}
            total={totalScans}
          />
        ))}
      </div>

      {/* ── Charts row ────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 14, marginBottom: 16 }}>

        {/* Slot distribution bar chart */}
        <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '18px 20px' }}>
          <div style={{ marginBottom: 14 }}>
            <SectionLabel>
              Slot distribution
              {mealFilter ? ` — ${MEAL_META[mealFilter].emoji} ${MEAL_META[mealFilter].label}` : ' — All meals'}
            </SectionLabel>
            <p style={{ fontSize: 11.5, color: '#7a96aa' }}>
              How scans spread across 30-min entry windows
            </p>
          </div>
          {slotLoading ? (
            <EmptyState message="Loading…" />
          ) : !hasSlotData ? (
            <EmptyState message="No scan data for this selection" />
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={slotChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barCategoryGap="35%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.07)" vertical={false} />
                <XAxis dataKey="slot" tick={{ fill: '#4a6075', fontSize: 12, fontFamily: 'var(--font-display)', fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6a8090', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<SlotTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar dataKey="count" radius={[5, 5, 0, 0]}>
                  {slotChartData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.count === 0 ? 'rgba(0,0,0,0.06)' : (activeMealMeta?.color || '#1d6fce')}
                      fillOpacity={entry.count === 0 ? 1 : 0.85}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Meal breakdown donut */}
        <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '18px 20px' }}>
          <div style={{ marginBottom: 14 }}>
            <SectionLabel>Meal breakdown</SectionLabel>
            <p style={{ fontSize: 11.5, color: '#7a96aa' }}>Distribution by meal type</p>
          </div>
          {mealLoading ? (
            <EmptyState message="Loading…" />
          ) : pieData.length === 0 ? (
            <EmptyState message="No data yet" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%" cy="50%"
                    innerRadius={36} outerRadius={58}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} opacity={mealFilter && entry.name !== MEAL_META[mealFilter]?.label ? 0.3 : 1} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, name) => [`${v} scans`, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 6 }}>
                {pieData.map(d => (
                  <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, color: '#3a5268' }}>{d.name}</span>
                    <span style={{ color: '#0d1b2a', fontWeight: 600 }}>{d.value}</span>
                    <span style={{ color: '#9ab6ca', fontSize: 11 }}>({Math.round(d.value / totalScans * 100)}%)</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}