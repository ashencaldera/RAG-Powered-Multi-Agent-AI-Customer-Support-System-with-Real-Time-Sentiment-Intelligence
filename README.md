# RAG-Powered Multi-Agent AI Customer Support System with Real-Time Sentiment Intelligence

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![LLM](https://img.shields.io/badge/LLM-Llama3_70B-FF6B35?style=for-the-badge)
![RAG](https://img.shields.io/badge/RAG-ChromaDB-8B5CF6?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)

---

## About The Project

Traditional customer support systems are reactive, slow, and expensive — agents read through conversations manually, miss frustrated customers until it's too late, and answer the same questions repeatedly. This project solves all three problems using modern AI engineering.

The **RAG knowledge base** eliminates repetitive answers by letting the AI retrieve from actual company documents before responding, so the model is always grounded in real policy rather than hallucinating. The **sentiment engine** detects emotional escalation in real time — flagging angry or urgent customers before a human would notice — using a 7-class classifier that maps emotional states to ticket priorities and escalation risk scores between 0 and 1. Every conversation automatically generates a structured support ticket with an AI-written summary and a suggested agent response, reducing manual workload on human agents. The **admin analytics dashboard** aggregates all interaction data into live charts showing sentiment trends, category breakdowns, and escalation rates — giving support managers full operational visibility.

The entire system is built production-ready with async FastAPI, Docker deployment, and a service-layer architecture that makes swapping any AI component a single-file change.

---

## Core AI Pipeline

```
Customer Message
        │
        ▼
┌───────────────────────────────────────┐
│           FastAPI Backend             │
│                                       │
│  1. Sentiment Analysis (7-class NLP)  │
│     angry / frustrated / urgent /     │
│     negative / neutral / positive /   │
│     satisfied → priority + risk score │
│                                       │
│  2. Ticket Classification (7 cats)    │
│     payment / refund / technical /    │
│     account / shipping / product /    │
│     general → confidence score        │
│                                       │
│  3. RAG Retrieval                     │
│     query → 384-dim embedding →       │
│     ChromaDB cosine search →          │
│     relevant document chunks          │
│                                       │
│  4. LLM Generation (Groq Llama3-70B)  │
│     system prompt + RAG context +     │
│     20-message memory → response      │
│                                       │
│  5. Confidence Scoring                │
│     retrieval distance + response     │
│     quality → confidence 0–100%       │
│                                       │
│  6. Async DB Persistence              │
│     messages + tickets + analytics    │
└───────────────────────────────────────┘
        │
        ▼
React Frontend — Chat + Dashboard + Tickets + Knowledge Base
```

---

## Features

### AI & Intelligence
- 🧠 **Groq Llama3-70B** — sub-second LLM inference with automatic fallback to Llama3-8B
- 📚 **RAG Pipeline** — upload PDFs/TXTs, auto-chunked into 500-word segments, embedded with `all-MiniLM-L6-v2`, stored in ChromaDB, retrieved via cosine similarity at query time
- 😤 **7-Class Sentiment Detection** — angry, frustrated, urgent, negative, neutral, positive, satisfied — each mapped to ticket priority and escalation risk
- 🏷️ **Auto Ticket Classification** — 7 categories with NLP keyword scoring and confidence percentages
- ⚠️ **Escalation Risk Scoring** — 0.0–1.0 risk score calculated from sentiment class, raw score, and conversation length
- 🎯 **AI Confidence Scoring** — every response rated on retrieval quality and response characteristics
- 🧾 **AI Ticket Summarization** — auto-generates 2-sentence summaries and suggested agent responses per ticket
- 💬 **Conversation Memory** — last 20 messages injected into every LLM call for contextual continuity

### Platform
- 📊 **Real-Time Analytics Dashboard** — message volume trends, sentiment distribution, category breakdown, escalation rates, RAG usage rate
- 🎫 **Ticket Management** — filterable by status/priority, slide-in detail panel with status controls
- 📁 **Knowledge Base Manager** — drag-and-drop upload, vector chunk stats, document preview
- 🐳 **Docker Deployment** — single `docker-compose up` with Nginx reverse proxy

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| LLM | Groq API (Llama3-70B / 8B) | Response generation |
| Embeddings | sentence-transformers `all-MiniLM-L6-v2` | 384-dim vector encoding |
| Vector DB | ChromaDB | Semantic similarity search |
| NLP | Custom keyword classifier | Sentiment + ticket classification |
| Backend | FastAPI (async) | REST API + request pipeline |
| ORM | SQLAlchemy 2.0 async | Async database operations |
| Database | SQLite → PostgreSQL ready | Persistent storage |
| Frontend | React 18 | UI + routing |
| Charts | Recharts | Analytics visualisations |
| HTTP Client | Axios | API communication |
| Build Tool | Vite | Frontend bundler |
| Deployment | Docker + Nginx | Production containerisation |

---

## Project Structure

```
supportgpt-enterprise/
│
├── backend/
│   ├── main.py                        # FastAPI app, CORS, lifespan startup
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .env.example
│   │
│   ├── models/
│   │   ├── database.py                # SQLAlchemy models: Conversation,
│   │   │                              # Message, Ticket, KnowledgeDocument
│   │   └── schemas.py                 # Pydantic request/response schemas
│   │
│   ├── routers/
│   │   ├── chat.py                    # POST /api/chat — full AI pipeline
│   │   ├── tickets.py                 # CRUD ticket management
│   │   ├── knowledge.py               # Document upload + RAG management
│   │   └── analytics.py              # Aggregated metrics + trend queries
│   │
│   ├── services/
│   │   ├── ai_service.py             # Groq LLM calls + confidence scoring
│   │   ├── rag_service.py            # ChromaDB indexing + retrieval
│   │   ├── sentiment_service.py      # 7-class NLP + escalation risk
│   │   ├── classification_service.py # Ticket category + title generation
│   │   └── memory_service.py         # Conversation history + system prompt
│   │
│   └── data/
│       ├── sample_faq.txt            # Sample knowledge document
│       └── company_policies.txt      # Sample knowledge document
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx                   # Router shell
│   │   ├── api/client.js             # Axios API client
│   │   ├── utils/helpers.js          # Config maps + formatters
│   │   │
│   │   ├── components/
│   │   │   ├── Sidebar.jsx           # Navigation
│   │   │   ├── MessageBubble.jsx     # Chat message with AI metadata
│   │   │   ├── TicketCard.jsx        # Ticket list item
│   │   │   ├── StatCard.jsx          # Dashboard metric card
│   │   │   └── TypingIndicator.jsx   # AI thinking animation
│   │   │
│   │   └── pages/
│   │       ├── ChatPage.jsx          # Customer chat interface
│   │       ├── AdminDashboard.jsx    # Analytics + Recharts
│   │       ├── TicketsPage.jsx       # Ticket management
│   │       └── KnowledgePage.jsx     # RAG document manager
│   │
│   ├── Dockerfile
│   └── nginx.conf
│
├── docs/
│   └── ARCHITECTURE.md               # Full ASCII system diagrams
│
├── docker-compose.yml
├── setup.sh
└── README.md
```

---

## API Reference

### Chat
```http
POST /api/chat
Content-Type: application/json

{
  "session_id": "session_abc123",
  "message": "I need a refund for my order",
  "customer_name": "John"
}
```
Returns: AI response, sentiment, category, confidence, ticket info, escalation alert

### Tickets
```http
GET    /api/tickets?status=open&priority=high
GET    /api/tickets/{ticket_id}
PATCH  /api/tickets/{ticket_id}    { "status": "resolved" }
DELETE /api/tickets/{ticket_id}
```

### Knowledge Base
```http
POST   /api/knowledge/upload        multipart/form-data (PDF, TXT, MD)
GET    /api/knowledge/documents
DELETE /api/knowledge/documents/{doc_id}
GET    /api/knowledge/stats
```

### Analytics
```http
GET /api/analytics/summary
GET /api/analytics/recent-tickets?limit=10
GET /api/analytics/sentiment-trend?days=7
```

**Full interactive docs:** `http://localhost:8000/docs`

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Free [Groq API Key](https://console.groq.com) — takes 60 seconds to get

### 1. Clone
```bash
git clone https://github.com/YOUR_USERNAME/supportgpt-enterprise.git
cd supportgpt-enterprise
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# Mac/Linux
source venv/bin/activate

pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Open .env and set: GROQ_API_KEY=gsk_your_key_here

python main.py
# → Running at http://localhost:8000
```

### 3. Frontend Setup (new terminal)
```bash
cd frontend
npm install
npm run dev
# → Running at http://localhost:5173
```

### 4. Upload Knowledge Documents
1. Open `http://localhost:5173`
2. Go to **Knowledge** tab
3. Upload `backend/data/sample_faq.txt` and `backend/data/company_policies.txt`
4. Start chatting — the AI will now retrieve real answers from those documents

### Docker (Optional — one command)
```bash
cp backend/.env.example .env
# Edit .env → add GROQ_API_KEY
docker-compose up --build
# → http://localhost:3000
```

> **No API key?** The app still runs with built-in mock responses — all UI features work.

---

## How RAG Works in This Project

```
INDEXING (document upload):

  File (.txt / .pdf / .md)
          │
          ▼
  Text extraction (pypdf / UTF-8 decode)
          │
          ▼
  Chunking — 500-word segments, 50-word overlap
          │
          ▼
  Batch embedding — all-MiniLM-L6-v2 → 384-dim vectors
          │
          ▼
  ChromaDB.add(ids, embeddings, documents, metadatas)


RETRIEVAL (each chat message):

  User query string
          │
          ▼
  Embed query → 384-dim vector
          │
          ▼
  ChromaDB cosine similarity search (n=3)
          │
          ▼
  Filter: distance < 0.7 threshold
          │
          ▼
  Inject relevant chunks into LLM system prompt
          │
          ▼
  Groq generates answer grounded in real documents
          │
          ▼
  Confidence += (1 - avg_distance) × 0.20
  Response tagged: used_rag: true, sources: [filename]
```

---

## Sentiment Classification Logic

| Class | Triggers | Score | Priority | Escalation Risk |
|---|---|---|---|---|
| angry | furious, outraged, scam, fraud, useless | -0.9 | Critical | 0.85 |
| frustrated | again, still not working, keep failing | -0.6 | High | 0.60 |
| urgent | asap, emergency, locked out, losing money | -0.4 | High | 0.70 |
| negative | bad, wrong, unhappy, concern | -0.3 | Medium | 0.40 |
| neutral | question, how, what, help | 0.0 | Low | 0.15 |
| positive | thank, great, excellent, love | +0.7 | Low | 0.05 |
| satisfied | resolved, fixed, perfect, exactly | +0.9 | Low | 0.05 |

Escalation risk increases by `+0.15` for conversations over 10 messages and `+0.10` when raw score drops below -0.8.

---

## Key Engineering Decisions

**Service Layer Architecture**
Each concern (sentiment, RAG, LLM, classification) lives in its own service file. Swapping Groq for OpenAI means changing one file. Swapping SQLite for PostgreSQL means changing one environment variable. Nothing is tightly coupled.

**Async Throughout**
FastAPI + async SQLAlchemy + async Groq client means the server handles concurrent requests while waiting on LLM inference (2–3 seconds). This is critical for real-world usage.

**RAG Over Fine-tuning**
Fine-tuning a model on company documents is expensive and inflexible — every policy update requires retraining. RAG lets you update the knowledge base by uploading a new file, with no model changes needed.

**Confidence Scoring**
Unlike most chatbot demos, every AI response includes a confidence percentage calculated from retrieval cosine distance and response quality signals. Low confidence automatically signals potential escalation.

**Mock Mode**
If no Groq API key is provided, the system falls back to intelligent rule-based mock responses. This means the entire platform — UI, tickets, analytics, RAG — can be demonstrated without any paid API access.

---

## Environment Variables

```env
GROQ_API_KEY=          # Required for real AI (free at console.groq.com)
DATABASE_URL=          # Default: sqlite+aiosqlite:///./supportgpt.db
CHROMA_PERSIST_DIR=    # Default: ./chroma_db
SECRET_KEY=            # Change in production
CORS_ORIGINS=          # Default: http://localhost:5173
ENVIRONMENT=           # development | production
```

---

## Roadmap

- [ ] LangGraph multi-agent orchestration
- [ ] WebSocket real-time escalation notifications
- [ ] Voice input/output (Whisper + TTS)
- [ ] OAuth2 authentication with role-based portals
- [ ] PostgreSQL + Redis for production scale
- [ ] Email notifications for critical escalations
- [ ] Model evaluation and A/B testing framework

---

## Skills Demonstrated

`Large Language Models` `Retrieval Augmented Generation` `Vector Databases` `NLP` `Prompt Engineering` `Async API Development` `System Design` `Docker` `React` `Data Visualisation` `SQLAlchemy ORM` `REST API Design` `Production Deployment`

---

*Built to demonstrate modern AI engineering — not just training models in notebooks, but designing and deploying complete intelligent systems.*
