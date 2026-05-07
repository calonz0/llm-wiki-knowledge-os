import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Plus, Search, Filter, CheckCircle, XCircle, Edit3, RefreshCw, Archive, Trash2, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import { wikiApi } from '../api'
import StatusBadge from '../components/ui/StatusBadge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import EmptyState from '../components/ui/EmptyState'
import { formatDistanceToNow } from 'date-fns'

const WIKI_TYPES = [
  'product_profile', 'technical_spec_summary', 'troubleshooting_guide',
  'faq_entry', 'compatibility_note', 'warranty_policy', 'return_policy',
  'customer_service_script', 'known_issue', 'setup_guide',
  'internal_procedure', 'sales_recommendation', 'comparison_guide',
]

const TYPE_COLORS: Record<string, string> = {
  product_profile: 'badge-blue',
  troubleshooting_guide: 'badge-red',
  faq_entry: 'badge-green',
  warranty_policy: 'badge-purple',
  return_policy: 'badge-purple',
  setup_guide: 'badge-indigo',
  known_issue: 'badge-red',
  technical_spec_summary: 'badge-blue',
  compatibility_note: 'badge-yellow',
  customer_service_script: 'badge-indigo',
  sales_recommendation: 'badge-green',
}

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round((value || 0) * 100)
  const color = pct >= 80 ? 'bg-emerald-400' : pct >= 60 ? 'bg-amber-400' : 'bg-red-400'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-slate-700 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-slate-500 w-8 text-right">{pct}%</span>
    </div>
  )
}

export default function WikiPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['wiki', search, statusFilter, typeFilter],
    queryFn: () => wikiApi.list({
      search: search || undefined,
      status: statusFilter || undefined,
      type: typeFilter || undefined,
    }),
  })

  const approveMutation = useMutation({
    mutationFn: wikiApi.approve,
    onSuccess: () => { toast.success('Wiki entry approved and indexed'); qc.invalidateQueries({ queryKey: ['wiki'] }) },
  })

  const rejectMutation = useMutation({
    mutationFn: (id: string) => wikiApi.reject(id),
    onSuccess: () => { toast.success('Wiki entry rejected'); qc.invalidateQueries({ queryKey: ['wiki'] }) },
  })

  const archiveMutation = useMutation({
    mutationFn: wikiApi.archive,
    onSuccess: () => { toast.success('Archived'); qc.invalidateQueries({ queryKey: ['wiki'] }) },
  })

  const deleteMutation = useMutation({
    mutationFn: wikiApi.delete,
    onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries({ queryKey: ['wiki'] }) },
  })

  const entries = data?.entries || []

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search wiki entries..."
            className="input pl-9 text-sm"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto text-sm py-1.5">
          <option value="">All statuses</option>
          {['draft', 'needs_review', 'approved', 'rejected', 'archived'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input w-auto text-sm py-1.5">
          <option value="">All types</option>
          {WIKI_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
        <span className="text-xs text-slate-500">{data?.total || 0} entries</span>
        <Link to="/wiki/review" className="btn-primary ml-auto">
          <CheckCircle className="w-4 h-4" />
          Review Queue
        </Link>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16"><LoadingSpinner size="lg" /></div>
        ) : entries.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No wiki entries"
            description="Upload a document and click 'Generate Wiki Entries' to start building your knowledge base."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/60">
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Type</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Product</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Confidence</th>
                  <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Created</th>
                  <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40">
                {entries.map((entry: any) => (
                  <tr key={entry.id} className="table-row-hover">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-200 max-w-sm truncate">{entry.title}</div>
                      {entry.summary && <div className="text-xs text-slate-500 mt-0.5 truncate max-w-sm">{entry.summary}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${TYPE_COLORS[entry.type] || 'badge-gray'}`}>
                        {entry.type?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-[120px] truncate">
                      {entry.product_name || entry.brand || '—'}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={entry.status} /></td>
                    <td className="px-4 py-3 w-32"><ConfidenceBar value={entry.confidence} /></td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <Link to={`/wiki/${entry.id}/edit`} className="btn-ghost py-1 px-2 text-xs">
                          <Edit3 className="w-3.5 h-3.5" />
                        </Link>
                        {entry.status === 'needs_review' && (
                          <>
                            <button onClick={() => approveMutation.mutate(entry.id)} className="btn-ghost py-1 px-2 text-xs text-emerald-400">
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => rejectMutation.mutate(entry.id)} className="btn-ghost py-1 px-2 text-xs text-red-400">
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {entry.status === 'approved' && (
                          <button onClick={() => archiveMutation.mutate(entry.id)} className="btn-ghost py-1 px-2 text-xs">
                            <Archive className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button onClick={() => { if (confirm('Delete?')) deleteMutation.mutate(entry.id) }} className="btn-ghost py-1 px-2 text-xs text-red-400">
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
