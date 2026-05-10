import { Bot } from 'lucide-react'

export default function TypingIndicator() {
  return (
    <div style={S.wrapper}>
      <div style={S.avatar}>
        <Bot size={14} color="var(--accent)" />
      </div>
      <div style={S.bubble}>
        <span style={{ ...S.dot, animationDelay: '0ms' }} />
        <span style={{ ...S.dot, animationDelay: '160ms' }} />
        <span style={{ ...S.dot, animationDelay: '320ms' }} />
      </div>
    </div>
  )
}

const S = {
  wrapper: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 10,
    padding: '4px 0',
    animation: 'fadeIn 0.2s ease both',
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
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    padding: '13px 16px',
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
  },
  dot: {
    display: 'inline-block',
    width: 7,
    height: 7,
    borderRadius: '50%',
    background: 'var(--text-muted)',
    animation: 'pulse-dot 1.2s ease infinite',
  },
}
