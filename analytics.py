import logging
from datetime import datetime, timedelta
from collections import defaultdict
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc

from models.database import get_db, Message, Ticket, Conversation, KnowledgeDocument
from models.schemas import AnalyticsSummary

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/summary", response_model=AnalyticsSummary)
async def get_analytics_summary(db: AsyncSession = Depends(get_db)):
    """Get comprehensive analytics summary"""

    # Total counts
    conv_result = await db.execute(select(func.count(Conversation.id)))
    total_conversations = conv_result.scalar() or 0

    msg_result = await db.execute(select(func.count(Message.id)))
    total_messages = msg_result.scalar() or 0

    ticket_result = await db.execute(select(func.count(Ticket.id)))
    total_tickets = ticket_result.scalar() or 0

    # Ticket status breakdown
    status_result = await db.execute(
        select(Ticket.status, func.count(Ticket.id)).group_by(Ticket.status)
    )
    status_map = {row[0]: row[1] for row in status_result.fetchall()}
    open_tickets = status_map.get("open", 0)
    resolved_tickets = status_map.get("resolved", 0)
    escalated_tickets = status_map.get("escalated", 0)

    # Average sentiment score
    avg_result = await db.execute(
        select(func.avg(Message.sentiment_score)).where(Message.role == "user")
    )
    avg_sentiment = avg_result.scalar() or 0.0

    # Sentiment distribution (user messages only)
    sentiment_result = await db.execute(
        select(Message.sentiment, func.count(Message.id))
        .where(Message.role == "user")
        .group_by(Message.sentiment)
    )
    sentiment_dist = {row[0]: row[1] for row in sentiment_result.fetchall()}

    # Category distribution
    category_result = await db.execute(
        select(Ticket.category, func.count(Ticket.id)).group_by(Ticket.category)
    )
    category_dist = {row[0]: row[1] for row in category_result.fetchall()}

    # Priority distribution
    priority_result = await db.execute(
        select(Ticket.priority, func.count(Ticket.id)).group_by(Ticket.priority)
    )
    priority_dist = {row[0]: row[1] for row in priority_result.fetchall()}

    # Daily message counts (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    messages_result = await db.execute(
        select(Message.timestamp, Message.role)
        .where(Message.timestamp >= seven_days_ago)
        .order_by(Message.timestamp)
    )
    all_messages = messages_result.fetchall()

    daily_counts = defaultdict(lambda: {"date": "", "user": 0, "assistant": 0, "total": 0})
    for msg_ts, msg_role in all_messages:
        day_key = msg_ts.strftime("%Y-%m-%d")
        daily_counts[day_key]["date"] = day_key
        daily_counts[day_key][msg_role] = daily_counts[day_key].get(msg_role, 0) + 1
        daily_counts[day_key]["total"] += 1

    # Fill missing days
    for i in range(7):
        day = (datetime.utcnow() - timedelta(days=6 - i)).strftime("%Y-%m-%d")
        if day not in daily_counts:
            daily_counts[day] = {"date": day, "user": 0, "assistant": 0, "total": 0}

    daily_message_counts = sorted(daily_counts.values(), key=lambda x: x["date"])

    # Top categories
    top_categories = [
        {"category": k, "count": v}
        for k, v in sorted(category_dist.items(), key=lambda x: x[1], reverse=True)
    ][:5]

    # Escalation rate
    escalation_rate = (escalated_tickets / total_tickets * 100) if total_tickets > 0 else 0

    # Average confidence
    conf_result = await db.execute(
        select(func.avg(Message.confidence)).where(Message.role == "assistant")
    )
    avg_confidence = conf_result.scalar() or 0.0

    # RAG usage rate
    rag_result = await db.execute(
        select(func.count(Message.id)).where(
            Message.role == "assistant", Message.used_rag == True
        )
    )
    rag_count = rag_result.scalar() or 0
    ai_msg_result = await db.execute(
        select(func.count(Message.id)).where(Message.role == "assistant")
    )
    ai_msg_count = ai_msg_result.scalar() or 1
    rag_usage_rate = (rag_count / ai_msg_count * 100) if ai_msg_count > 0 else 0

    return AnalyticsSummary(
        total_conversations=total_conversations,
        total_messages=total_messages,
        total_tickets=total_tickets,
        open_tickets=open_tickets,
        resolved_tickets=resolved_tickets,
        escalated_tickets=escalated_tickets,
        avg_sentiment_score=round(float(avg_sentiment), 3),
        sentiment_distribution=sentiment_dist,
        category_distribution=category_dist,
        priority_distribution=priority_dist,
        daily_message_counts=daily_message_counts,
        top_categories=top_categories,
        escalation_rate=round(escalation_rate, 1),
        avg_confidence=round(float(avg_confidence), 3),
        rag_usage_rate=round(rag_usage_rate, 1)
    )


@router.get("/recent-tickets")
async def get_recent_tickets(limit: int = 10, db: AsyncSession = Depends(get_db)):
    """Get recent tickets for the dashboard feed"""
    result = await db.execute(
        select(Ticket).order_by(desc(Ticket.created_at)).limit(limit)
    )
    tickets = result.scalars().all()
    return [
        {
            "ticket_id": t.ticket_id,
            "title": t.title,
            "category": t.category,
            "sentiment": t.sentiment,
            "priority": t.priority,
            "status": t.status,
            "escalation_risk": t.escalation_risk,
            "created_at": t.created_at.isoformat()
        }
        for t in tickets
    ]


@router.get("/sentiment-trend")
async def get_sentiment_trend(days: int = 7, db: AsyncSession = Depends(get_db)):
    """Get sentiment trend over time"""
    since = datetime.utcnow() - timedelta(days=days)
    result = await db.execute(
        select(Message.timestamp, Message.sentiment, Message.sentiment_score)
        .where(Message.role == "user", Message.timestamp >= since)
        .order_by(Message.timestamp)
    )
    rows = result.fetchall()

    daily = defaultdict(lambda: {"date": "", "scores": [], "avg": 0.0, "count": 0})
    for ts, sentiment, score in rows:
        day = ts.strftime("%Y-%m-%d")
        daily[day]["date"] = day
        daily[day]["scores"].append(score)
        daily[day]["count"] += 1

    for day_data in daily.values():
        scores = day_data["scores"]
        day_data["avg"] = round(sum(scores) / len(scores), 3) if scores else 0.0
        del day_data["scores"]

    return sorted(daily.values(), key=lambda x: x["date"])
