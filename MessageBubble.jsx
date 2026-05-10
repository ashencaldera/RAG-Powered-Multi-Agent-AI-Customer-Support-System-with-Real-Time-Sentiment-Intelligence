import { SENTIMENT_CONFIG, CATEGORY_CONFIG, formatTime, confidenceColor } from '../utils/helpers'
import { Bot, User, Database, AlertTriangle } from 'lucide-react'

export default function MessageBubble({ msg, isNew }) {
  const isUser = msg.role === 'user'
  const sentConf = SENTIMENT_CONFIG[msg.sentiment] || SENTIMENT_CONFIG.neutral
  const catConf  = CATEGORY_CONFIG[msg.ticket_category] || CATEGORY_CONFIG.general

  return (
    <div
      style={{
        ...S.wrapper,
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        animation: isNew ? 'fadeIn 0.3s ease both' : 'none',
      }}
    >
      {/* Avatar */}
      {!isUser && (
        <div style={S.avatar}>
          <Bot size={14} color="var(--accent)" />
        </div>
      )}

      <div style={{ maxWidth: '72%', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {/* Bubble */}
        <div style={{ ...S.bubble, ...(isUser ? S.userBubble : S.aiBubble) }}>
          <p style={S.text}>{msg.content}</p>
        </div>

        {/* Meta row */}
        <div style={{ ...S.meta, justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
          <span style={S.time}>{formatTime(msg.timestamp)}</span>

          {/* Sentiment badge */}
          <span style={{ ...S.badge, color: sentConf.color, background: sentConf.bg }}>
            {sentConf.icon} {sentConf.label}
          </span>

          {/* Category badge (user messages) */}
          {isUser && (
            <span style={{ ...S.badge, color: catConf.color, background: `${catConf.color}18` }}>
              {catConf.icon} {catConf.display}
            </span>
          )}

          {/* RAG badge */}
          {!isUser && msg.used_rag && (
            <span style={S.ragBadge}>
              <Database size={9} /> KB
            </span>
          )}

          {/* Confidence */}
          {!isUser && msg.confidence > 0 && (
            <span style={{ ...S.confBadge, color: confidenceColor(msg.confidence) }}>
              {Math.round(msg.confidence * 100)}%
            </span>
          )}
        </div>
      </div>

      {/* User avatar */}
      {isUser && (
        <div style={{ ...S.avatar, background: 'var(--accent-2-dim)', border: '1px solid rgba(129,140,248,0.2)' }}>
          <User size={14} color="var(--accent-2)" />
        </div>
      )}
    </div>
  )
}

const S = {
  wrapper: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 10,
    padding: '4px 0',
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: '50%',
    background: 'var(--accent-dim)',
    border: '1px solid var(--border-active)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  bubble: {
    padding: '11px 15px',
    borderRadius: 14,
    lineHeight: 1.6,
  },
  userBubble: {
    background: 'var(--accent)',
    color: '#060810',
    borderBottomRightRadius: 4,
    fontWeight: 500,
  },
  aiBubble: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    color: 'var(--text-primary)',
    borderBottomLeftRadius: 4,
  },
  text: {
    fontSize: 13.5,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  meta: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    flexWrap: 'wrap',
  },
  time: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: 'var(--text-muted)',
  },
  badge: {
    fontSize: 10,
    padding: '2px 7px',
    borderRadius: 99,
    fontWeight: 500,
    display: 'flex',
    alignItems: 'center',
    gap: 3,
  },
  ragBadge: {
    fontSize: 10,
    padding: '2px 7px',
    borderRadius: 99,
    background: 'var(--accent-2-dim)',
    color: 'var(--accent-2)',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 3,
    fontFamily: 'var(--font-mono)',
  },
  confBadge: {
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    fontWeight: 700,
  },
}
