export default function StatCard({ label, value, sub, icon: Icon, color = 'var(--accent)', trend }) {
  return (
    <div style={S.card}>
      <div style={S.top}>
        <div style={{ ...S.iconWrap, background: `${color}18`, border: `1px solid ${color}28` }}>
          <Icon size={16} color={color} />
        </div>
        {trend !== undefined && (
          <span style={{ ...S.trend, color: trend >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div style={{ ...S.value, color }}>{value}</div>
      <div style={S.label}>{label}</div>
      {sub && <div style={S.sub}>{sub}</div>}
    </div>
  )
}

const S = {
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)',
    padding: '18px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    animation: 'fadeIn 0.4s ease both',
  },
  top: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trend: {
    fontSize: 11,
    fontFamily: 'var(--font-mono)',
    fontWeight: 700,
  },
  value: {
    fontFamily: 'var(--font-display)',
    fontSize: 28,
    fontWeight: 800,
    lineHeight: 1,
  },
  label: {
    fontSize: 12,
    color: 'var(--text-secondary)',
    fontWeight: 500,
  },
  sub: {
    fontSize: 11,
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-mono)',
  },
}
