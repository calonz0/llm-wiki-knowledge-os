import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Database, Server, Cpu, Activity, RotateCcw, CheckCircle, XCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { adminApi, graphApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import StatusBadge from '../components/ui/StatusBadge'

function ServiceRow({ name, status, details }: { name: string; status: string; details?: string }) {
  const isOk = status === 'healthy'
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-700/40 last:border-0">
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full ${isOk ? 'bg-emerald-400' : 'bg-red-400'}`} />
        <span className="text-sm text-slate-200 capitalize">{name}</span>
        {details && <span className="text-xs text-slate-500">{details}</span>}
      </div>
      <StatusBadge status={status} />
    </div>
  )
}

export default function AdminPage() {
  const qc = useQueryClient()

  const { data: status, isLoading, refetch } = useQuery({
    queryKey: ['admin-status'],
    queryFn: adminApi.getStatus,
    refetchInterval: 15_000,
  })

  const rebuildMutation = useMutation({
    mutationFn: graphApi.rebuild,
    onSuccess: () => { toast.success('Graph rebuilt successfully'); qc.invalidateQueries({ queryKey: ['admin-status'] }) },
    onError: (e: Error) => toast.error(e.message),
  })

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>
  }

  const services = status?.services || {}
  const models = status?.models || {}
  const collections = status?.collections || {}
  const queue = status?.queue || {}
  const graph = status?.graph || {}
  const docs = status?.documents || {}
  const wiki = status?.wiki || {}

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">Real-time system health and infrastructure status</p>
        <button onClick={() => refetch()} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(services).map(([name, svc]: [string, any]) => (
          <div key={name} className={`stat-card border ${svc.status === 'healthy' ? 'border-emerald-500/20' : 'border-red-500/20'}`}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${svc.status === 'healthy' ? 'text-emerald-400 bg-emerald-400/10' : 'text-red-400 bg-red-400/10'}`}>
              {svc.status === 'healthy' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            </div>
            <div className="stat-value capitalize">{name}</div>
            <StatusBadge status={svc.status} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Local Models */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Cpu className="w-4 h-4 text-slate-500" />
            <h3 className="section-title text-sm">Local Models (Ollama)</h3>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-xs text-slate-500 mb-1">Active LLM</p>
              <p className="text-sm font-mono text-emerald-400">{models.active_llm || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Active Embedding</p>
              <p className="text-sm font-mono text-blue-400">{models.active_embedding || '—'}</p>
            </div>
            <div className="pt-2 border-t border-slate-700/40">
              <p className="text-xs text-slate-500 mb-2">Available Models ({models.available?.length || 0})</p>
              <div className="space-y-1">
                {models.available?.map((m: string) => (
                  <div key={m} className="text-xs font-mono text-slate-400 bg-surface-800 px-2 py-1 rounded">{m}</div>
                ))}
                {(!models.available || models.available.length === 0) && (
                  <p className="text-xs text-slate-600">No models found. Run: <code className="font-mono">ollama pull {models.active_llm}</code></p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Qdrant Collections */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Database className="w-4 h-4 text-slate-500" />
            <h3 className="section-title text-sm">Vector Collections</h3>
          </div>
          <div className="space-y-4">
            {[
              { name: 'raw_document_chunks', data: collections.raw_chunks },
              { name: 'llm_wiki_entries', data: collections.wiki_entries },
            ].map((col) => (
              <div key={col.name} className="bg-surface-800 rounded-lg p-3">
                <p className="text-xs font-mono text-brand-400 mb-2">{col.name}</p>
                {col.data ? (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-slate-500">Status</p>
                      <StatusBadge status={col.data.status || 'green'} />
                    </div>
                    <div>
                      <p className="text-slate-500">Points</p>
                      <p className="text-slate-300">{col.data.points_count || 0}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Vectors</p>
                      <p className="text-slate-300">{col.data.vectors_count || 0}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Collection not found</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Queue & Graph */}
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-slate-500" />
              <h3 className="section-title text-sm">Queue Status</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Waiting', value: queue.waiting },
                { label: 'Active', value: queue.active },
                { label: 'Completed', value: queue.completed },
                { label: 'Failed', value: queue.failed, danger: true },
              ].map((q) => (
                <div key={q.label} className="bg-surface-800 rounded-lg p-3 text-center">
                  <div className={`text-xl font-bold ${q.danger && q.value > 0 ? 'text-red-400' : 'text-slate-200'}`}>
                    {q.value ?? '—'}
                  </div>
                  <div className="text-xs text-slate-500">{q.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title text-sm">Knowledge Graph</h3>
              <button
                onClick={() => rebuildMutation.mutate()}
                disabled={rebuildMutation.isPending}
                className="btn-ghost text-xs"
              >
                {rebuildMutation.isPending ? <LoadingSpinner size="sm" /> : <RotateCcw className="w-3.5 h-3.5" />}
                Rebuild
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Nodes', value: graph.node_count },
                { label: 'Edges', value: graph.edge_count },
                { label: 'Documents', value: docs.total },
                { label: 'Wiki Entries', value: wiki.approved },
              ].map((g) => (
                <div key={g.label} className="text-center">
                  <div className="text-xl font-bold text-brand-400">{g.value ?? '—'}</div>
                  <div className="text-xs text-slate-500">{g.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
