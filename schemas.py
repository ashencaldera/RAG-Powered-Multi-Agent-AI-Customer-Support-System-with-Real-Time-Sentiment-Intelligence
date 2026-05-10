from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime


class ChatRequest(BaseModel):
    session_id: str
    message: str
    customer_name: Optional[str] = "Guest"


class MessageResponse(BaseModel):
    id: int
    session_id: str
    role: str
    content: str
    sentiment: str
    sentiment_score: float
    ticket_category: str
    confidence: float
    timestamp: datetime
    used_rag: bool
    rag_sources: List[Any] = []

    class Config:
        from_attributes = True


class ChatResponse(BaseModel):
    message: MessageResponse
    reply: MessageResponse
    ticket_created: Optional[dict] = None
    escalation_alert: bool = False


class TicketCreate(BaseModel):
    session_id: str
    title: str
    description: str
    category: str = "general"
    sentiment: str = "neutral"
    priority: str = "medium"


class TicketResponse(BaseModel):
    id: int
    ticket_id: str
    session_id: str
    title: str
    description: str
    category: str
    sentiment: str
    priority: str
    status: str
    ai_summary: str
    ai_suggested_response: str
    escalation_risk: float
    created_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class TicketUpdate(BaseModel):
    status: Optional[str] = None
    priority: Optional[str] = None


class DocumentUploadResponse(BaseModel):
    doc_id: str
    filename: str
    chunk_count: int
    message: str


class AnalyticsSummary(BaseModel):
    total_conversations: int
    total_messages: int
    total_tickets: int
    open_tickets: int
    resolved_tickets: int
    escalated_tickets: int
    avg_sentiment_score: float
    sentiment_distribution: dict
    category_distribution: dict
    priority_distribution: dict
    daily_message_counts: List[dict]
    top_categories: List[dict]
    escalation_rate: float
    avg_confidence: float
    rag_usage_rate: float


class ConversationHistory(BaseModel):
    session_id: str
    messages: List[MessageResponse]
    ticket: Optional[TicketResponse] = None
