export default function StatCard({ label, value, sub, Icon, accent = '#4facfe', trend }) {
  return (
    <div className="glass" style={{
      borderRadius: 'var(--radius-md)',
      padding: '20px 22px',
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      position: 'relative',
      overflow: 'hidden',
      transition: 'transform 0.25s cubic-bezier(0.4,0,0.2,1), box-shadow 0.25s cubic-bezier(0.4,0,0.2,1)',
      borderTop: `2.5px solid ${accent}`,
    }}
    onMouseEnter={e => {
      e.currentTarget.style.transform = 'translateY(-3px)'
      e.currentTarget.style.boxShadow = `0 12px 36px rgba(31,38,135,0.15), 0 0 0 1px ${accent}20`
    }}
    onMouseLeave={e => {
      e.currentTarget.style.transform = ''
      e.currentTarget.style.boxShadow = ''
    }}
    >
      {/* Accent glow blob */}
      <div style={{
        position: 'absolute', top: -24, right: -24, width: 90, height: 90,
        borderRadius: '50%', background: accent, opacity: 0.14,
        filter: 'blur(24px)', pointerEvents: 'none',
      }} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontSize: 11, color: '#5a7890',
          fontFamily: 'var(--font-display)', fontWeight: 700,
          letterSpacing: '0.07em', textTransform: 'uppercase',
        }}>
          {label}
        </span>
        {Icon && (
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: `${accent}20`,
            border: `1.5px solid ${accent}35`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: accent,
          }}>
            <Icon size={17} />
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        <span style={{
          fontFamily: 'var(--font-display)',
          fontSize: 34,
          fontWeight: 700,
          color: '#0d1b2a',
          lineHeight: 1,
          letterSpacing: '-0.03em',
        }}>{value ?? '—'}</span>
        {trend !== undefined && (
          <span style={{
            fontSize: 12, fontWeight: 700, marginBottom: 5,
            color: trend >= 0 ? '#10b981' : '#ef4444',
          }}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>

      {sub && <span style={{ fontSize: 12, color: '#6a8090', lineHeight: 1.4 }}>{sub}</span>}
    </div>
  )
}

