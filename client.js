import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || ''

const api = axios.create({
  baseURL: BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

api.interceptors.response.use(
  r => r,
  err => {
    const msg = err.response?.data?.detail || err.message || 'Request failed'
    console.error('[API Error]', msg)
    return Promise.reject(new Error(msg))
  }
)

// ─── Chat ─────────────────────────────────────────────
export const sendMessage = (sessionId, message, customerName = 'Guest') =>
  api.post('/api/chat', { session_id: sessionId, message, customer_name: customerName }).then(r => r.data)

export const getHistory = (sessionId) =>
  api.get(`/api/chat/${sessionId}/history`).then(r => r.data)

export const resetConversation = (sessionId) =>
  api.delete(`/api/chat/${sessionId}/reset`).then(r => r.data)

// ─── Tickets ──────────────────────────────────────────
export const getTickets = (params = {}) =>
  api.get('/api/tickets', { params }).then(r => r.data)

export const getTicket = (ticketId) =>
  api.get(`/api/tickets/${ticketId}`).then(r => r.data)

export const updateTicket = (ticketId, data) =>
  api.patch(`/api/tickets/${ticketId}`, data).then(r => r.data)

export const deleteTicket = (ticketId) =>
  api.delete(`/api/tickets/${ticketId}`).then(r => r.data)

// ─── Knowledge Base ───────────────────────────────────
export const uploadDocument = (file, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/api/knowledge/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round((e.loaded * 100) / e.total))
  }).then(r => r.data)
}

export const getDocuments = () =>
  api.get('/api/knowledge/documents').then(r => r.data)

export const deleteDocument = (docId) =>
  api.delete(`/api/knowledge/documents/${docId}`).then(r => r.data)

export const getKnowledgeStats = () =>
  api.get('/api/knowledge/stats').then(r => r.data)

// ─── Analytics ────────────────────────────────────────
export const getAnalyticsSummary = () =>
  api.get('/api/analytics/summary').then(r => r.data)

export const getRecentTickets = (limit = 10) =>
  api.get('/api/analytics/recent-tickets', { params: { limit } }).then(r => r.data)

export const getSentimentTrend = (days = 7) =>
  api.get('/api/analytics/sentiment-trend', { params: { days } }).then(r => r.data)

export default api
