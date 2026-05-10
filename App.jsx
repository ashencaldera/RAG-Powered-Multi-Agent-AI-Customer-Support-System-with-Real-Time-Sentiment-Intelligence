import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import ChatPage from './pages/ChatPage'
import AdminDashboard from './pages/AdminDashboard'
import TicketsPage from './pages/TicketsPage'
import KnowledgePage from './pages/KnowledgePage'

export default function App() {
  return (
    <BrowserRouter>
      <div style={S.shell}>
        <Sidebar />
        <main style={S.main}>
          <Routes>
            <Route path="/"          element={<ChatPage />} />
            <Route path="/dashboard" element={<AdminDashboard />} />
            <Route path="/tickets"   element={<TicketsPage />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

const S = {
  shell: {
    display: 'flex',
    height: '100vh',
    width: '100vw',
    overflow: 'hidden',
    background: 'var(--bg-base)',
  },
  main: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
}
