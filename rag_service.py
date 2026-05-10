import os
import uuid
import logging
from typing import List, Tuple, Optional
from pathlib import Path

logger = logging.getLogger(__name__)

# ChromaDB and embeddings - lazy load to avoid startup errors
_chroma_client = None
_collection = None
_embedding_model = None


def _get_chroma():
    global _chroma_client, _collection
    if _chroma_client is None:
        try:
            import chromadb
            from chromadb.config import Settings as ChromaSettings
            persist_dir = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")
            os.makedirs(persist_dir, exist_ok=True)
            _chroma_client = chromadb.PersistentClient(path=persist_dir)
            _collection = _chroma_client.get_or_create_collection(
                name="support_knowledge",
                metadata={"hnsw:space": "cosine"}
            )
        except Exception as e:
            logger.error(f"ChromaDB init error: {e}")
            return None, None
    return _chroma_client, _collection


def _get_embeddings(texts: List[str]) -> List[List[float]]:
    """Get embeddings using sentence-transformers"""
    global _embedding_model
    try:
        if _embedding_model is None:
            from sentence_transformers import SentenceTransformer
            _embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        embeddings = _embedding_model.encode(texts, convert_to_numpy=True)
        return embeddings.tolist()
    except Exception as e:
        logger.error(f"Embedding error: {e}")
        return [[0.0] * 384 for _ in texts]


def chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    """Split text into overlapping chunks"""
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = " ".join(words[i:i + chunk_size])
        chunks.append(chunk)
        i += chunk_size - overlap
        if i >= len(words):
            break
    return chunks


def extract_text_from_file(file_content: bytes, filename: str) -> str:
    """Extract text from uploaded file"""
    ext = Path(filename).suffix.lower()
    
    if ext == ".txt":
        return file_content.decode("utf-8", errors="ignore")
    
    elif ext == ".pdf":
        try:
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(file_content))
            text = ""
            for page in reader.pages:
                text += page.extract_text() + "\n"
            return text
        except Exception as e:
            logger.error(f"PDF extraction error: {e}")
            return file_content.decode("utf-8", errors="ignore")
    
    elif ext in [".md", ".markdown"]:
        return file_content.decode("utf-8", errors="ignore")
    
    else:
        return file_content.decode("utf-8", errors="ignore")


def add_document(doc_id: str, filename: str, text: str) -> int:
    """Add a document to the vector store"""
    _, collection = _get_chroma()
    if collection is None:
        logger.error("ChromaDB collection not available")
        return 0

    chunks = chunk_text(text)
    if not chunks:
        return 0

    # Remove existing chunks for this doc
    try:
        existing = collection.get(where={"doc_id": doc_id})
        if existing["ids"]:
            collection.delete(ids=existing["ids"])
    except Exception:
        pass

    embeddings = _get_embeddings(chunks)

    chunk_ids = [f"{doc_id}_chunk_{i}" for i in range(len(chunks))]
    metadatas = [{"doc_id": doc_id, "filename": filename, "chunk_index": i} for i in range(len(chunks))]

    try:
        collection.add(
            ids=chunk_ids,
            embeddings=embeddings,
            documents=chunks,
            metadatas=metadatas
        )
        logger.info(f"Added {len(chunks)} chunks for document {doc_id}")
        return len(chunks)
    except Exception as e:
        logger.error(f"Error adding to ChromaDB: {e}")
        return 0


def query_knowledge_base(query: str, n_results: int = 3) -> Tuple[List[str], List[str], List[float]]:
    """
    Query the knowledge base with a user query.
    Returns (documents, sources, distances)
    """
    _, collection = _get_chroma()
    if collection is None:
        return [], [], []

    try:
        count = collection.count()
        if count == 0:
            return [], [], []

        query_embedding = _get_embeddings([query])[0]
        
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=min(n_results, count),
            include=["documents", "metadatas", "distances"]
        )

        docs = results["documents"][0] if results["documents"] else []
        metadatas = results["metadatas"][0] if results["metadatas"] else []
        distances = results["distances"][0] if results["distances"] else []

        sources = [m.get("filename", "unknown") for m in metadatas]

        # Filter by relevance threshold (cosine distance < 0.7)
        filtered = [(d, s, dist) for d, s, dist in zip(docs, sources, distances) if dist < 0.7]
        
        if not filtered:
            return [], [], []
        
        docs_f, sources_f, dists_f = zip(*filtered) if filtered else ([], [], [])
        return list(docs_f), list(sources_f), list(dists_f)

    except Exception as e:
        logger.error(f"ChromaDB query error: {e}")
        return [], [], []


def delete_document(doc_id: str) -> bool:
    """Delete a document from the vector store"""
    _, collection = _get_chroma()
    if collection is None:
        return False
    try:
        existing = collection.get(where={"doc_id": doc_id})
        if existing["ids"]:
            collection.delete(ids=existing["ids"])
        return True
    except Exception as e:
        logger.error(f"Error deleting document: {e}")
        return False


def get_collection_stats() -> dict:
    """Get stats about the knowledge base"""
    _, collection = _get_chroma()
    if collection is None:
        return {"total_chunks": 0, "status": "unavailable"}
    try:
        count = collection.count()
        return {"total_chunks": count, "status": "available"}
    except Exception as e:
        return {"total_chunks": 0, "status": "error", "error": str(e)}
