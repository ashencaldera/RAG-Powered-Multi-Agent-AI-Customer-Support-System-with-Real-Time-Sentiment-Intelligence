import { CATEGORY_CONFIG, PRIORITY_CONFIG, STATUS_CONFIG, formatDate } from '../utils/helpers'
import { AlertTriangle, ChevronRight } from 'lucide-react'
import { useState } from 'react'

export default function TicketCard({ ticket, onUpdateStatus, onView }) {
  const [hovering, setHovering] = useState(false)
  const cat = CATEGORY_CONFIG[ticket.category] || CATEGORY_CONFIG.general
  const pri = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.medium
  const sta = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open

  return (
    <div
      style={{ ...S.card, ...(hovering ? S.cardHover : {}) }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onClick={() => onView && onView(ticket)}
    >
      {/* Left strip indicating priority */}
      <div style={{ ...S.strip, background: pri.color }} />

      <div style={S.body}>
        {/* Header row */}
        <div style={S.header}>
          <span style={S.ticketId}>{ticket.ticket_id}</span>
          <div style={S.badges}>
            <span style={{ ...S.badge, color: pri.color, background: pri.bg }}>{pri.label}</span>
            <span style={{ ...S.badge, color: sta.color, background: sta.bg }}>{sta.label}</span>
          </div>
        </div>

        {/* Title */}
        <p style={S.title}>{ticket.title}</p>

        {/* Footer */}
        <div style={S.footer}>
          <span style={{ ...S.cat, color: cat.color }}>
            {cat.icon} {cat.display}
          </span>
          <span style={S.time}>{formatDate(ticket.created_at)}</span>

          {ticket.escalation_risk > 0.6 && (
            <span style={S.escalBadge}>
              <AlertTriangle size={9} /> Risk {Math.round(ticket.escalation_risk * 100)}%
            </span>
          )}

          <ChevronRight size={14} color="var(--text-muted)" style={{ marginLeft: 'auto' }} />
        </div>
      </div>
    </div>
  )
}

const S = {
  card: {
    display: 'flex',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)',
    overflow: 'hidden',
    cursor: 'pointer',
    transition: 'all var(--t-fast)',
    animation: 'fadeIn 0.3s ease both',
  },
  cardHover: {
    background: 'var(--bg-card-hover)',
    borderColor: 'rgba(255,255,255,0.12)',
    transform: 'translateY(-1px)',
  },
  strip: {
    width: 3,
    flexShrink: 0,
  },
  body: {
    flex: 1,
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  ticketId: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: 'var(--text-muted)',
  },
  badges: {
    display: 'flex',
    gap: 4,
    marginLeft: 'auto',
  },
  badge: {
    fontSize: 10,
    padding: '2px 8px',
    borderRadius: 99,
    fontWeight: 600,
  },
  title: {
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--text-primary)',
    lineHeight: 1.4,
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  cat: {
    fontSize: 11,
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    gap: 3,
  },
  time: {
    fontSize: 10,
    color: 'var(--text-muted)',
    fontFamily: 'var(--font-mono)',
  },
  escalBadge: {
    fontSize: 10,
    padding: '2px 7px',
    borderRadius: 99,
    background: 'rgba(244,63,94,0.12)',
    color: '#f43f5e',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 3,
  },
}
