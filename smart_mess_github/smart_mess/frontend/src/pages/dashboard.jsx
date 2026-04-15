import { useState, useEffect } from 'react'
import { useApi } from '../hooks/api'
import { useAuth } from '../context/auth'
import { api } from '../api/client'
import StatCard from '../components/statcard'
import PageHeader from '../components/header'
import { UsersIcon, DishIcon, StarIcon, CalendarIcon } from '../components/icons'

// IST-safe date helpers
const IST = 'Asia/Kolkata'
const istToday   = ()       => new Date().toLocaleDateString('en-CA', { timeZone: IST })
const istAddDays = (str, n) => {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d + n, 12, 0, 0).toLocaleDateString('en-CA', { timeZone: IST })
}
const istHour = () => parseInt(
  new Date().toLocaleString('en-CA', { timeZone: IST, hour: '2-digit', hour12: false }), 10
)
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell
} from 'recharts'

const MEAL_COLORS = { breakfast: '#d97706', lunch: '#1d6fce', snacks: '#059669', dinner: '#7c3aed' }
const CHART_TICK  = { fill: '#4a6075', fontSize: 11, fontFamily: 'var(--font-display)' }
const GRID_STROKE = 'rgba(0,0,0,0.07)'

/* ─── SVG icons ──────────────────────────────────────────────────────────── */
function SunriseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v2M4.93 4.93l1.41 1.41M2 12h2M20 12h2M18.66 4.93l-1.41 1.41" />
      <path d="M6 16a6 6 0 0 1 12 0" /><path d="M3 19h18" />
    </svg>
  )
}
function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  )
}
function LeafIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  )
}
function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}
function PlateIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 2h18M3 22h18M5 2v4a7 7 0 0 0 14 0V2" />
    </svg>
  )
}
/* ─── Meal metadata ───────────────────────────────────────────────────────── */
const MEAL_META = {
  breakfast: {
    Icon: SunriseIcon, label: 'Breakfast',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    glow: 'rgba(217,119,6,0.18)', accent: '#d97706',
    accentLight: 'rgba(251,191,36,0.1)', accentBorder: 'rgba(217,119,6,0.18)',
  },
  lunch: {
    Icon: SunIcon, label: 'Lunch',
    gradient: 'linear-gradient(135deg, #4facfe 0%, #1d6fce 100%)',
    glow: 'rgba(79,172,254,0.2)', accent: '#1d6fce',
    accentLight: 'rgba(79,172,254,0.1)', accentBorder: 'rgba(29,111,206,0.2)',
  },
  snacks: {
    Icon: LeafIcon, label: 'Snacks',
    gradient: 'linear-gradient(135deg, #43e97b 0%, #059669 100%)',
    glow: 'rgba(5,150,105,0.18)', accent: '#059669',
    accentLight: 'rgba(67,233,123,0.1)', accentBorder: 'rgba(5,150,105,0.2)',
  },
  dinner: {
    Icon: MoonIcon, label: 'Dinner',
    gradient: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
    glow: 'rgba(124,58,237,0.18)', accent: '#7c3aed',
    accentLight: 'rgba(167,139,250,0.1)', accentBorder: 'rgba(124,58,237,0.2)',
  },
}

/* ─── Chart helpers ───────────────────────────────────────────────────────── */
function GlassTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-strong" style={{ padding: '10px 14px', borderRadius: 10, fontSize: 12 }}>
      {label && <div style={{ color: '#4a6075', marginBottom: 6, fontFamily: 'var(--font-display)', fontWeight: 600 }}>{label}</div>}
      {payload.map((p, i) => <div key={i} style={{ color: p.color || '#0d1b2a', fontWeight: 600 }}>{p.name}: {p.value}</div>)}
    </div>
  )
}
function EmptyChart({ message }) {
  return (
    <div style={{ height: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5"><path d="M18 20V10M12 20V4M6 20v-6" /></svg>
      <span style={{ fontSize: 13, color: '#7a96aa' }}>{message}</span>
    </div>
  )
}

/* ─── Weekly chart ───────────────────────────────────────────────────────── */
function WeeklyChart() {
  const [weekData, setWeekData] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const today = istToday()
        const days = Array.from({ length: 7 }, (_, i) => istAddDays(today, i - 6))
        const results = await Promise.all(
          days.map(d => api(`/qr-scans/stats/meals?date=${d}`).catch(() => []))
        )
        setWeekData(days.map((d, i) => ({
          day: new Date(d + 'T12:00:00+05:30').toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' }),
          scans: Array.isArray(results[i]) ? results[i].reduce((s, m) => s + (m.count || 0), 0) : 0,
        })))
      } catch { setWeekData([]) } finally { setLoading(false) }
    }
    load()
  }, [])

  const hasData = weekData.some(d => d.scans > 0)
  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '20px 20px 12px' }}>
      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: '#0d1b2a', marginBottom: 18, letterSpacing: '-0.01em' }}>Weekly attendance</h3>
      {loading ? (
        <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 13, color: '#7a96aa' }}>Loading...</span></div>
      ) : !hasData ? <EmptyChart message="No scan data for this week yet" /> : (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={weekData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d6fce" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#1d6fce" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
            <XAxis dataKey="day" tick={CHART_TICK} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: '#6a8090', fontSize: 10 }} axisLine={false} tickLine={false} />
            <Tooltip content={<GlassTooltip />} />
            <Area type="monotone" dataKey="scans" stroke="#1d6fce" strokeWidth={2} fill="url(#scanGrad)" name="Scans" />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

/* ─── Meal donut ─────────────────────────────────────────────────────────── */
function MealDonut() {
  const [mealData, setMealData] = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const today = istToday()
        const res   = await api(`/qr-scans/stats/meals?date=${today}`).catch(() => [])
        const meals = Array.isArray(res) ? res : []
        setMealData(['breakfast','lunch','snacks','dinner'].map(m => ({
          name: m.charAt(0).toUpperCase() + m.slice(1),
          value: meals.find(r => r.mealType === m)?.count || 0,
          color: MEAL_COLORS[m],
        })).filter(m => m.value > 0))
      } catch { setMealData([]) } finally { setLoading(false) }
    }
    load()
  }, [])

  const total = mealData.reduce((s, m) => s + m.value, 0)
  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '20px' }}>
      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: '#0d1b2a', marginBottom: 18 }}>Today's meal distribution</h3>
      {loading ? (
        <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ fontSize: 13, color: '#7a96aa' }}>Loading...</span></div>
      ) : mealData.length === 0 ? (
        <div style={{ height: 140, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
          <span style={{ fontSize: 12, color: '#7a96aa' }}>No scans today</span>
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={mealData} cx="50%" cy="50%" innerRadius={42} outerRadius={65} paddingAngle={3} dataKey="value">
                {mealData.map((m, i) => <Cell key={i} fill={m.color} />)}
              </Pie>
              <Tooltip content={<GlassTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {mealData.map(m => (
              <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: m.color, flexShrink: 0 }} />
                <span style={{ color: '#3a5268', flex: 1 }}>{m.name}</span>
                <span style={{ color: '#0d1b2a', fontWeight: 600 }}>
                  {m.value}{' '}<span style={{ color: '#7a96aa', fontWeight: 400 }}>({Math.round(m.value / total * 100)}%)</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/* ─── Meal card ──────────────────────────────────────────────────────────── */
function MealCard({ menu }) {
  const [expanded, setExpanded] = useState(false)
  const meta        = MEAL_META[menu.mealType] || MEAL_META.lunch
  const dishes      = menu.dishes || []
  const previewCount = 4
  const hasMore     = dishes.length > previewCount
  const shown       = expanded ? dishes : dishes.slice(0, previewCount)
  const vegCount    = dishes.filter(d => d.isVeg).length
  const nonVeg      = dishes.length - vegCount

  return (
    <div
      className="glass-strong"
      style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', boxShadow: `0 4px 20px ${meta.glow}`, transition: 'transform 0.22s, box-shadow 0.22s', display: 'flex', flexDirection: 'column' }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = `0 12px 32px ${meta.glow}` }}
      onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = `0 4px 20px ${meta.glow}` }}
    >
      {/* Header */}
      <div style={{ background: meta.gradient, padding: '12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(255,255,255,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <meta.Icon />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 13.5, color: '#fff', letterSpacing: '-0.01em' }}>{meta.label}</div>
            <div style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.7)', marginTop: 1 }}>{dishes.length} {dishes.length === 1 ? 'item' : 'items'}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {vegCount > 0 && (
            <span style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.35)', borderRadius: 9999, padding: '2px 7px', fontSize: 10, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 3 }}>
              <span style={{ width: 5, height: 5, borderRadius: 1, background: '#bbf7d0', flexShrink: 0 }} />{vegCount}V
            </span>
          )}
          {nonVeg > 0 && (
            <span style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.35)', borderRadius: 9999, padding: '2px 7px', fontSize: 10, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', gap: 3 }}>
              <span style={{ width: 5, height: 5, borderRadius: 1, background: '#fca5a5', flexShrink: 0 }} />{nonVeg}N
            </span>
          )}
        </div>
      </div>

      {/* Dish list */}
      <div style={{ padding: '10px 12px', flex: 1 }}>
        {dishes.length === 0 ? (
          <div style={{ padding: '14px 0', textAlign: 'center', color: 'var(--text-hint)', fontSize: 12.5 }}>No dishes added yet</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {shown.map((d, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 8px', borderRadius: 7, background: meta.accentLight, border: `1px solid ${meta.accentBorder}`, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <span style={{ width: 6, height: 6, borderRadius: 1.5, flexShrink: 0, background: d.isVeg ? '#10b981' : '#ef4444' }} />
                <span style={{ fontWeight: 500, flex: 1, lineHeight: 1.3 }}>{d.name || 'Unknown dish'}</span>
              </div>
            ))}
          </div>
        )}
        {hasMore && (
          <button
            onClick={() => setExpanded(e => !e)}
            style={{ marginTop: 5, width: '100%', padding: '5px 0', borderRadius: 7, border: `1.5px dashed ${meta.accentBorder}`, background: 'transparent', color: meta.accent, fontSize: 11.5, fontWeight: 600, fontFamily: 'var(--font-display)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d={expanded ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'} /></svg>
            {expanded ? 'Show less' : `+${dishes.length - previewCount} more`}
          </button>
        )}
      </div>
    </div>
  )
}

/* ─── Today menu preview ─────────────────────────────────────────────────── */
function TodayMenuPreview() {
  const { data: menuData, loading: menuLoading } = useApi('/menus/today')

  const menus       = menuData?.data || []
  const mealOrder   = ['breakfast', 'lunch', 'snacks', 'dinner']
  const sorted      = [...menus].sort((a, b) => mealOrder.indexOf(a.mealType) - mealOrder.indexOf(b.mealType))
  const dateStr = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })

  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      {/* Section header */}
      <div style={{ padding: '16px 20px', background: 'linear-gradient(90deg, rgba(79,172,254,0.14) 0%, rgba(67,233,123,0.09) 100%)', borderBottom: '1px solid rgba(255,255,255,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(135deg, var(--aurora-1), var(--accent-teal))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0, boxShadow: '0 4px 14px rgba(79,172,254,0.4)' }}>
            <PlateIcon />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Today's menu</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>{dateStr}</div>
          </div>
        </div>
        {!menuLoading && menus.length > 0 && (
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 11.5, fontWeight: 700, background: 'rgba(79,172,254,0.12)', border: '1px solid rgba(79,172,254,0.3)', color: 'var(--accent-blue)', borderRadius: 9999, padding: '4px 12px' }}>
            {menus.length} meal{menus.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Cards */}
      <div style={{ padding: '18px 20px' }}>
        {menuLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 12 }}>
            {[1,2,3,4].map(i => (
              <div key={i} style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', animation: 'pulse 1.6s ease-in-out infinite' }}>
                <div style={{ height: 52, background: 'rgba(0,0,0,0.08)' }} />
                <div style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.4)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {[70,55,65].map(w => <div key={w} style={{ height: 22, borderRadius: 6, background: 'rgba(0,0,0,0.07)', width: `${w}%` }} />)}
                </div>
              </div>
            ))}
          </div>
        ) : menus.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 0', gap: 14 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(79,172,254,0.1)', border: '1.5px dashed rgba(79,172,254,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(79,172,254,0.5)' }}>
              <PlateIcon />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 14, color: 'var(--text-secondary)' }}>No menu published for today</div>
              <div style={{ fontSize: 12, color: 'var(--text-hint)', marginTop: 5 }}>Check back later or contact your mess manager.</div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 16 }}>
            {sorted.map(menu => (
              <MealCard
                key={menu.id || menu.mealType}
                menu={menu}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Dashboard page ─────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const { user } = useAuth()
  const { data: stats, loading } = useApi(user?.role !== 'student' ? '/stats' : null)
  const isStaff = user?.role !== 'student'

  return (
    <div className="page-enter">
      <PageHeader
        title={`Good ${getGreeting()}, ${user?.name?.split(' ')[0] || user?.username}`}
        subtitle="Here's what's happening in your mess today"
      />

      {isStaff && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14, marginBottom: 28 }}>
          <StatCard label="Total Users"     value={loading ? '...' : stats?.users?.total}               Icon={UsersIcon}    accent="#1d6fce" sub={`${stats?.users?.activeStudents ?? 0} active students`} />
          <StatCard label="Dishes"          value={loading ? '...' : stats?.dishes?.active}             Icon={DishIcon}     accent="#059669" sub={`${stats?.dishes?.total ?? 0} total`} />
          <StatCard label="Week Avg Rating" value={loading ? '...' : stats?.week?.averageRating ?? '-'} Icon={StarIcon}     accent="#7c3aed" sub={`${stats?.week?.ratingsCount ?? 0} ratings this week`} />
          <StatCard label="Pending Menus"   value={loading ? '...' : stats?.pendingMenus}               Icon={CalendarIcon} accent="#dc2626" sub="not yet finalized" />
        </div>
      )}

      {isStaff && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16, marginBottom: 28 }}>
          <WeeklyChart />
          <MealDonut />
        </div>
      )}

      {!isStaff && <TodayMenuPreview />}
    </div>
  )
}

/* ─── Helpers ────────────────────────────────────────────────────────────── */
function getGreeting() {
  const h = istHour()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}