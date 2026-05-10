import { useState, useEffect } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  MessageSquare, Ticket, TrendingUp, AlertTriangle,
  Brain, Database, CheckCircle, Clock, RefreshCw
} from 'lucide-react'
import StatCard from '../components/StatCard'
import { getAnalyticsSummary, getRecentTickets, getSentimentTrend } from '../api/client'
import {
  SENTIMENT_CONFIG, CATEGORY_CONFIG, PRIORITY_CONFIG,
  STATUS_CONFIG, formatDate
} from '../utils/helpers'

const CHART_COLORS = ['#38bdf8', '#818cf8', '#10b981', '#f59e0b', '#f43f5e', '#f97316']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '10px 14px',
      fontSize: 12,
    }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, fontWeight: 600 }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(p.value < 1 ? 3 : 0) : p.value}
        </div>
      ))}
    </div>
  )
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null)
  const [recentTickets, setRecentTickets] = useState([])
  const [sentimentTrend, setSentimentTrend] = useState([])
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState(new Date())

  const load = async () => {
    setLoading(true)
    try {
      const [a, rt, st] = await Promise.all([
        getAnalyticsSummary(),
        getRecentTickets(8),
        getSentimentTrend(7)
      ])
      setAnalytics(a)
      setRecentTickets(rt)
      setSentimentTrend(st)
      setLastRefresh(new Date())
    } catch (e) {
      console.error('Analytics load error:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // ── Derived chart data ─────────────────────────────
  const sentimentPieData = analytics
    ? Object.entries(analytics.sentiment_distribution).map(([k, v]) => ({
        name: SENTIMENT_CONFIG[k]?.label || k,
        value: v,
        color: SENTIMENT_CONFIG[k]?.color || '#64748b'
      }))
    : []

  const categoryBarData = analytics
    ? Object.entries(analytics.category_distribution).map(([k, v]) => ({
        name: CATEGORY_CONFIG[k]?.display || k,
        tickets: v,
        fill: CATEGORY_CONFIG[k]?.color || '#64748b'
      }))
    : []

  const priorityData = analytics
    ? Object.entries(analytics.priority_distribution).map(([k, v]) => ({
        name: PRIORITY_CONFIG[k]?.label || k,
        value: v,
        color: PRIORITY_CONFIG[k]?.color || '#64748b'
      }))
    : []

  if (loading && !analytics) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', gap: 10, color: 'var(--text-secondary)' }}>
        <div style={{ width: 18, height: 18, border: '2px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        Loading analytics...
      </div>
    )
  }

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Analytics Dashboard</h1>
          <div style={S.sub}>Last updated: {lastRefresh.toLocaleTimeString()}</div>
        </div>
        <button style={S.refreshBtn} onClick={load} disabled={loading}>
          <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      <div style={S.content}>
        {/* Stat Cards */}
        <div style={S.statsGrid}>
          <StatCard label="Total Conversations" value={analytics?.total_conversations ?? 0} icon={MessageSquare} color="var(--accent)" />
          <StatCard label="Total Messages" value={analytics?.total_messages ?? 0} icon={Brain} color="var(--accent-2)" />
          <StatCard label="Open Tickets" value={analytics?.open_tickets ?? 0} icon={Ticket} color="var(--warning)" sub="Requires attention" />
          <StatCard label="Resolved" value={analytics?.resolved_tickets ?? 0} icon={CheckCircle} color="var(--success)" />
          <StatCard label="Escalated" value={analytics?.escalated_tickets ?? 0} icon={AlertTriangle} color="var(--danger)" sub={`${analytics?.escalation_rate ?? 0}% rate`} />
          <StatCard label="AI Confidence" value={`${Math.round((analytics?.avg_confidence ?? 0) * 100)}%`} icon={TrendingUp} color="var(--success)" sub={`RAG usage: ${analytics?.rag_usage_rate ?? 0}%`} />
        </div>

        {/* Charts Row 1 */}
        <div style={S.chartsRow}>
          {/* Daily messages area chart */}
          <div style={{ ...S.chartCard, flex: 2 }}>
            <div style={S.chartTitle}>Message Volume (7 days)</div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={analytics?.daily_message_counts ?? []}>
                <defs>
                  <linearGradient id="msgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="total" stroke="#38bdf8" strokeWidth={2} fill="url(#msgGrad)" name="Messages" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Sentiment pie chart */}
          <div style={{ ...S.chartCard, flex: 1 }}>
            <div style={S.chartTitle}>Sentiment Distribution</div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={sentimentPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72} strokeWidth={0}>
                  {sentimentPieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div style={S.chartsRow}>
          {/* Category bar chart */}
          <div style={{ ...S.chartCard, flex: 2 }}>
            <div style={S.chartTitle}>Tickets by Category</div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={categoryBarData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#94a3b8' }} tickLine={false} axisLine={false} width={120} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="tickets" radius={[0, 4, 4, 0]} name="Tickets">
                  {categoryBarData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Sentiment trend */}
          <div style={{ ...S.chartCard, flex: 1 }}>
            <div style={S.chartTitle}>Sentiment Trend</div>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={sentimentTrend}>
                <defs>
                  <linearGradient id="sentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis domain={[-1, 1]} tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="avg" stroke="#10b981" strokeWidth={2} fill="url(#sentGrad)" name="Avg Score" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Tickets Feed */}
        <div style={S.chartCard}>
          <div style={S.chartTitle}>Recent Tickets Feed</div>
          <div style={S.ticketFeed}>
            {recentTickets.length === 0 && (
              <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>
                No tickets yet — start a chat to create one!
              </div>
            )}
            {recentTickets.map(t => {
              const cat = CATEGORY_CONFIG[t.category] || CATEGORY_CONFIG.general
              const pri = PRIORITY_CONFIG[t.priority] || PRIORITY_CONFIG.medium
              const sta = STATUS_CONFIG[t.status] || STATUS_CONFIG.open
              return (
                <div key={t.ticket_id} style={S.feedRow}>
                  <span style={S.feedId}>{t.ticket_id}</span>
                  <span style={S.feedTitle}>{t.title}</span>
                  <span style={{ color: cat.color, fontSize: 11 }}>{cat.icon} {cat.display}</span>
                  <span style={{ ...S.miniChip, color: pri.color, background: pri.bg }}>{pri.label}</span>
                  <span style={{ ...S.miniChip, color: sta.color, background: sta.bg }}>{sta.label}</span>
                  <span style={S.feedTime}>{formatDate(t.created_at)}</span>
                  {t.escalation_risk > 0.6 && (
                    <span style={S.riskBadge}><AlertTriangle size={9} /> {Math.round(t.escalation_risk * 100)}%</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

const S = {
  page: { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--bg-surface)', flexShrink: 0,
  },
  title: { fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' },
  sub: { fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' },
  refreshBtn: {
    display: 'flex', alignItems: 'center', gap: 6,
    background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8,
    padding: '7px 14px', color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-body)',
  },
  content: { flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 },
  chartsRow: { display: 'flex', gap: 12 },
  chartCard: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: '16px 18px',
    animation: 'fadeIn 0.4s ease both',
  },
  chartTitle: {
    fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600,
    color: 'var(--text-primary)', marginBottom: 14,
  },
  ticketFeed: { display: 'flex', flexDirection: 'column', gap: 6 },
  feedRow: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '8px 10px', borderRadius: 8,
    background: 'var(--bg-surface)', flexWrap: 'wrap',
    animation: 'fadeIn 0.3s ease both',
  },
  feedId: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', flexShrink: 0 },
  feedTitle: { fontSize: 12, color: 'var(--text-primary)', flex: 1, fontWeight: 500 },
  feedTime: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' },
  miniChip: { fontSize: 10, padding: '2px 7px', borderRadius: 99, fontWeight: 600 },
  riskBadge: {
    display: 'flex', alignItems: 'center', gap: 3,
    fontSize: 10, padding: '2px 7px', borderRadius: 99,
    background: 'rgba(244,63,94,0.12)', color: '#f43f5e', fontWeight: 600,
  },
}
