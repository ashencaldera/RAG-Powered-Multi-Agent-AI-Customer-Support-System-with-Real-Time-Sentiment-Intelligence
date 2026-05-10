import re
from typing import Tuple, Dict

CATEGORY_KEYWORDS: Dict[str, Dict] = {
    "payment": {
        "keywords": [
            "payment", "pay", "paid", "charge", "charged", "billing", "bill", "invoice",
            "refund", "credit card", "debit card", "transaction", "amount", "price",
            "cost", "fee", "subscription", "money", "bank", "checkout", "purchase",
            "overcharged", "duplicate charge", "unauthorized charge", "payment failed",
            "payment declined", "card declined"
        ],
        "display": "Payment & Billing",
        "icon": "💳",
        "color": "#f59e0b"
    },
    "refund": {
        "keywords": [
            "refund", "return", "money back", "reimburse", "reimbursement", "cancel order",
            "cancellation", "exchange", "reversal", "chargeback", "dispute",
            "get my money back", "refund request", "want refund"
        ],
        "display": "Refund & Returns",
        "icon": "↩️",
        "color": "#8b5cf6"
    },
    "technical": {
        "keywords": [
            "error", "bug", "crash", "broken", "not working", "doesn't work", "issue",
            "problem", "glitch", "fail", "failure", "loading", "slow", "down", "outage",
            "technical", "login", "password", "reset", "app", "website", "browser",
            "update", "install", "connection", "server", "database", "sync",
            "404", "500", "502", "timeout", "api", "integration"
        ],
        "display": "Technical Issue",
        "icon": "🔧",
        "color": "#ef4444"
    },
    "account": {
        "keywords": [
            "account", "profile", "username", "password", "email", "login", "logout",
            "sign in", "sign up", "register", "registration", "verification", "verify",
            "locked", "suspended", "banned", "access", "permission", "settings",
            "two factor", "2fa", "security", "delete account", "close account",
            "change email", "change password", "forgot password"
        ],
        "display": "Account & Access",
        "icon": "👤",
        "color": "#06b6d4"
    },
    "shipping": {
        "keywords": [
            "shipping", "delivery", "shipped", "delivered", "package", "tracking",
            "order", "arrived", "late", "delayed", "lost", "damaged", "missing",
            "carrier", "courier", "ups", "fedex", "usps", "dhl", "warehouse",
            "dispatch", "estimated", "address"
        ],
        "display": "Shipping & Delivery",
        "icon": "📦",
        "color": "#10b981"
    },
    "product": {
        "keywords": [
            "product", "item", "quality", "defective", "broken", "wrong item",
            "description", "feature", "specification", "size", "color", "variant",
            "not as described", "damaged", "warranty", "replacement", "compatible",
            "how to use", "instructions", "manual"
        ],
        "display": "Product & Quality",
        "icon": "📦",
        "color": "#f97316"
    },
    "general": {
        "keywords": [
            "hello", "hi", "hey", "help", "question", "info", "information",
            "know", "tell me", "what is", "how do", "can you", "please",
            "assistance", "support", "inquiry", "general"
        ],
        "display": "General Inquiry",
        "icon": "💬",
        "color": "#64748b"
    }
}


def classify_ticket(text: str) -> Tuple[str, float, str]:
    """
    Classify ticket category from text.
    Returns (category_key, confidence_score, display_name)
    """
    text_lower = text.lower()
    
    scores = {}
    for category, data in CATEGORY_KEYWORDS.items():
        matches = sum(1 for kw in data["keywords"] if kw in text_lower)
        scores[category] = matches

    # Sort by score
    sorted_categories = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    
    best_category = sorted_categories[0][0]
    best_score = sorted_categories[0][1]
    
    # Calculate confidence
    total = sum(s for _, s in sorted_categories)
    if total == 0:
        confidence = 0.5
        best_category = "general"
    elif best_score == 0:
        confidence = 0.4
        best_category = "general"
    else:
        second_score = sorted_categories[1][1] if len(sorted_categories) > 1 else 0
        confidence = (best_score - second_score) / max(total, 1) * 0.5 + 0.5
        confidence = min(0.99, confidence)

    display_name = CATEGORY_KEYWORDS[best_category]["display"]
    return best_category, round(confidence, 3), display_name


def get_category_info(category_key: str) -> Dict:
    info = CATEGORY_KEYWORDS.get(category_key, CATEGORY_KEYWORDS["general"])
    return {
        "key": category_key,
        "display": info["display"],
        "icon": info["icon"],
        "color": info["color"]
    }


def generate_ticket_title(text: str, category: str) -> str:
    """Generate a concise ticket title from user message"""
    sentences = text.split('.')
    first_sentence = sentences[0].strip()
    
    if len(first_sentence) > 80:
        first_sentence = first_sentence[:77] + "..."
    
    if len(first_sentence) < 10:
        display = CATEGORY_KEYWORDS[category]["display"]
        return f"[{display}] Support Request"
    
    return first_sentence
