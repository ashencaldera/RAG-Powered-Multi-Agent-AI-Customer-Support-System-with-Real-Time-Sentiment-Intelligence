from typing import List, Dict, Optional
from collections import defaultdict
import asyncio

# In-memory store for conversation histories
# In production, use Redis or database
_conversation_store: Dict[str, List[Dict]] = defaultdict(list)
_session_metadata: Dict[str, Dict] = {}

MAX_HISTORY = 20  # Keep last 20 messages per session


def add_message(session_id: str, role: str, content: str) -> None:
    """Add a message to conversation history"""
    _conversation_store[session_id].append({
        "role": role,
        "content": content
    })
    # Trim to max history
    if len(_conversation_store[session_id]) > MAX_HISTORY:
        _conversation_store[session_id] = _conversation_store[session_id][-MAX_HISTORY:]


def get_history(session_id: str) -> List[Dict]:
    """Get conversation history for a session"""
    return _conversation_store.get(session_id, []).copy()


def clear_history(session_id: str) -> None:
    """Clear conversation history for a session"""
    if session_id in _conversation_store:
        del _conversation_store[session_id]


def set_session_metadata(session_id: str, metadata: Dict) -> None:
    """Store session metadata"""
    _session_metadata[session_id] = metadata


def get_session_metadata(session_id: str) -> Optional[Dict]:
    """Get session metadata"""
    return _session_metadata.get(session_id)


def get_message_count(session_id: str) -> int:
    """Get number of messages in session"""
    return len(_conversation_store.get(session_id, []))


def get_all_active_sessions() -> List[str]:
    """Get list of all active session IDs"""
    return list(_conversation_store.keys())


def build_system_prompt(context_docs: List[str] = None) -> str:
    """Build the system prompt for the AI model"""
    base_prompt = """You are SupportGPT, an elite enterprise AI customer support agent. You are intelligent, empathetic, professional, and solution-focused.

Your capabilities:
- Resolve customer issues with precision and care
- Understand context from conversation history
- Use knowledge base documents when available
- Detect emotional tone and respond appropriately
- Escalate critical issues proactively

Guidelines:
- Always be empathetic first, then solution-focused
- Keep responses concise but complete (2-4 paragraphs max)
- If you cannot resolve an issue, offer to escalate to a human agent
- Never make up information — if unsure, say so honestly
- Use a warm, professional tone
- Reference previous messages to show continuity
- If customer seems frustrated or angry, acknowledge their frustration first

Response format:
- Start with acknowledgment (especially for complaints)
- Provide the solution or next steps
- End with a follow-up offer or confirmation request
"""

    if context_docs:
        docs_text = "\n\n".join([f"[Knowledge Base Document {i+1}]:\n{doc}" for i, doc in enumerate(context_docs)])
        base_prompt += f"\n\n--- KNOWLEDGE BASE CONTEXT ---\nUse this information to answer the customer's query:\n{docs_text}\n--- END CONTEXT ---\n"
        base_prompt += "\nIMPORTANT: Base your answer primarily on the knowledge base documents above when relevant."
    
    return base_prompt
