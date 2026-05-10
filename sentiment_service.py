import re
from typing import Tuple


SENTIMENT_KEYWORDS = {
    "angry": {
        "words": ["angry", "furious", "outraged", "unacceptable", "terrible", "horrible",
                  "worst", "awful", "disgusting", "ridiculous", "scam", "fraud", "useless",
                  "incompetent", "pathetic", "garbage", "rubbish", "disaster"],
        "score": -0.9,
        "label": "angry"
    },
    "frustrated": {
        "words": ["frustrated", "frustrating", "annoyed", "annoying", "disappointed",
                  "disappointing", "keep failing", "still not working", "again", "ridiculous",
                  "waiting", "not working", "broken", "issue", "problem", "error", "bug",
                  "unable", "cannot", "can't", "won't", "doesn't work", "failed", "failure"],
        "score": -0.6,
        "label": "frustrated"
    },
    "urgent": {
        "words": ["urgent", "urgently", "immediately", "asap", "emergency", "critical",
                  "need help now", "right now", "quickly", "fast", "please help",
                  "important", "deadline", "losing money", "can't access", "locked out"],
        "score": -0.4,
        "label": "urgent"
    },
    "negative": {
        "words": ["bad", "poor", "unhappy", "unsatisfied", "not good", "not great",
                  "concern", "worried", "confused", "wrong", "incorrect", "mistake"],
        "score": -0.3,
        "label": "negative"
    },
    "neutral": {
        "words": ["question", "how", "what", "when", "where", "help", "need", "want",
                  "looking for", "trying to", "wondering", "info", "information"],
        "score": 0.0,
        "label": "neutral"
    },
    "positive": {
        "words": ["thank", "thanks", "great", "good", "excellent", "helpful", "appreciate",
                  "wonderful", "amazing", "love", "perfect", "satisfied", "happy", "pleased"],
        "score": 0.7,
        "label": "positive"
    },
    "satisfied": {
        "words": ["resolved", "solved", "fixed", "working now", "perfect", "exactly",
                  "exactly what", "exactly what I needed", "that helped", "problem solved",
                  "thank you so much", "really helpful", "very helpful", "excellent service"],
        "score": 0.9,
        "label": "satisfied"
    }
}

PRIORITY_MAP = {
    "angry": "critical",
    "urgent": "high",
    "frustrated": "high",
    "negative": "medium",
    "neutral": "low",
    "positive": "low",
    "satisfied": "low"
}


def analyze_sentiment(text: str) -> Tuple[str, float]:
    """
    Analyze sentiment of input text.
    Returns (sentiment_label, sentiment_score)
    """
    text_lower = text.lower()
    
    best_match = None
    best_count = 0
    best_score = 0.0

    for sentiment, data in SENTIMENT_KEYWORDS.items():
        count = sum(1 for word in data["words"] if word in text_lower)
        if count > best_count:
            best_count = count
            best_match = sentiment
            best_score = data["score"]

    if best_match is None or best_count == 0:
        # Default heuristic
        if "?" in text or len(text.split()) < 10:
            return "neutral", 0.0
        return "neutral", 0.0

    # Adjust score based on intensity markers
    if any(word in text_lower for word in ["very", "extremely", "absolutely", "completely", "totally"]):
        best_score = best_score * 1.2
        best_score = max(-1.0, min(1.0, best_score))

    if any(word in text_lower for word in ["not", "never", "no", "don't", "doesn't"]):
        if best_score > 0:
            best_score *= -0.5
            best_match = "negative"

    return best_match, round(best_score, 3)


def get_priority_from_sentiment(sentiment: str) -> str:
    return PRIORITY_MAP.get(sentiment, "medium")


def calculate_escalation_risk(sentiment: str, sentiment_score: float, message_count: int) -> float:
    """Calculate escalation risk score 0-1"""
    base_risk = 0.0
    
    if sentiment == "angry":
        base_risk = 0.85
    elif sentiment == "urgent":
        base_risk = 0.70
    elif sentiment == "frustrated":
        base_risk = 0.60
    elif sentiment == "negative":
        base_risk = 0.40
    elif sentiment == "neutral":
        base_risk = 0.15
    else:
        base_risk = 0.05

    # Adjust based on conversation length (more messages = more frustrated)
    if message_count > 10:
        base_risk = min(1.0, base_risk + 0.15)
    elif message_count > 5:
        base_risk = min(1.0, base_risk + 0.08)

    # Adjust based on raw score
    if sentiment_score < -0.8:
        base_risk = min(1.0, base_risk + 0.1)

    return round(base_risk, 3)
