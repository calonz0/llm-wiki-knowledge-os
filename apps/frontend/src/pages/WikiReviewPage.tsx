import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { CheckCircle, XCircle, Edit3, RefreshCw, ChevronDown, ChevronUp, Star } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { wikiApi } from '../api'
import StatusBadge from '../components/ui/StatusBadge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import EmptyState from '../components/ui/EmptyState'
import { BookOpen } from 'lucide-react'

function ReviewCard({ entry, onApprove, onReject, approving, rejecting }: any) {
  const [expanded, setExpanded] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectInput, setShowRejectInput] = useState(false)

  const confidence = Math.round((entry.confidence || 0) * 100)
  const confColor = confidence >= 80 ? 'text-emerald-400' : confidence >= 60 ? 'text-amber-400' : 'text-red-400'

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="card-header flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-1">
            <span className="badge badge-yellow">{entry.type?.replace(/_/g, ' ')}</span>
            <StatusBadge status={entry.status} />
            <span className={`text-sm font-semibold ${confColor}`}>
              <Star className="w-3 h-3 inline mr-0.5" />
              {confidence}% confidence
            </span>
          </div>
          <h3 className="text-base font-semibold text-slate-100">{entry.title}</h3>
          {entry.product_name && (
            <p className="text-xs text-slate-500 mt-0.5">
              {entry.brand} · {entry.product_name} · {entry.category}
            </p>
          )}
        </div>
        <button onClick={() => setExpanded((e) => !e)} className="btn-ghost">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Summary always visible */}
      <div className="px-6 py-3 border-b border-slate-700/40">
        <p className="text-sm text-slate-300">{entry.summary}</p>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="px-6 py-4 space-y-4 border-b border-slate-700/40">
          {entry.plain_text && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wider">Plain Text Content</p>
              <div className="bg-surface-950 rounded-lg p-4 text-sm text-slate-300 whitespace-pre-wrap max-h-64 overflow-y-auto font-mono text-xs">
                {entry.plain_text}
              </div>
            </div>
          )}
          {entry.content && Object.keys(entry.content).length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wider">Structured Content</p>
              <pre className="bg-surface-950 rounded-lg p-4 text-xs text-slate-300 overflow-x-auto max-h-48">
                {JSON.stringify(entry.content, null, 2)}
              </pre>
            </div>
          )}
          {entry.sources?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 mb-2 uppercase tracking-wider">Source Excerpts</p>
              <div className="space-y-2">
                {entry.sources.map((src: any, i: number) => (
                  <div key={i} className="bg-surface-950 rounded-lg p-3 text-xs text-slate-400 border-l-2 border-brand-500/30">
                    {src.source_text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="px-6 py-3 flex items-center gap-3 flex-wrap">
        <button
          onClick={() => onApprove(entry.id)}
          disabled={approving}
          className="btn-primary disabled:opacity-50"
        >
          {approving ? <LoadingSpinner size="sm" /> : <CheckCircle className="w-4 h-4" />}
          Approve & Index
        </button>
        <Link to={`/wiki/${entry.id}/edit`} className="btn-secondary">
          <Edit3 className="w-4 h-4" />
          Edit
        </Link>
        {!showRejectInput ? (
          <button onClick={() => setShowRejectInput(true)} className="btn-danger">
            <XCircle className="w-4 h-4" />
            Reject
          </button>
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <input
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Rejection reason (optional)"
              className="input text-sm flex-1"
            />
            <button
              onClick={() => { onReject(entry.id, rejectReason); setShowRejectInput(false) }}
              disabled={rejecting}
              className="btn-danger"
            >
              Confirm
            </button>
            <button onClick={() => setShowRejectInput(false)} className="btn-ghost">Cancel</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function WikiReviewPage() {
  const qc = useQueryClient()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['wiki-review-queue'],
    queryFn: () => wikiApi.reviewQueue(),
    refetchInterval: 15_000,
  })

  const approveMutation = useMutation({
    mutationFn: wikiApi.approve,
    onSuccess: () => { toast.success('Approved and indexed'); qc.invalidateQueries({ queryKey: ['wiki-review-queue'] }) },
    onError: (e: Error) => toast.error(e.message),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => wikiApi.reject(id, reason),
    onSuccess: () => { toast.success('Rejected'); qc.invalidateQueries({ queryKey: ['wiki-review-queue'] }) },
  })

  const entries = data?.entries || []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-400">
            {entries.length} entries awaiting human review
          </p>
        </div>
        <button onClick={() => refetch()} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Review queue is empty"
          description="All wiki entries have been reviewed. Generate more from your documents."
          action={<Link to="/documents" className="btn-primary">Go to Documents</Link>}
        />
      ) : (
        <div className="space-y-4">
          {entries.map((entry: any) => (
            <ReviewCard
              key={entry.id}
              entry={entry}
              onApprove={(id: string) => approveMutation.mutate(id)}
              onReject={(id: string, reason: string) => rejectMutation.mutate({ id, reason })}
              approving={approveMutation.isPending && approveMutation.variables === entry.id}
              rejecting={rejectMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  )
}
