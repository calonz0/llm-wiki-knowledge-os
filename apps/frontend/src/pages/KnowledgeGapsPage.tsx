import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle, AlertTriangle, Filter, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { gapsApi } from '../api'
import StatusBadge from '../components/ui/StatusBadge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import EmptyState from '../components/ui/EmptyState'
import { formatDistanceToNow } from 'date-fns'

const ACTIONS = [
  { value: 'upload_document', label: 'Upload Document' },
  { value: 'create_wiki_entry', label: 'Create Wiki Entry' },
  { value: 'improve_existing', label: 'Improve Existing Entry' },
  { value: 'review_source', label: 'Review Source' },
]

export default function KnowledgeGapsPage() {
  const [statusFilter, setStatusFilter] = useState('open')
  const qc = useQueryClient()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['gaps', statusFilter],
    queryFn: () => gapsApi.list({ status: statusFilter || undefined }),
    refetchInterval: 30_000,
  })

  const resolveMutation = useMutation({
    mutationFn: gapsApi.resolve,
    onSuccess: () => { toast.success('Gap resolved'); qc.invalidateQueries({ queryKey: ['gaps'] }) },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => gapsApi.update(id, data),
    onSuccess: () => { toast.success('Updated'); qc.invalidateQueries({ queryKey: ['gaps'] }) },
  })

  const gaps = data?.gaps || []

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input w-auto text-sm py-1.5"
          >
            <option value="">All</option>
            <option value="open">Open</option>
            <option value="in_review">In Review</option>
            <option value="resolved">Resolved</option>
            <option value="ignored">Ignored</option>
          </select>
        </div>
        <button onClick={() => refetch()} className="btn-ghost">
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
        <span className="ml-auto text-xs text-slate-500">{gaps.length} gaps</span>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : gaps.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No knowledge gaps detected"
          description="Gaps are automatically detected when chat retrieval confidence is low."
        />
      ) : (
        <div className="space-y-3">
          {gaps.map((gap: any) => (
            <div key={gap.id} className="card overflow-hidden">
              <div className="px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <StatusBadge status={gap.status} />
                      {gap.retrieval_score !== null && (
                        <span className="badge badge-gray">
                          {Math.round((gap.retrieval_score || 0) * 100)}% match
                        </span>
                      )}
                      {gap.category && <span className="badge badge-indigo">{gap.category}</span>}
                    </div>
                    <p className="text-sm font-medium text-slate-200 mb-1">{gap.question}</p>
                    {gap.product_name && (
                      <p className="text-xs text-slate-500">Product: {gap.product_name}</p>
                    )}
                    <div className="flex items-center gap-3 mt-2">
                      <select
                        value={gap.suggested_action || ''}
                        onChange={(e) => updateMutation.mutate({ id: gap.id, data: { suggested_action: e.target.value } })}
                        className="input text-xs py-1 w-auto"
                      >
                        <option value="">Set suggested action...</option>
                        {ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                      </select>
                      {gap.suggested_action && (
                        <span className="badge badge-blue">{gap.suggested_action.replace(/_/g, ' ')}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="text-xs text-slate-600">
                      {formatDistanceToNow(new Date(gap.created_at), { addSuffix: true })}
                    </span>
                    {gap.status === 'open' && (
                      <>
                        <button
                          onClick={() => updateMutation.mutate({ id: gap.id, data: { status: 'in_review' } })}
                          className="btn-secondary text-xs py-1"
                        >
                          Mark In Review
                        </button>
                        <button
                          onClick={() => resolveMutation.mutate(gap.id)}
                          className="btn-ghost text-xs text-emerald-400"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Resolve
                        </button>
                        <button
                          onClick={() => updateMutation.mutate({ id: gap.id, data: { status: 'ignored' } })}
                          className="btn-ghost text-xs text-slate-500"
                        >
                          Ignore
                        </button>
                      </>
                    )}
                    {gap.status === 'in_review' && (
                      <button
                        onClick={() => resolveMutation.mutate(gap.id)}
                        className="btn-primary text-xs"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
