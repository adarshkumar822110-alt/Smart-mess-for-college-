export default function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-center justify-between" style={{ marginBottom: 24 }}>
      <div>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 26,
          fontWeight: 700,
          color: '#0d1b2a',
          letterSpacing: '-0.02em',
          lineHeight: 1.1,
        }}>{title}</h1>
        {subtitle && (
          <p style={{ color: '#4a6075', fontSize: 14, marginTop: 4 }}>{subtitle}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
