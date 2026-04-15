import { useState } from 'react'
import { SearchIcon, ChevronIcon } from './icons'

export default function TableCard({ columns, data, loading, emptyMsg = 'No data', meta, onPageChange, searchable, onSearch }) {
  const [q, setQ] = useState('')

  const handleSearch = (v) => {
    setQ(v)
    onSearch?.(v)
  }

  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
      {searchable && (
        <div style={{
          padding: '12px 14px',
          borderBottom: '1.5px solid rgba(0,0,0,0.06)',
          background: 'rgba(0,0,0,0.02)',
        }}>
          <div style={{ position: 'relative', maxWidth: 300 }}>
            <SearchIcon size={14} style={{
              position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)',
              color: '#7a96aa', pointerEvents: 'none',
            }} />
            <input
              className="input-glass"
              placeholder="Search…"
              value={q}
              onChange={e => handleSearch(e.target.value)}
              style={{ paddingLeft: 34, fontSize: 13 }}
            />
          </div>
        </div>
      )}

      <div style={{ overflowX: 'auto' }}>
        {loading ? (
          <LoadingSkeleton rows={5} cols={columns.length} />
        ) : data.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '52px 24px',
            color: '#7a96aa', fontFamily: 'var(--font-display)', fontSize: 14,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
          }}>
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5">
              <path d="M3 6h18M3 12h18M3 18h18" />
            </svg>
            {emptyMsg}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>{columns.map(col => <th key={col.key}>{col.label}</th>)}</tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={row.id || row._id || i}>
                  {columns.map(col => (
                    <td key={col.key}>
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {meta && meta.pages > 1 && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 16px',
          borderTop: '1.5px solid rgba(0,0,0,0.06)',
          background: 'rgba(0,0,0,0.02)',
        }}>
          <span style={{ fontSize: 12, color: '#6a8090', fontFamily: 'var(--font-display)' }}>
            <strong style={{ color: '#2a3f55' }}>{meta.total}</strong> records · page{' '}
            <strong style={{ color: '#2a3f55' }}>{meta.page}</strong> of {meta.pages}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              className="btn btn-glass btn-sm"
              disabled={!meta.hasPrev}
              onClick={() => onPageChange?.(meta.page - 1)}
              style={{ padding: '5px 10px' }}
            >
              <ChevronIcon size={14} style={{ transform: 'rotate(90deg)' }} />
            </button>
            <button
              className="btn btn-glass btn-sm"
              disabled={!meta.hasNext}
              onClick={() => onPageChange?.(meta.page + 1)}
              style={{ padding: '5px 10px' }}
            >
              <ChevronIcon size={14} style={{ transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const SKELETON_WIDTHS = [55, 80, 65, 90, 70, 75, 60, 85]

function LoadingSkeleton({ rows, cols }) {
  return (
    <>
      <style>{`
        @keyframes shimmer {
          0%   { opacity: 0.5; }
          50%  { opacity: 1; }
          100% { opacity: 0.5; }
        }
      `}</style>
      <table className="data-table">
        <thead><tr>{Array.from({ length: cols }).map((_, i) => <th key={i}>&nbsp;</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}>
                  <div style={{
                    height: 13,
                    width: `${SKELETON_WIDTHS[(r * cols + c) % SKELETON_WIDTHS.length]}%`,
                    borderRadius: 6,
                    background: 'rgba(0,0,0,0.07)',
                    animation: `shimmer 1.6s ease-in-out ${(r * 0.1 + c * 0.05).toFixed(2)}s infinite`,
                  }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

