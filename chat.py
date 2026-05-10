import uuid
import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from models.database import get_db, Message, Conversation, Ticket
from models.schemas import ChatRequest, ChatResponse, ConversationHistory, MessageResponse
from services.ai_service import generate_ai_response, generate_ticket_summary
from services.sentiment_service import analyze_sentiment, get_priority_from_sentiment, calculate_escalation_risk
from services.classification_service import classify_ticket, generate_ticket_title, get_category_info
from services.memory_service import add_message, get_message_count

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest, db: AsyncSession = Depends(get_db)):
    """Process a chat message and return AI response"""
    
    # 1. Analyze user message
    sentiment, sentiment_score = analyze_sentiment(request.message)
    category, confidence, category_display = classify_ticket(request.message)
    
    # 2. Ensure conversation exists
    conv_result = await db.execute(
        select(Conversation).where(Conversation.session_id == request.session_id)
    )
    conversation = conv_result.scalar_one_or_none()
    
    if not conversation:
        conversation = Conversation(
            session_id=request.session_id,
            customer_name=request.customer_name
        )
        db.add(conversation)
        await db.flush()

    # 3. Save user message to DB
    user_msg = Message(
        session_id=request.session_id,
        role="user",
        content=request.message,
        sentiment=sentiment,
        sentiment_score=sentiment_score,
        ticket_category=category,
        confidence=confidence,
        used_rag=False
    )
    db.add(user_msg)
    await db.flush()

    # 4. Add to memory
    add_message(request.session_id, "user", request.message)
    msg_count = get_message_count(request.session_id)

    # 5. Generate AI response
    ai_text, used_rag, rag_sources, ai_confidence = await generate_ai_response(
        request.session_id, request.message, request.customer_name
    )
    ai_sentiment, ai_score = analyze_sentiment(ai_text)

    # 6. Save AI response to DB
    ai_msg = Message(
        session_id=request.session_id,
        role="assistant",
        content=ai_text,
        sentiment=ai_sentiment,
        sentiment_score=ai_score,
        ticket_category=category,
        confidence=ai_confidence,
        used_rag=used_rag,
        rag_sources=rag_sources
    )
    db.add(ai_msg)
    await db.flush()

    # 7. Add AI response to memory
    add_message(request.session_id, "assistant", ai_text)

    # 8. Create/update ticket automatically
    ticket_created = None
    escalation_alert = False
    
    # Check if ticket exists for this session
    ticket_result = await db.execute(
        select(Ticket).where(Ticket.session_id == request.session_id)
    )
    existing_ticket = ticket_result.scalar_one_or_none()
    
    if not existing_ticket:
        # Create new ticket
        escalation_risk = calculate_escalation_risk(sentiment, sentiment_score, msg_count)
        priority = get_priority_from_sentiment(sentiment)
        title = generate_ticket_title(request.message, category)
        
        ai_summary, ai_suggestion = await generate_ticket_summary(
            title, request.message, category_display
        )
        
        ticket = Ticket(
            ticket_id=f"TKT-{uuid.uuid4().hex[:8].upper()}",
            session_id=request.session_id,
            title=title,
            description=request.message[:1000],
            category=category,
            sentiment=sentiment,
            priority=priority,
            status="open",
            ai_summary=ai_summary,
            ai_suggested_response=ai_suggestion,
            escalation_risk=escalation_risk
        )
        db.add(ticket)
        await db.flush()
        ticket_created = {"ticket_id": ticket.ticket_id, "category": category_display, "priority": priority}
        
        # Check escalation
        if escalation_risk > 0.65:
            escalation_alert = True
            ticket.status = "escalated"
    else:
        # Update escalation risk
        escalation_risk = calculate_escalation_risk(sentiment, sentiment_score, msg_count)
        existing_ticket.escalation_risk = escalation_risk
        if escalation_risk > 0.65 and existing_ticket.status not in ["resolved"]:
            existing_ticket.status = "escalated"
            escalation_alert = True

    await db.commit()
    await db.refresh(user_msg)
    await db.refresh(ai_msg)

    return ChatResponse(
        message=user_msg,
        reply=ai_msg,
        ticket_created=ticket_created,
        escalation_alert=escalation_alert
    )


@router.get("/{session_id}/history", response_model=ConversationHistory)
async def get_conversation_history(session_id: str, db: AsyncSession = Depends(get_db)):
    """Get full conversation history for a session"""
    result = await db.execute(
        select(Message)
        .where(Message.session_id == session_id)
        .order_by(Message.timestamp)
    )
    messages = result.scalars().all()

    ticket_result = await db.execute(
        select(Ticket).where(Ticket.session_id == session_id)
    )
    ticket = ticket_result.scalar_one_or_none()

    return ConversationHistory(
        session_id=session_id,
        messages=messages,
        ticket=ticket
    )


@router.delete("/{session_id}/reset")
async def reset_conversation(session_id: str, db: AsyncSession = Depends(get_db)):
    """Reset a conversation session"""
    from services.memory_service import clear_history
    clear_history(session_id)
    
    return {"message": "Conversation reset successfully", "session_id": session_id}
