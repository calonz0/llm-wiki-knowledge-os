import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import { Upload, RefreshCw, BookOpen, Trash2, Eye, FileText, Filter } from 'lucide-react'
import toast from 'react-hot-toast'
import { documentsApi } from '../api'
import StatusBadge from '../components/ui/StatusBadge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import EmptyState from '../components/ui/EmptyState'
import { formatDistanceToNow } from 'date-fns'

function formatBytes(bytes: number) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function DocumentsPage() {
  const [filter, setFilter] = useState('')
  const [category, setCategory] = useState('')
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const qc = useQueryClient()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['documents', filter, category],
    queryFn: () => documentsApi.list({ status: filter || undefined, category: category || undefined }),
  })

  const uploadMutation = useMutation({
    mutationFn: ({ file, cat }: { file: File; cat: string }) =>
      documentsApi.upload(file, cat),
    onSuccess: () => {
      toast.success('Document uploaded and queued for processing')
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const reprocessMutation = useMutation({
    mutationFn: documentsApi.reprocess,
    onSuccess: () => {
      toast.success('Document queued for reprocessing')
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: documentsApi.delete,
    onSuccess: () => {
      toast.success('Document deleted')
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
  })

  const onDrop = useCallback((files: File[]) => {
    files.forEach((file) => uploadMutation.mutate({ file, cat: category || 'general' }))
  }, [category, uploadMutation])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'text/plain': ['.txt'],
      'text/csv': ['.csv'],
      'text/markdown': ['.md'],
    },
    multiple: true,
  })

  const handleGenerateWiki = async (id: string) => {
    setGeneratingId(id)
    try {
      const result = await documentsApi.generateWiki(id)
      toast.success(`Generated ${result.entries_created} wiki entries (${(result.wiki_generation_ms / 1000).toFixed(1)}s)`)
      qc.invalidateQueries({ queryKey: ['wiki'] })
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setGeneratingId(null)
    }
  }

  const docs = data?.documents || []

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-brand-400 bg-brand-500/5'
            : 'border-slate-700 hover:border-slate-600 hover:bg-surface-900/50'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-8 h-8 text-slate-500 mx-auto mb-3" />
        <p className="text-sm font-medium text-slate-300">
          {isDragActive ? 'Drop files here' : 'Drag & drop files or click to browse'}
        </p>
        <p className="text-xs text-slate-500 mt-1">PDF, DOCX, XLSX, TXT, CSV, MD — up to 100 MB</p>
        {uploadMutation.isPending && (
          <div className="mt-3 flex items-center justify-center gap-2 text-sm text-brand-400">
            <LoadingSpinner size="sm" />
            Uploading...
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="input w-auto text-sm py-1.5"
          >
            <option value="">All statuses</option>
            {['uploaded', 'processing', 'indexed', 'failed', 'archived'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Filter by category..."
          className="input w-48 text-sm py-1.5"
        />
        <button onClick={() => refetch()} className="btn-ghost">
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
        <span className="ml-auto text-xs text-slate-500">{data?.total || 0} documents</span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <LoadingSpinner size="lg" />
          </div>
        ) : docs.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No documents yet"
            description="Upload PDF, DOCX, XLSX, or TXT files to start building your knowledge base."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/60">
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">File</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Size</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Chunks</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Uploaded</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40">
                {docs.map((doc: any) => (
                  <tr key={doc.id} className="table-row-hover">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-500 flex-shrink-0" />
                        <span className="text-slate-200 font-medium truncate max-w-xs">
                          {doc.original_filename}
                        </span>
                      </div>
                      {doc.error_message && (
                        <p className="text-xs text-red-400 mt-0.5 ml-6">{doc.error_message}</p>
                      )}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={doc.status} /></td>
                    <td className="px-4 py-3">
                      <span className="text-slate-400">{doc.category || '—'}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{formatBytes(doc.file_size)}</td>
                    <td className="px-4 py-3 text-slate-400">{doc.chunk_count || 0}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => reprocessMutation.mutate(doc.id)}
                          className="btn-ghost py-1 px-2 text-xs"
                          title="Reprocess"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleGenerateWiki(doc.id)}
                          disabled={generatingId === doc.id || doc.status !== 'indexed'}
                          className="btn-ghost py-1 px-2 text-xs disabled:opacity-40"
                          title="Generate Wiki Entries"
                        >
                          {generatingId === doc.id ? (
                            <LoadingSpinner size="sm" />
                          ) : (
                            <BookOpen className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Delete this document?')) deleteMutation.mutate(doc.id)
                          }}
                          className="btn-ghost py-1 px-2 text-xs text-red-400 hover:text-red-300"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
