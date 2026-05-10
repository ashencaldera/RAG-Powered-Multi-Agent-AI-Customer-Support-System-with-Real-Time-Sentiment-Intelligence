import { useState, useEffect, useRef, useCallback } from 'react'
import { Send, RefreshCw, AlertTriangle, Ticket, Zap, ChevronDown } from 'lucide-react'
import MessageBubble from '../components/MessageBubble'
import TypingIndicator from '../components/TypingIndicator'
import { sendMessage, getHistory } from '../api/client'
import { generateSessionId, CATEGORY_CONFIG, PRIORITY_CONFIG } from '../utils/helpers'
import { v4 as uuidv4 } from 'uuid'

const SESSION_KEY = 'supportgpt_session'
const NAME_KEY    = 'supportgpt_name'

export default function ChatPage() {
  const [sessionId] = useState(() => {
    const saved = localStorage.getItem(SESSION_KEY)
    if (saved) return saved
    const id = generateSessionId()
    localStorage.setItem(SESSION_KEY, id)
    return id
  })

  const [customerName, setCustomerName] = useState(
    () => localStorage.getItem(NAME_KEY) || 'Guest'
  )
  const [nameInput, setNameInput] = useState('')
  const [nameSet, setNameSet] = useState(() => !!localStorage.getItem(NAME_KEY))

  const [messages, setMessages]   = useState([])
  const [input, setInput]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [ticket, setTicket]       = useState(null)
  const [escalAlert, setEscalAlert] = useState(false)
  const [newIds, setNewIds]       = useState(new Set())

  const bottomRef = useRef(null)
  const inputRef  = useRef(null)

  // Load history on mount
  useEffect(() => {
    if (!nameSet) return
    getHistory(sessionId).then(data => {
      if (data.messages?.length) setMessages(data.messages)
      if (data.ticket) setTicket(data.ticket)
    }).catch(() => {})
  }, [sessionId, nameSet])

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSetName = () => {
    const name = nameInput.trim() || 'Guest'
    setCustomerName(name)
    localStorage.setItem(NAME_KEY, name)
    setNameSet(true)
  }

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || loading) return

    setInput('')
    setLoading(true)
    setEscalAlert(false)

    // Optimistic user message
    const tempId = `temp_${Date.now()}`
    const tempMsg = {
      id: tempId,
      role: 'user',
      content: text,
      sentiment: 'neutral',
      sentiment_score: 0,
      ticket_category: 'general',
      confidence: 0,
      timestamp: new Date().toISOString(),
      used_rag: false,
      rag_sources: [],
    }
    setMessages(prev => [...prev, tempMsg])
    setNewIds(prev => new Set([...prev, tempId]))

    try {
      const data = await sendMessage(sessionId, text, customerName)
      
      setMessages(prev => {
        const filtered = prev.filter(m => m.id !== tempId)
        return [...filtered, data.message, data.reply]
      })
      setNewIds(prev => {
        const n = new Set(prev)
        n.delete(tempId)
        n.add(data.message.id)
        n.add(data.reply.id)
        return n
      })

      if (data.ticket_created) setTicket(data.ticket_created)
      if (data.escalation_alert) setEscalAlert(true)
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== tempId))
      // Show error message
      const errMsg = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content: `Sorry, something went wrong: ${err.message}. Please try again.`,
        sentiment: 'neutral',
        sentiment_score: 0,
        ticket_category: 'general',
        confidence: 0,
        timestamp: new Date().toISOString(),
        used_rag: false,
        rag_sources: [],
      }
      setMessages(prev => [...prev, errMsg])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }, [input, loading, sessionId, customerName])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleReset = () => {
    if (!window.confirm('Start a new conversation?')) return
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(NAME_KEY)
    window.location.reload()
  }

  // ── Name gate ────────────────────────────────────────
  if (!nameSet) {
    return (
      <div style={S.nameGate}>
        <div style={S.nameCard}>
          <div style={S.nameIcon}><Zap size={28} color="#060810" /></div>
          <h1 style={S.nameTitle}>Welcome to SupportGPT</h1>
          <p style={S.nameSub}>Enterprise AI Customer Support</p>
          <input
            style={S.nameInput}
            placeholder="Enter your name to continue..."
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSetName()}
            autoFocus
          />
          <button style={S.nameBtn} onClick={handleSetName}>
            Start Conversation →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <div style={S.headerTitle}>AI Support Chat</div>
          <div style={S.headerSub}>Chatting as <strong style={{ color: 'var(--accent)' }}>{customerName}</strong></div>
        </div>

        <div style={S.headerRight}>
          {ticket && (
            <div style={S.ticketChip}>
              <Ticket size={11} />
              {ticket.ticket_id || ticket.id}
              <span style={S.ticketPriority}>
                {(ticket.priority || 'medium').toUpperCase()}
              </span>
            </div>
          )}
          <button style={S.resetBtn} onClick={handleReset} title="New conversation">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Escalation Alert */}
      {escalAlert && (
        <div style={S.escalAlert}>
          <AlertTriangle size={14} />
          <span>High escalation risk detected — a human agent may be assigned to this conversation.</span>
        </div>
      )}

      {/* Messages */}
      <div style={S.messages}>
        {messages.length === 0 && (
          <div style={S.empty}>
            <div style={S.emptyIcon}><Zap size={32} color="var(--accent)" /></div>
            <h3 style={S.emptyTitle}>How can I help you today?</h3>
            <p style={S.emptySub}>Ask me anything about billing, technical issues, account access, or product questions.</p>
            <div style={S.suggestions}>
              {['I need a refund for my order', 'My account is locked', "I'm getting a payment error", 'Track my order status'].map(s => (
                <button key={s} style={S.suggestion} onClick={() => { setInput(s); inputRef.current?.focus() }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={msg.id || i} msg={msg} isNew={newIds.has(msg.id)} />
        ))}

        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={S.inputArea}>
        <textarea
          ref={inputRef}
          style={S.textarea}
          placeholder="Type your message... (Enter to send, Shift+Enter for new line)"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={loading}
        />
        <button
          style={{ ...S.sendBtn, opacity: (!input.trim() || loading) ? 0.4 : 1 }}
          onClick={handleSend}
          disabled={!input.trim() || loading}
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}

const S = {
  // Name gate
  nameGate: {
    width: '100%',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg-base)',
  },
  nameCard: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-xl)',
    padding: '40px 48px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 14,
    width: 420,
    boxShadow: '0 0 60px rgba(56,189,248,0.08)',
  },
  nameIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    background: 'var(--accent)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 28px var(--accent-glow)',
    marginBottom: 6,
  },
  nameTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: 22,
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  nameSub: { fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8 },
  nameInput: {
    width: '100%',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-md)',
    padding: '12px 16px',
    color: 'var(--text-primary)',
    fontSize: 14,
    outline: 'none',
    transition: 'border-color var(--t-fast)',
  },
  nameBtn: {
    width: '100%',
    background: 'var(--accent)',
    color: '#060810',
    border: 'none',
    borderRadius: 'var(--r-md)',
    padding: '12px 0',
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
    marginTop: 4,
  },

  // Main chat
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 20px',
    borderBottom: '1px solid var(--border)',
    background: 'var(--bg-surface)',
    flexShrink: 0,
  },
  headerTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: 15,
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  headerSub: { fontSize: 12, color: 'var(--text-secondary)' },
  headerRight: { display: 'flex', alignItems: 'center', gap: 10 },
  ticketChip: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontFamily: 'var(--font-mono)',
    fontSize: 10,
    color: 'var(--accent)',
    background: 'var(--accent-dim)',
    border: '1px solid var(--border-active)',
    borderRadius: 99,
    padding: '4px 10px',
  },
  ticketPriority: {
    background: 'rgba(255,255,255,0.1)',
    borderRadius: 99,
    padding: '1px 5px',
    fontSize: 9,
    fontWeight: 700,
  },
  resetBtn: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '7px',
    color: 'var(--text-secondary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all var(--t-fast)',
  },
  escalAlert: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 20px',
    background: 'rgba(244,63,94,0.1)',
    borderBottom: '1px solid rgba(244,63,94,0.2)',
    color: '#f43f5e',
    fontSize: 12,
    fontWeight: 500,
    flexShrink: 0,
    animation: 'fadeIn 0.3s ease',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '20px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: '40px 20px',
    gap: 12,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    background: 'var(--accent-dim)',
    border: '1px solid var(--border-active)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    boxShadow: '0 0 24px var(--accent-glow)',
  },
  emptyTitle: {
    fontFamily: 'var(--font-display)',
    fontSize: 18,
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  emptySub: { fontSize: 13, color: 'var(--text-secondary)', maxWidth: 340, lineHeight: 1.5 },
  suggestions: { display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 8 },
  suggestion: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 99,
    padding: '7px 14px',
    color: 'var(--text-secondary)',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'all var(--t-fast)',
  },
  inputArea: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 10,
    padding: '12px 16px',
    borderTop: '1px solid var(--border)',
    background: 'var(--bg-surface)',
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)',
    padding: '12px 16px',
    color: 'var(--text-primary)',
    fontSize: 13.5,
    outline: 'none',
    resize: 'none',
    lineHeight: 1.5,
    maxHeight: 120,
    transition: 'border-color var(--t-fast)',
    fontFamily: 'var(--font-body)',
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    background: 'var(--accent)',
    color: '#060810',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'all var(--t-fast)',
    boxShadow: '0 0 14px var(--accent-glow)',
  },
}
