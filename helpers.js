// ─── Sentiment helpers ────────────────────────────────
export const SENTIMENT_CONFIG = {
  angry:      { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',   label: 'Angry',       icon: '😡' },
  frustrated: { color: '#f97316', bg: 'rgba(249,115,22,0.12)',  label: 'Frustrated',  icon: '😤' },
  urgent:     { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  label: 'Urgent',      icon: '⚡' },
  negative:   { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',   label: 'Negative',    icon: '😞' },
  neutral:    { color: '#64748b', bg: 'rgba(100,116,139,0.12)', label: 'Neutral',     icon: '😐' },
  positive:   { color: '#10b981', bg: 'rgba(16,185,129,0.12)',  label: 'Positive',    icon: '😊' },
  satisfied:  { color: '#38bdf8', bg: 'rgba(56,189,248,0.12)',  label: 'Satisfied',   icon: '😄' },
}

// ─── Category helpers ─────────────────────────────────
export const CATEGORY_CONFIG = {
  payment:   { display: 'Payment & Billing',  icon: '💳', color: '#f59e0b' },
  refund:    { display: 'Refund & Returns',   icon: '↩️',  color: '#8b5cf6' },
  technical: { display: 'Technical Issue',    icon: '🔧', color: '#ef4444' },
  account:   { display: 'Account & Access',   icon: '👤', color: '#06b6d4' },
  shipping:  { display: 'Shipping & Delivery',icon: '📦', color: '#10b981' },
  product:   { display: 'Product & Quality',  icon: '🎁', color: '#f97316' },
  general:   { display: 'General Inquiry',    icon: '💬', color: '#64748b' },
}

// ─── Priority helpers ─────────────────────────────────
export const PRIORITY_CONFIG = {
  low:      { color: '#10b981', bg: 'rgba(16,185,129,0.12)',  label: 'Low' },
  medium:   { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  label: 'Medium' },
  high:     { color: '#f97316', bg: 'rgba(249,115,22,0.12)',  label: 'High' },
  critical: { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',   label: 'Critical' },
}

// ─── Status helpers ───────────────────────────────────
export const STATUS_CONFIG = {
  open:        { color: '#38bdf8', bg: 'rgba(56,189,248,0.12)',   label: 'Open' },
  in_progress: { color: '#818cf8', bg: 'rgba(129,140,248,0.12)',  label: 'In Progress' },
  resolved:    { color: '#10b981', bg: 'rgba(16,185,129,0.12)',   label: 'Resolved' },
  escalated:   { color: '#f43f5e', bg: 'rgba(244,63,94,0.12)',    label: 'Escalated' },
}

// ─── Formatters ───────────────────────────────────────
export const formatTime = (ts) => {
  const d = new Date(ts)
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

export const formatDate = (ts) => {
  const d = new Date(ts)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return 'just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const generateSessionId = () =>
  `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

export const confidenceColor = (score) => {
  if (score >= 0.8) return '#10b981'
  if (score >= 0.6) return '#f59e0b'
  return '#ef4444'
}
