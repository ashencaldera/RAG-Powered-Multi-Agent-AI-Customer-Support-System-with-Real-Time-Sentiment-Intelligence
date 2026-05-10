import os
import logging
import uuid
from typing import Optional, Tuple, List
from groq import Groq, AsyncGroq
from services.memory_service import get_history, build_system_prompt
from services.rag_service import query_knowledge_base
from services.sentiment_service import analyze_sentiment
from services.classification_service import classify_ticket, generate_ticket_title

logger = logging.getLogger(__name__)

GROQ_MODEL = "llama3-70b-8192"
FALLBACK_MODEL = "llama3-8b-8192"


def get_groq_client() -> Optional[AsyncGroq]:
    api_key = os.getenv("GROQ_API_KEY", "")
    if not api_key:
        logger.warning("GROQ_API_KEY not set — using mock responses")
        return None
    return AsyncGroq(api_key=api_key)


async def generate_ai_response(
    session_id: str,
    user_message: str,
    customer_name: str = "Customer"
) -> Tuple[str, bool, List[str], float]:
    """
    Generate AI response for user message.
    Returns (response_text, used_rag, rag_sources, confidence_score)
    """
    # 1. Query knowledge base
    rag_docs, rag_sources, rag_distances = query_knowledge_base(user_message)
    used_rag = len(rag_docs) > 0

    # 2. Build system prompt
    system_prompt = build_system_prompt(rag_docs if used_rag else None)
    
    # Add customer context
    system_prompt += f"\nCustomer name: {customer_name}\nSession ID: {session_id}"

    # 3. Get conversation history
    history = get_history(session_id)

    # 4. Build messages
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    messages.append({"role": "user", "content": user_message})

    # 5. Call Groq
    client = get_groq_client()
    
    if client is None:
        # Mock response for demo/development
        response_text = _mock_response(user_message, rag_docs)
        confidence = 0.78
        return response_text, used_rag, rag_sources, confidence

    try:
        completion = await client.chat.completions.create(
            model=GROQ_MODEL,
            messages=messages,
            max_tokens=600,
            temperature=0.7,
            top_p=0.9
        )
        response_text = completion.choices[0].message.content
        
        # Calculate confidence based on RAG usage and response characteristics
        confidence = _calculate_confidence(used_rag, rag_distances, response_text)
        
        return response_text, used_rag, rag_sources, confidence

    except Exception as e:
        logger.error(f"Groq API error: {e}")
        # Try fallback model
        try:
            completion = await client.chat.completions.create(
                model=FALLBACK_MODEL,
                messages=messages,
                max_tokens=400,
                temperature=0.7
            )
            response_text = completion.choices[0].message.content
            confidence = 0.65
            return response_text, used_rag, rag_sources, confidence
        except Exception as e2:
            logger.error(f"Fallback model error: {e2}")
            return _error_response(), False, [], 0.3


async def generate_ticket_summary(title: str, description: str, category: str) -> Tuple[str, str]:
    """Generate AI summary and suggested response for a ticket"""
    client = get_groq_client()
    
    if client is None:
        summary = f"Customer reported an issue in the {category} category. The main concern is: {description[:200]}"
        suggested = f"Thank you for reaching out about this {category} issue. I understand your concern and I'm here to help resolve this for you."
        return summary, suggested

    prompt = f"""You are a senior support manager. Generate:
1. A 2-3 sentence professional ticket summary
2. A suggested initial response to the customer (2-3 sentences)

Ticket Title: {title}
Category: {category}
Customer Message: {description[:500]}

Respond in this exact JSON format:
{{"summary": "...", "suggested_response": "..."}}"""

    try:
        completion = await client.chat.completions.create(
            model=FALLBACK_MODEL,
            messages=[{"role": "user", "content": prompt}],
            max_tokens=300,
            temperature=0.5
        )
        import json
        text = completion.choices[0].message.content.strip()
        # Extract JSON
        start = text.find("{")
        end = text.rfind("}") + 1
        if start != -1 and end > start:
            data = json.loads(text[start:end])
            return data.get("summary", ""), data.get("suggested_response", "")
    except Exception as e:
        logger.error(f"Ticket summary error: {e}")

    return (
        f"Customer reported a {category} issue requiring attention.",
        f"Thank you for contacting support. I'll investigate this {category} issue right away."
    )


def _calculate_confidence(used_rag: bool, distances: List[float], response: str) -> float:
    """Calculate confidence score for the response"""
    base = 0.70
    
    if used_rag and distances:
        avg_dist = sum(distances) / len(distances)
        rag_bonus = (1.0 - avg_dist) * 0.2
        base += rag_bonus

    # Penalize very short or very long responses
    word_count = len(response.split())
    if word_count < 20:
        base -= 0.15
    elif word_count > 400:
        base -= 0.05
    
    # Penalize uncertainty phrases
    uncertainty_phrases = ["i'm not sure", "i don't know", "unclear", "cannot determine", "not certain"]
    if any(phrase in response.lower() for phrase in uncertainty_phrases):
        base -= 0.10

    return round(max(0.3, min(0.99, base)), 3)


def _mock_response(user_message: str, rag_docs: List[str]) -> str:
    """Generate mock response when no API key is available"""
    msg_lower = user_message.lower()
    
    if rag_docs:
        return f"Based on our knowledge base: {rag_docs[0][:200]}... Please let me know if you need more clarification!"
    
    if any(w in msg_lower for w in ["refund", "return", "money back"]):
        return "I understand you're looking for a refund. Our refund policy allows returns within 30 days of purchase. Please provide your order number and I'll process this immediately. Typically refunds are processed within 3-5 business days."
    
    if any(w in msg_lower for w in ["not working", "error", "broken", "issue", "bug"]):
        return "I'm sorry to hear you're experiencing a technical issue. Let me help you troubleshoot this. Could you please share: 1) What specific error message you're seeing, 2) Which device/browser you're using, and 3) When this issue first started? This will help me resolve it quickly."
    
    if any(w in msg_lower for w in ["password", "login", "account", "access"]):
        return "I can help you regain access to your account. Please try these steps: 1) Click 'Forgot Password' on the login page, 2) Check your registered email for the reset link, 3) Create a new secure password. If you still can't access your account, I can escalate this to our security team."
    
    if any(w in msg_lower for w in ["payment", "charge", "billing", "invoice"]):
        return "I see you have a billing inquiry. I can review your account and payment history. For security, I'll need to verify your identity first. Could you confirm your account email address? Once verified, I'll be able to provide full details on your payment history and resolve any billing concerns."
    
    return "Thank you for reaching out to SupportGPT Enterprise. I'm here to help you! Could you please provide more details about your issue so I can assist you better? The more context you give me, the faster I can resolve this for you."


def _error_response() -> str:
    return "I apologize, but I'm experiencing a temporary technical issue. Please try again in a moment, or I can connect you with a human agent for immediate assistance. I'm sorry for the inconvenience!"
