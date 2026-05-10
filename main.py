import logging
import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from models.database import init_db, settings
from routers import chat, tickets, knowledge, analytics

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    logger.info("🚀 SupportGPT Enterprise starting up...")
    await init_db()
    logger.info("✅ Database initialized")
    logger.info(f"🤖 Groq API: {'configured' if settings.groq_api_key else 'NOT SET (using mock responses)'}")
    yield
    logger.info("👋 SupportGPT Enterprise shutting down...")


app = FastAPI(
    title="SupportGPT Enterprise API",
    description="Multi-Agent AI Customer Support Platform",
    version="1.0.0",
    lifespan=lifespan
)

# CORS
origins = settings.cors_origins.split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(chat.router)
app.include_router(tickets.router)
app.include_router(knowledge.router)
app.include_router(analytics.router)


@app.get("/")
async def root():
    return {
        "name": "SupportGPT Enterprise",
        "version": "1.0.0",
        "status": "online",
        "docs": "/docs",
        "endpoints": {
            "chat": "/api/chat",
            "tickets": "/api/tickets",
            "knowledge": "/api/knowledge",
            "analytics": "/api/analytics"
        }
    }


@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "groq_configured": bool(settings.groq_api_key),
        "environment": settings.environment
    }


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "error": str(exc)}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
