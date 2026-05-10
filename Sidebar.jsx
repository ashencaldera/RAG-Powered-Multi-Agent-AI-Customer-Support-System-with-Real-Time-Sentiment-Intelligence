import { NavLink } from 'react-router-dom'
import { MessageSquare, LayoutDashboard, BookOpen, Ticket, Zap } from 'lucide-react'

const NAV = [
  { to: '/',          icon: MessageSquare,  label: 'Chat',       exact: true },
  { to: '/dashboard', icon: LayoutDashboard,label: 'Dashboard' },
  { to: '/tickets',   icon: Ticket,         label: 'Tickets' },
  { to: '/knowledge', icon: BookOpen,        label: 'Knowledge' },
]

export default function Sidebar() {
  return (
    <aside style={S.sidebar}>
      {/* Logo */}
      <div style={S.logo}>
        <div style={S.logoIcon}><Zap size={18} color="#060810" /></div>
        <div>
          <div style={S.logoName}>SupportGPT</div>
          <div style={S.logoSub}>Enterprise</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={S.nav}>
        {NAV.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            style={({ isActive }) => ({ ...S.navItem, ...(isActive ? S.navActive : {}) })}
          >
            {({ isActive }) => (
              <>
                <div style={{ ...S.navIconWrap, ...(isActive ? S.navIconActive : {}) }}>
                  <Icon size={16} />
                </div>
                <span style={S.navLabel}>{label}</span>
                {isActive && <div style={S.activeDot} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Status indicator */}
      <div style={S.statusBar}>
        <div style={S.statusDot} />
        <span style={S.statusText}>AI Online</span>
      </div>
    </aside>
  )
}

const S = {
  sidebar: {
    width: 220,
    minWidth: 220,
    height: '100%',
    background: 'var(--bg-surface)',
    borderRight: '1px solid var(--border)',
    display: 'flex',
    flexDirection: 'column',
    padding: '20px 12px',
    gap: 0,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 32,
    paddingLeft: 4,
  },
  logoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    background: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 0 16px var(--accent-glow)',
  },
  logoName: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 14,
    color: 'var(--text-primary)',
    lineHeight: 1.2,
  },
  logoSub: {
    fontFamily: 'var(--font-mono)',
    fontSize: 9,
    color: 'var(--accent)',
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    flex: 1,
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '9px 12px',
    borderRadius: 'var(--r-md)',
    textDecoration: 'none',
    color: 'var(--text-secondary)',
    transition: 'all var(--t-fast)',
    position: 'relative',
    fontSize: 13.5,
  },
  navActive: {
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
  },
  navIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(255,255,255,0.04)',
    transition: 'all var(--t-fast)',
    flexShrink: 0,
  },
  navIconActive: {
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
  },
  navLabel: {
    fontWeight: 500,
    flex: 1,
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: '50%',
    background: 'var(--accent)',
    boxShadow: '0 0 6px var(--accent)',
  },
  statusBar: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    padding: '10px 12px',
    borderTop: '1px solid var(--border)',
    marginTop: 8,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: 'var(--success)',
    animation: 'pulse-dot 2s ease infinite',
    boxShadow: '0 0 6px var(--success)',
  },
  statusText: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: 'var(--success)',
    letterSpacing: '0.08em',
  },
}
