import uuid
import logging
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc

from models.database import get_db, KnowledgeDocument
from models.schemas import DocumentUploadResponse
from services.rag_service import (
    add_document, delete_document, extract_text_from_file, get_collection_stats
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    """Upload a document to the knowledge base"""
    # Validate file type
    allowed_types = [".txt", ".pdf", ".md", ".markdown"]
    file_ext = "." + file.filename.split(".")[-1].lower() if "." in file.filename else ""

    if file_ext not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Allowed: {', '.join(allowed_types)}"
        )

    # Read file
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")

    # Extract text
    text = extract_text_from_file(content, file.filename)
    if len(text.strip()) < 50:
        raise HTTPException(status_code=400, detail="File appears to be empty or contains too little text")

    # Generate doc ID
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"

    # Add to vector store
    chunk_count = add_document(doc_id, file.filename, text)

    # Save to database
    doc_record = KnowledgeDocument(
        doc_id=doc_id,
        filename=file.filename,
        content_preview=text[:300],
        chunk_count=chunk_count,
        file_type=file_ext.lstrip("."),
        file_size=len(content)
    )
    db.add(doc_record)
    await db.commit()

    logger.info(f"Uploaded document: {file.filename} ({chunk_count} chunks)")

    return DocumentUploadResponse(
        doc_id=doc_id,
        filename=file.filename,
        chunk_count=chunk_count,
        message=f"Successfully processed '{file.filename}' into {chunk_count} knowledge chunks"
    )


@router.get("/documents")
async def list_documents(db: AsyncSession = Depends(get_db)):
    """List all knowledge base documents"""
    result = await db.execute(
        select(KnowledgeDocument).order_by(desc(KnowledgeDocument.uploaded_at))
    )
    docs = result.scalars().all()
    stats = get_collection_stats()

    return {
        "documents": [
            {
                "doc_id": d.doc_id,
                "filename": d.filename,
                "content_preview": d.content_preview,
                "chunk_count": d.chunk_count,
                "file_type": d.file_type,
                "file_size": d.file_size,
                "uploaded_at": d.uploaded_at.isoformat()
            }
            for d in docs
        ],
        "total_documents": len(docs),
        "total_chunks": stats.get("total_chunks", 0),
        "vector_db_status": stats.get("status", "unknown")
    }


@router.delete("/documents/{doc_id}")
async def delete_document_endpoint(doc_id: str, db: AsyncSession = Depends(get_db)):
    """Delete a document from the knowledge base"""
    result = await db.execute(
        select(KnowledgeDocument).where(KnowledgeDocument.doc_id == doc_id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Delete from vector store
    delete_document(doc_id)

    # Delete from DB
    await db.delete(doc)
    await db.commit()

    return {"message": f"Document '{doc.filename}' deleted successfully"}


@router.get("/stats")
async def get_knowledge_stats(db: AsyncSession = Depends(get_db)):
    """Get knowledge base statistics"""
    result = await db.execute(select(KnowledgeDocument))
    docs = result.scalars().all()
    vector_stats = get_collection_stats()

    return {
        "total_documents": len(docs),
        "total_chunks": vector_stats.get("total_chunks", 0),
        "vector_db_status": vector_stats.get("status", "unknown"),
        "file_types": list(set(d.file_type for d in docs)),
        "total_size_bytes": sum(d.file_size for d in docs)
    }
