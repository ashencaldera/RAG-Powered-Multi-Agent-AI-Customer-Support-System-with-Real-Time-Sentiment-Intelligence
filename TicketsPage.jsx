import { useState, useEffect } from 'react'
import { getTickets, updateTicket } from '../api/client'
import TicketCard from '../components/TicketCard'
import { Filter, X, CheckCircle, Clock, AlertTriangle, RefreshCw } from 'lucide-react'
import { STATUS_CONFIG, CATEGORY_CONFIG, PRIORITY_CONFIG } from '../utils/helpers'

const STATUSES  = ['all', 'open', 'in_progress', 'resolved', 'escalated']
const PRIORITIES = ['all', 'critical', 'high', 'medium', 'low']

export default function TicketsPage() {
  const [tickets, setTickets]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [statusFilter, setStatus] = useState('all')
  const [priFilter, setPri]       = useState('all')
  const [selected, setSelected]   = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const params = {}
      if (statusFilter !== 'all') params.status = statusFilter
      if (priFilter !== 'all') params.priority = priFilter
      const data = await getTickets(params)
      setTickets(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [statusFilter, priFilter])

  const handleStatusUpdate = async (ticketId, status) => {
    try {
      await updateTicket(ticketId, { status })
      setTickets(prev => prev.map(t =>
        t.ticket_id === ticketId ? { ...t, status } : t
      ))
      if (selected?.ticket_id === ticketId) {
        setSelected(prev => ({ ...prev, status }))
      }
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Ticket Management</h1>
          <div style={S.sub}>{tickets.length} tickets found</div>
        </div>
        <button style={S.refreshBtn} onClick={load}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div style={S.filters}>
        <div style={S.filterGroup}>
          <Filter size={13} color="var(--text-muted)" />
          <span style={S.filterLabel}>Status:</span>
          {STATUSES.map(s => {
            const conf = STATUS_CONFIG[s]
            return (
              <button
                key={s}
                style={{
                  ...S.filterBtn,
                  ...(statusFilter === s ? {
                    background: conf ? conf.bg : 'var(--accent-dim)',
                    color: conf ? conf.color : 'var(--accent)',
                    borderColor: conf ? conf.color + '44' : 'var(--border-active)',
                  } : {})
                }}
                onClick={() => setStatus(s)}
              >
                {s === 'all' ? 'All' : STATUS_CONFIG[s]?.label || s}
              </button>
            )
          })}
        </div>

        <div style={S.filterGroup}>
          <span style={S.filterLabel}>Priority:</span>
          {PRIORITIES.map(p => {
            const conf = PRIORITY_CONFIG[p]
            return (
              <button
                key={p}
                style={{
                  ...S.filterBtn,
                  ...(priFilter === p ? {
                    background: conf ? conf.bg : 'var(--accent-dim)',
                    color: conf ? conf.color : 'var(--accent)',
                    borderColor: conf ? conf.color + '44' : 'var(--border-active)',
                  } : {})
                }}
                onClick={() => setPri(p)}
              >
                {p === 'all' ? 'All' : PRIORITY_CONFIG[p]?.label || p}
              </button>
            )
          })}
        </div>
      </div>

      <div style={S.body}>
        {/* Ticket list */}
        <div style={S.list}>
          {loading ? (
            <div style={S.loading}>
              <div style={S.spinner} /> Loading tickets...
            </div>
          ) : tickets.length === 0 ? (
            <div style={S.empty}>
              <CheckCircle size={32} color="var(--text-muted)" />
              <p>No tickets found for this filter</p>
            </div>
          ) : (
            tickets.map(t => (
              <TicketCard
                key={t.ticket_id}
                ticket={t}
                onView={setSelected}
                onUpdateStatus={handleStatusUpdate}
              />
            ))
          )}
        </div>

        {/* Ticket detail panel */}
        {selected && (
          <div style={S.detail}>
            <div style={S.detailHeader}>
              <span style={S.detailId}>{selected.ticket_id}</span>
              <button style={S.closeBtn} onClick={() => setSelected(null)}>
                <X size={15} />
              </button>
            </div>

            <h2 style={S.detailTitle}>{selected.title}</h2>

            {/* Status actions */}
            <div style={S.actionRow}>
              {['open', 'in_progress', 'resolved', 'escalated'].map(s => {
                const conf = STATUS_CONFIG[s]
                const isActive = selected.status === s
                return (
                  <button
                    key={s}
                    style={{
                      ...S.actionBtn,
                      background: isActive ? conf.bg : 'transparent',
                      color: isActive ? conf.color : 'var(--text-muted)',
                      borderColor: isActive ? conf.color + '44' : 'var(--border)',
                    }}
                    onClick={() => handleStatusUpdate(selected.ticket_id, s)}
                  >
                    {conf.label}
                  </button>
                )
              })}
            </div>

            {/* Info grid */}
            <div style={S.infoGrid}>
              {[
                ['Category', CATEGORY_CONFIG[selected.category]?.display || selected.category],
                ['Priority', PRIORITY_CONFIG[selected.priority]?.label || selected.priority],
                ['Sentiment', selected.sentiment],
                ['Escalation Risk', `${Math.round(selected.escalation_risk * 100)}%`],
              ].map(([label, value]) => (
                <div key={label} style={S.infoCell}>
                  <div style={S.infoCellLabel}>{label}</div>
                  <div style={S.infoCellValue}>{value}</div>
                </div>
              ))}
            </div>

            <div style={S.section}>
              <div style={S.sectionLabel}>Customer Message</div>
              <div style={S.sectionContent}>{selected.description}</div>
            </div>

            {selected.ai_summary && (
              <div style={S.section}>
                <div style={S.sectionLabel}>AI Summary</div>
                <div style={S.sectionContent}>{selected.ai_summary}</div>
              </div>
            )}

            {selected.ai_suggested_response && (
              <div style={S.section}>
                <div style={S.sectionLabel}>Suggested Response</div>
                <div style={{ ...S.sectionContent, borderColor: 'rgba(56,189,248,0.2)', background: 'var(--accent-dim)' }}>
                  {selected.ai_suggested_response}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

const S = {
  page: { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 20px', borderBottom: '1px solid var(--border)',
    background: 'var(--bg-surface)', flexShrink: 0,
  },
  title: { fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' },
  sub: { fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' },
  refreshBtn: {
    display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)',
    border: '1px solid var(--border)', borderRadius: 8, padding: '7px 14px',
    color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-body)',
  },
  filters: {
    display: 'flex', flexWrap: 'wrap', gap: 12, padding: '10px 20px',
    borderBottom: '1px solid var(--border)', background: 'var(--bg-surface)', flexShrink: 0,
  },
  filterGroup: { display: 'flex', alignItems: 'center', gap: 6 },
  filterLabel: { fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginRight: 2 },
  filterBtn: {
    fontSize: 11, padding: '4px 10px', borderRadius: 99,
    background: 'transparent', border: '1px solid var(--border)',
    color: 'var(--text-secondary)', cursor: 'pointer', fontFamily: 'var(--font-body)',
    transition: 'all var(--t-fast)',
  },
  body: { flex: 1, display: 'flex', overflow: 'hidden' },
  list: { flex: 1, overflowY: 'auto', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8 },
  loading: { display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-secondary)', padding: 20, fontSize: 13 },
  spinner: { width: 16, height: 16, border: '2px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '40px 20px', color: 'var(--text-muted)', fontSize: 13 },
  // Detail panel
  detail: {
    width: 360, borderLeft: '1px solid var(--border)', background: 'var(--bg-surface)',
    overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: 14,
    animation: 'slideIn 0.25s ease both',
  },
  detailHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  detailId: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent)' },
  closeBtn: {
    background: 'transparent', border: 'none', color: 'var(--text-muted)',
    cursor: 'pointer', padding: 4, display: 'flex', borderRadius: 6,
  },
  detailTitle: { fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.4 },
  actionRow: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  actionBtn: {
    fontSize: 11, padding: '5px 10px', borderRadius: 8, border: '1px solid',
    cursor: 'pointer', fontFamily: 'var(--font-body)', fontWeight: 500, transition: 'all var(--t-fast)',
  },
  infoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  infoCell: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 8, padding: '10px 12px',
  },
  infoCellLabel: { fontSize: 10, color: 'var(--text-muted)', marginBottom: 3, fontWeight: 600 },
  infoCellValue: { fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 },
  section: { display: 'flex', flexDirection: 'column', gap: 6 },
  sectionLabel: { fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' },
  sectionContent: {
    fontSize: 12.5, color: 'var(--text-secondary)', background: 'var(--bg-card)',
    border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', lineHeight: 1.6,
  },
}
