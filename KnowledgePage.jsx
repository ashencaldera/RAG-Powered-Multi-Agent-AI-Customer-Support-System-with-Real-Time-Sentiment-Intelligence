import { useState, useEffect, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { getDocuments, uploadDocument, deleteDocument } from '../api/client'
import {
  Upload, FileText, Trash2, Database, CheckCircle,
  AlertCircle, Clock, Zap, RefreshCw
} from 'lucide-react'
import { formatDate, formatFileSize } from '../utils/helpers'

const FILE_TYPES = { 'text/plain': ['.txt'], 'application/pdf': ['.pdf'], 'text/markdown': ['.md'] }

export default function KnowledgePage() {
  const [docs, setDocs]         = useState([])
  const [stats, setStats]       = useState(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress]  = useState(0)
  const [uploadResult, setUploadResult] = useState(null)
  const [error, setError]        = useState(null)
  const [loading, setLoading]    = useState(true)
  const [deleting, setDeleting]  = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const data = await getDocuments()
      setDocs(data.documents || [])
      setStats({
        total_documents: data.total_documents,
        total_chunks: data.total_chunks,
        vector_db_status: data.vector_db_status,
      })
    } catch (e) {
      setError('Failed to load documents')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const handleUpload = async (files) => {
    if (!files?.length) return
    const file = files[0]
    setUploading(true)
    setProgress(0)
    setError(null)
    setUploadResult(null)

    try {
      const result = await uploadDocument(file, setProgress)
      setUploadResult(result)
      await load()
    } catch (e) {
      setError(e.message)
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const handleDelete = async (docId, filename) => {
    if (!window.confirm(`Delete "${filename}" from knowledge base?`)) return
    setDeleting(docId)
    try {
      await deleteDocument(docId)
      setDocs(prev => prev.filter(d => d.doc_id !== docId))
      setStats(prev => prev ? { ...prev, total_documents: prev.total_documents - 1 } : prev)
    } catch (e) {
      setError('Failed to delete document')
    } finally {
      setDeleting(null)
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleUpload,
    accept: FILE_TYPES,
    maxFiles: 1,
    disabled: uploading,
  })

  return (
    <div style={S.page}>
      {/* Header */}
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Knowledge Base</h1>
          <div style={S.sub}>RAG-powered document retrieval system</div>
        </div>
        <button style={S.refreshBtn} onClick={load} disabled={loading}>
          <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      <div style={S.content}>
        {/* Stats row */}
        {stats && (
          <div style={S.statsRow}>
            <div style={S.stat}>
              <FileText size={16} color="var(--accent)" />
              <div>
                <div style={S.statVal}>{stats.total_documents}</div>
                <div style={S.statLabel}>Documents</div>
              </div>
            </div>
            <div style={S.stat}>
              <Database size={16} color="var(--accent-2)" />
              <div>
                <div style={{ ...S.statVal, color: 'var(--accent-2)' }}>{stats.total_chunks}</div>
                <div style={S.statLabel}>Vector Chunks</div>
              </div>
            </div>
            <div style={S.stat}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: stats.vector_db_status === 'available' ? 'var(--success)' : 'var(--warning)',
                boxShadow: `0 0 6px ${stats.vector_db_status === 'available' ? 'var(--success)' : 'var(--warning)'}`,
                animation: 'pulse-dot 2s ease infinite',
              }} />
              <div>
                <div style={{ ...S.statVal, color: stats.vector_db_status === 'available' ? 'var(--success)' : 'var(--warning)', fontSize: 13 }}>
                  {stats.vector_db_status}
                </div>
                <div style={S.statLabel}>Vector DB</div>
              </div>
            </div>
          </div>
        )}

        {/* Drop zone */}
        <div {...getRootProps()} style={{
          ...S.dropzone,
          ...(isDragActive ? S.dropzoneActive : {}),
          ...(uploading ? S.dropzoneDisabled : {}),
        }}>
          <input {...getInputProps()} />
          {uploading ? (
            <div style={S.uploadProgress}>
              <div style={S.progressTrack}>
                <div style={{ ...S.progressBar, width: `${progress}%` }} />
              </div>
              <span style={S.uploadText}>Uploading & indexing... {progress}%</span>
            </div>
          ) : (
            <>
              <div style={S.dropIcon}>
                <Upload size={22} color={isDragActive ? 'var(--accent)' : 'var(--text-muted)'} />
              </div>
              <div style={S.dropTitle}>
                {isDragActive ? 'Drop to upload' : 'Upload document to knowledge base'}
              </div>
              <div style={S.dropSub}>Supports .txt, .pdf, .md files up to 10MB</div>
            </>
          )}
        </div>

        {/* Result / error banners */}
        {uploadResult && (
          <div style={S.successBanner}>
            <CheckCircle size={15} />
            {uploadResult.message}
          </div>
        )}
        {error && (
          <div style={S.errorBanner}>
            <AlertCircle size={15} />
            {error}
            <button style={S.errorClose} onClick={() => setError(null)}>×</button>
          </div>
        )}

        {/* Document list */}
        <div style={S.sectionTitle}>
          Indexed Documents
          {loading && <div style={S.spinner} />}
        </div>

        {docs.length === 0 && !loading ? (
          <div style={S.empty}>
            <Database size={36} color="var(--text-muted)" />
            <p>No documents in knowledge base yet.</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Upload FAQs, policy docs, or manuals to enable RAG-powered answers.
            </p>
          </div>
        ) : (
          <div style={S.docList}>
            {docs.map(doc => (
              <div key={doc.doc_id} style={S.docCard}>
                <div style={S.docIconWrap}>
                  <FileText size={18} color="var(--accent)" />
                </div>
                <div style={S.docInfo}>
                  <div style={S.docName}>{doc.filename}</div>
                  <div style={S.docMeta}>
                    <span style={S.docBadge}>{doc.file_type?.toUpperCase()}</span>
                    <span style={S.docChunks}>{doc.chunk_count} chunks</span>
                    <span style={S.docSize}>{formatFileSize(doc.file_size)}</span>
                    <span style={S.docDate}>{formatDate(doc.uploaded_at)}</span>
                  </div>
                  {doc.content_preview && (
                    <div style={S.docPreview}>
                      {doc.content_preview.slice(0, 120)}...
                    </div>
                  )}
                </div>
                <button
                  style={S.deleteBtn}
                  onClick={() => handleDelete(doc.doc_id, doc.filename)}
                  disabled={deleting === doc.doc_id}
                >
                  {deleting === doc.doc_id
                    ? <div style={{ ...S.spinner, width: 13, height: 13 }} />
                    : <Trash2 size={14} />
                  }
                </button>
              </div>
            ))}
          </div>
        )}

        {/* How it works */}
        <div style={S.howCard}>
          <div style={S.howTitle}><Zap size={14} color="var(--accent)" /> How RAG Works</div>
          <div style={S.howSteps}>
            {[
              ['1', 'Document Upload', 'PDF/TXT files are parsed and split into semantic chunks'],
              ['2', 'Vector Indexing', 'Each chunk is converted to a vector embedding and stored in ChromaDB'],
              ['3', 'Semantic Search', "When a customer asks a question, the AI searches for relevant chunks"],
              ['4', 'Grounded Response', 'The AI generates answers using retrieved context for accuracy'],
            ].map(([n, title, desc]) => (
              <div key={n} style={S.howStep}>
                <div style={S.howNum}>{n}</div>
                <div>
                  <div style={S.howStepTitle}>{title}</div>
                  <div style={S.howStepDesc}>{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

const S = {
  page: { display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 20px', borderBottom: '1px solid var(--border)',
    background: 'var(--bg-surface)', flexShrink: 0,
  },
  title: { fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' },
  sub: { fontSize: 11, color: 'var(--text-muted)' },
  refreshBtn: {
    display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)',
    border: '1px solid var(--border)', borderRadius: 8, padding: '7px 14px',
    color: 'var(--text-secondary)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-body)',
  },
  content: { flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 },
  statsRow: {
    display: 'flex', gap: 12,
  },
  stat: {
    flex: 1, display: 'flex', alignItems: 'center', gap: 12,
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: '14px 18px',
  },
  statVal: { fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--accent)' },
  statLabel: { fontSize: 11, color: 'var(--text-muted)' },
  dropzone: {
    border: '2px dashed var(--border)', borderRadius: 'var(--r-xl)',
    padding: '32px 24px', textAlign: 'center', cursor: 'pointer',
    transition: 'all var(--t-base)', background: 'var(--bg-card)',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
  },
  dropzoneActive: {
    borderColor: 'var(--accent)', background: 'var(--accent-dim)',
    boxShadow: '0 0 24px var(--accent-glow)',
  },
  dropzoneDisabled: { opacity: 0.6, cursor: 'not-allowed' },
  dropIcon: {
    width: 52, height: 52, borderRadius: 16,
    background: 'var(--bg-surface)', border: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  dropTitle: { fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' },
  dropSub: { fontSize: 12, color: 'var(--text-muted)' },
  uploadProgress: { width: '100%', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' },
  progressTrack: { width: '100%', height: 5, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' },
  progressBar: { height: '100%', background: 'var(--accent)', borderRadius: 99, transition: 'width 0.3s ease' },
  uploadText: { fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' },
  successBanner: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
    background: 'var(--success-dim)', border: '1px solid rgba(16,185,129,0.2)',
    borderRadius: 10, color: 'var(--success)', fontSize: 13, animation: 'fadeIn 0.3s ease',
  },
  errorBanner: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px',
    background: 'var(--danger-dim)', border: '1px solid rgba(239,68,68,0.2)',
    borderRadius: 10, color: 'var(--danger)', fontSize: 13, animation: 'fadeIn 0.3s ease',
  },
  errorClose: { marginLeft: 'auto', background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', fontSize: 16 },
  sectionTitle: {
    fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600,
    color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8,
  },
  spinner: {
    width: 14, height: 14, border: '2px solid var(--accent)',
    borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite',
  },
  empty: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
    padding: '40px 20px', color: 'var(--text-secondary)', fontSize: 13, textAlign: 'center',
  },
  docList: { display: 'flex', flexDirection: 'column', gap: 8 },
  docCard: {
    display: 'flex', alignItems: 'flex-start', gap: 12,
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: '14px 16px',
    animation: 'fadeIn 0.3s ease both',
  },
  docIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    background: 'var(--accent-dim)', border: '1px solid var(--border-active)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  docInfo: { flex: 1, display: 'flex', flexDirection: 'column', gap: 5 },
  docName: { fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' },
  docMeta: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  docBadge: {
    fontSize: 9, padding: '2px 6px', borderRadius: 4,
    background: 'var(--accent-dim)', color: 'var(--accent)',
    fontFamily: 'var(--font-mono)', fontWeight: 700,
  },
  docChunks: { fontSize: 11, color: 'var(--accent-2)', fontFamily: 'var(--font-mono)' },
  docSize: { fontSize: 11, color: 'var(--text-muted)' },
  docDate: { fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' },
  docPreview: {
    fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5,
    fontStyle: 'italic',
  },
  deleteBtn: {
    width: 30, height: 30, borderRadius: 8, background: 'transparent',
    border: '1px solid var(--border)', color: 'var(--danger)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', flexShrink: 0, transition: 'all var(--t-fast)',
  },
  howCard: {
    background: 'var(--bg-card)', border: '1px solid var(--border)',
    borderRadius: 'var(--r-lg)', padding: '16px 18px',
  },
  howTitle: {
    fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 600,
    color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6,
    marginBottom: 14,
  },
  howSteps: { display: 'flex', flexDirection: 'column', gap: 10 },
  howStep: { display: 'flex', alignItems: 'flex-start', gap: 12 },
  howNum: {
    width: 22, height: 22, borderRadius: '50%', background: 'var(--accent-dim)',
    border: '1px solid var(--border-active)', color: 'var(--accent)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 10, fontWeight: 700, fontFamily: 'var(--font-mono)', flexShrink: 0,
  },
  howStepTitle: { fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 },
  howStepDesc: { fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5 },
}
