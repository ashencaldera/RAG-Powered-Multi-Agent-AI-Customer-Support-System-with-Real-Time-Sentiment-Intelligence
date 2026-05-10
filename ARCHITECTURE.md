# SupportGPT Enterprise — Architecture

## System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                          │
│                                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  Chat Page  │  │   Dashboard  │  │  Knowledge Base Page  │   │
│  │             │  │  (Recharts)  │  │  (Dropzone + List)   │   │
│  │ • Messages  │  │              │  │                       │   │
│  │ • Sentiment │  │ • Stat Cards │  │ • File Upload         │   │
│  │   Badges    │  │ • Area Chart │  │ • Vector Stats        │   │
│  │ • Conf Score│  │ • Pie Chart  │  │ • RAG Explanation     │   │
│  │ • Ticket ID │  │ • Bar Chart  │  │                       │   │
│  └──────┬──────┘  └──────┬───────┘  └──────────┬────────────┘  │
│         │                │                       │               │
│         └────────────────┴───────────────────────┘               │
│                          │ Axios HTTP                            │
└──────────────────────────┼───────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                      FASTAPI BACKEND                             │
│                                                                  │
│   /api/chat         /api/tickets    /api/knowledge /api/analytics│
│   POST /            GET, PATCH,     POST /upload   GET /summary  │
│                     DELETE          GET /documents GET /trend    │
│         │                │                │              │       │
│         └────────────────┴────────────────┘              │       │
│                          │                               │       │
│              ┌───────────▼────────────┐                  │       │
│              │      Service Layer     │                  │       │
│              │                        │                  │       │
│  ┌───────────┴──┐  ┌────────────────┐ │  ┌────────────┐ │       │
│  │ ai_service   │  │ sentiment_svc  │ │  │ rag_service│ │       │
│  │              │  │                │ │  │            │ │       │
│  │ • Groq Call  │  │ • 7-class NLP  │ │  │ • Chunking │ │       │
│  │ • Fallback   │  │ • Escal. Risk  │ │  │ • Embed    │ │       │
│  │ • Confidence │  │ • Priority Map │ │  │ • Search   │ │       │
│  └──────┬───────┘  └────────────────┘ │  └─────┬──────┘ │       │
│         │                              │        │        │       │
│  ┌──────┴───────┐  ┌────────────────┐ │  ┌─────▼──────┐ │       │
│  │memory_service│  │classification  │ │  │  ChromaDB  │ │       │
│  │              │  │   _service     │ │  │  Vector DB │ │       │
│  │ • History    │  │ • 7 categories │ │  │            │ │       │
│  │ • System Pmt │  │ • Confidence   │ │  │ all-MiniLM │ │       │
│  │ • Max 20 msg │  │ • Title Gen    │ │  │ embeddings │ │       │
│  └──────────────┘  └────────────────┘ │  └────────────┘ │       │
│                                        │                  │       │
│              └────────────────────────┘                  │       │
│                          │                               │       │
│              ┌───────────▼────────────┐                  │       │
│              │   SQLAlchemy Async ORM │◄─────────────────┘       │
│              │                        │                          │
│              │ Conversations Messages │                          │
│              │ Tickets    KnowledgeDocs                         │
│              └───────────┬────────────┘                          │
│                          │                                       │
│              ┌───────────▼────────────┐                          │
│              │   SQLite / PostgreSQL  │                          │
│              └────────────────────────┘                          │
└──────────────────────────────────────────────────────────────────┘
                           │
                           ▼
               ┌───────────────────────┐
               │     Groq Cloud API    │
               │   llama3-70b-8192     │
               │   llama3-8b-8192      │
               │   (fallback model)    │
               └───────────────────────┘
```

---

## Request Pipeline (Chat Message)

```
User types message
        │
        ▼
POST /api/chat
        │
        ├──► Sentiment Analysis ──────────► 7 classes + score + priority
        │
        ├──► Ticket Classification ──────► 7 categories + confidence
        │
        ├──► RAG Query ─────────────────► ChromaDB cosine search
        │         │                            │
        │         └── relevant_docs ◄──────────┘
        │
        ├──► Memory Lookup ─────────────► Last 20 messages
        │
        ├──► System Prompt Builder ─────► base + RAG context + customer info
        │
        ├──► Groq LLM Call ─────────────► Llama3-70B → response text
        │         │
        │         └── fallback: Llama3-8B on error
        │
        ├──► Confidence Calculator ─────► RAG quality + response quality
        │
        ├──► DB Persist ────────────────► Messages + Ticket (SQLite)
        │
        ├──► Memory Update ─────────────► Add to in-memory history
        │
        └──► Escalation Check ──────────► risk > 0.65 → flag ticket
                │
                ▼
        Return ChatResponse {
          message: UserMessage,
          reply: AIMessage,
          ticket_created: { ticket_id, category, priority },
          escalation_alert: bool
        }
```

---

## Data Models

```
Conversation
  └── session_id (index)
  └── customer_name
  └── is_active, escalated

Message
  └── session_id, role (user/assistant)
  └── content, timestamp
  └── sentiment, sentiment_score      ← 7-class NLP
  └── ticket_category, confidence     ← classification
  └── used_rag, rag_sources           ← knowledge retrieval

Ticket
  └── ticket_id (TKT-XXXXXXXX)
  └── title, description, category
  └── sentiment, priority, status
  └── ai_summary, ai_suggested_response
  └── escalation_risk (0.0–1.0)

KnowledgeDocument
  └── doc_id, filename, file_type
  └── content_preview, chunk_count
  └── file_size, uploaded_at
```

---

## Sentiment Decision Tree

```
Input text
     │
     ├── Contains: "furious" / "outraged" / "scam" / "fraud"
     │         └──► angry  (score: -0.9) → priority: CRITICAL
     │
     ├── Contains: "urgent" / "asap" / "emergency" / "locked out"
     │         └──► urgent  (score: -0.4) → priority: HIGH
     │
     ├── Contains: "frustrated" / "again" / "still not working"
     │         └──► frustrated (score: -0.6) → priority: HIGH
     │
     ├── Contains: "bad" / "wrong" / "unhappy" / "concern"
     │         └──► negative (score: -0.3) → priority: MEDIUM
     │
     ├── Contains: "thank" / "great" / "excellent" / "love"
     │         └──► positive (score: +0.7) → priority: LOW
     │
     ├── Contains: "resolved" / "fixed" / "perfect" / "exactly"
     │         └──► satisfied (score: +0.9) → priority: LOW
     │
     └── Default
               └──► neutral (score: 0.0) → priority: LOW

Escalation Risk = f(sentiment, score, message_count)
  angry       → 0.85 base risk
  urgent      → 0.70 base risk
  frustrated  → 0.60 base risk
  > 10 msgs   → +0.15 bonus
  score < -0.8→ +0.10 bonus
```

---

## RAG Pipeline Detail

```
INDEXING (document upload):
  File (.txt/.pdf/.md)
       │
       ▼
  Text Extraction (pypdf / decode)
       │
       ▼
  Chunking (500 words, 50-word overlap)
       │
       ▼
  Batch Embedding (all-MiniLM-L6-v2, 384-dim)
       │
       ▼
  ChromaDB.add(ids, embeddings, documents, metadatas)

RETRIEVAL (chat message):
  User query string
       │
       ▼
  Query Embedding (all-MiniLM-L6-v2)
       │
       ▼
  ChromaDB.query(n_results=3)
       │
       ▼
  Filter: distance < 0.7 (cosine threshold)
       │
       ▼
  Inject into system prompt
       │
       ▼
  AI generates grounded response
       │
       ▼
  Confidence += (1 - avg_distance) × 0.20
```

---

## Tech Stack Summary

```
Layer           | Technology              | Why
----------------|-------------------------|---------------------------
LLM             | Groq (Llama3-70B)       | Fast inference, free tier
Vector DB       | ChromaDB                | Local, no external service
Embeddings      | sentence-transformers   | Lightweight, accurate
Backend         | FastAPI (async)         | Modern, fast, auto-docs
ORM             | SQLAlchemy 2.0 async    | Type-safe, async-native
Database        | SQLite → PostgreSQL     | Easy dev → prod upgrade
Frontend        | React 18                | Component-based, hooks
Charts          | Recharts                | Composable, React-native
HTTP            | Axios                   | Interceptors, timeout
Deployment      | Docker + Nginx          | Production-ready
```
