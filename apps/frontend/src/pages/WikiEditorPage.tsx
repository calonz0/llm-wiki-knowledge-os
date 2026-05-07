import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Save, CheckCircle, XCircle, ArrowLeft, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import { wikiApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import StatusBadge from '../components/ui/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

const WIKI_TYPES = [
  'product_profile', 'technical_spec_summary', 'troubleshooting_guide',
  'faq_entry', 'compatibility_note', 'warranty_policy', 'return_policy',
  'customer_service_script', 'known_issue', 'setup_guide',
  'internal_procedure', 'sales_recommendation', 'comparison_guide',
]

export default function WikiEditorPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['wiki-entry', id],
    queryFn: () => wikiApi.get(id!),
    enabled: !!id,
  })

  const [form, setForm] = useState({
    title: '', type: 'faq_entry', summary: '',
    productName: '', brand: '', category: '', plainText: '',
    confidence: 0.7,
  })
  const [contentJson, setContentJson] = useState('{}')
  const [jsonError, setJsonError] = useState('')

  useEffect(() => {
    if (data?.entry) {
      const e = data.entry
      setForm({
        title: e.title || '',
        type: e.type || 'faq_entry',
        summary: e.summary || '',
        productName: e.product_name || '',
        brand: e.brand || '',
        category: e.category || '',
        plainText: e.plain_text || '',
        confidence: e.confidence || 0.7,
      })
      setContentJson(JSON.stringify(e.content || {}, null, 2))
    }
  }, [data])

  const updateMutation = useMutation({
    mutationFn: (d: any) => wikiApi.update(id!, d),
    onSuccess: () => { toast.success('Saved'); qc.invalidateQueries({ queryKey: ['wiki-entry', id] }) },
    onError: (e: Error) => toast.error(e.message),
  })

  const approveMutation = useMutation({
    mutationFn: () => wikiApi.approve(id!),
    onSuccess: () => { toast.success('Approved & indexed'); qc.invalidateQueries({ queryKey: ['wiki-entry', id] }); navigate('/wiki') },
  })

  const rejectMutation = useMutation({
    mutationFn: () => wikiApi.reject(id!),
    onSuccess: () => { toast.success('Rejected'); navigate('/wiki/review') },
  })

  const handleSave = () => {
    try {
      const content = JSON.parse(contentJson)
      setJsonError('')
      updateMutation.mutate({ ...form, content })
    } catch {
      setJsonError('Invalid JSON in structured content')
    }
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>
  }

  const entry = data?.entry

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="btn-ghost">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-slate-100">{entry?.title || 'New Wiki Entry'}</h2>
          <div className="flex items-center gap-2 mt-0.5">
            {entry && <StatusBadge status={entry.status} />}
            <span className="text-xs text-slate-500">Version {entry?.version || 1}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleSave} disabled={updateMutation.isPending} className="btn-secondary">
            {updateMutation.isPending ? <LoadingSpinner size="sm" /> : <Save className="w-4 h-4" />}
            Save
          </button>
          <button onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending} className="btn-primary">
            <CheckCircle className="w-4 h-4" />
            Approve
          </button>
          <button onClick={() => rejectMutation.mutate()} className="btn-danger">
            <XCircle className="w-4 h-4" />
            Reject
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Main editor */}
        <div className="col-span-2 space-y-4">
          <div className="card p-5 space-y-4">
            <div>
              <label className="label">Title</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input">
                  {WIKI_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Confidence (0–1)</label>
                <input
                  type="number" min="0" max="1" step="0.05"
                  value={form.confidence}
                  onChange={(e) => setForm({ ...form, confidence: parseFloat(e.target.value) })}
                  className="input"
                />
              </div>
            </div>
            <div>
              <label className="label">Summary</label>
              <textarea
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                rows={3}
                className="input resize-none"
              />
            </div>
            <div>
              <label className="label">Plain Text (used for chat retrieval)</label>
              <textarea
                value={form.plainText}
                onChange={(e) => setForm({ ...form, plainText: e.target.value })}
                rows={6}
                className="input resize-none font-mono text-xs"
              />
            </div>
            <div>
              <label className="label">Structured Content (JSON)</label>
              <textarea
                value={contentJson}
                onChange={(e) => { setContentJson(e.target.value); setJsonError('') }}
                rows={8}
                className={`input resize-none font-mono text-xs ${jsonError ? 'border-red-500' : ''}`}
              />
              {jsonError && <p className="text-xs text-red-400 mt-1">{jsonError}</p>}
            </div>
          </div>
        </div>

        {/* Sidebar metadata */}
        <div className="space-y-4">
          <div className="card p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Metadata</p>
            <div>
              <label className="label">Product Name</label>
              <input value={form.productName} onChange={(e) => setForm({ ...form, productName: e.target.value })} className="input text-sm" />
            </div>
            <div>
              <label className="label">Brand</label>
              <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="input text-sm" />
            </div>
            <div>
              <label className="label">Category</label>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input text-sm" />
            </div>
          </div>

          {/* Version history */}
          {data?.versions?.length > 0 && (
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Version History</p>
              <div className="space-y-2">
                {data.versions.slice(0, 5).map((v: any) => (
                  <div key={v.id} className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>v{v.version}</span>
                    <span className="text-slate-600">
                      {formatDistanceToNow(new Date(v.created_at), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Review events */}
          {data?.reviewEvents?.length > 0 && (
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Review History</p>
              <div className="space-y-2">
                {data.reviewEvents.slice(0, 5).map((ev: any) => (
                  <div key={ev.id} className="text-xs">
                    <span className="text-slate-400 capitalize">{ev.event_type}</span>
                    <span className="text-slate-600 ml-2">
                      {formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}
                    </span>
                    {ev.notes && <p className="text-slate-500 mt-0.5">{ev.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
