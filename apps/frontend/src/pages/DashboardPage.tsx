import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  FileText, BookOpen, MessageSquare, FlaskConical, AlertTriangle,
  Network, Clock, TrendingUp, ArrowRight, ShieldCheck, Database
} from 'lucide-react'
import { adminApi, graphApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import StatusBadge from '../components/ui/StatusBadge'

function StatCard({ icon: Icon, label, value, sub, color = 'text-brand-400', link }: {
  icon: React.ElementType
  label: string
  value: string | number
  sub?: string
  color?: string
  link?: string
}) {
  const inner = (
    <div className="stat-card group hover:border-slate-600 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className={`w-9 h-9 rounded-lg bg-surface-800 flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4" />
        </div>
        {link && <ArrowRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-400 transition-colors" />}
      </div>
      <div className="stat-value">{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-0.5">{sub}</div>}
    </div>
  )
  return link ? <Link to={link}>{inner}</Link> : inner
}

function ServiceDot({ status }: { status: string }) {
  return (
    <div className={`w-2 h-2 rounded-full ${status === 'healthy' ? 'bg-emerald-400' : 'bg-red-400'}`} />
  )
}

export default function DashboardPage() {
  const { data: status, isLoading } = useQuery({
    queryKey: ['admin-status'],
    queryFn: adminApi.getStatus,
    refetchInterval: 30_000,
  })

  const { data: graphStats } = useQuery({
    queryKey: ['graph-stats'],
    queryFn: graphApi.getStats,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const docs = status?.documents || {}
  const wiki = status?.wiki || {}
  const quality = status?.quality || {}
  const graph = graphStats || status?.graph || {}
  const services = status?.services || {}

  const coverageScore = (() => {
    const indexed = parseInt(docs.indexed || 0)
    const approved = parseInt(wiki.approved || 0)
    const total = parseInt(docs.total || 1)
    const totalWiki = parseInt(wiki.total || 1)
    if (total === 0) return 0
    const docScore = (indexed / Math.max(total, 1)) * 40
    const wikiScore = (approved / Math.max(totalWiki, 1)) * 60
    return Math.min(100, Math.round(docScore + wikiScore))
  })()

  return (
    <div className="space-y-6">
      {/* Top stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FileText} label="Total Documents" value={docs.total || 0}
          sub={`${docs.indexed || 0} indexed`} link="/documents" color="text-blue-400" />
        <StatCard icon={BookOpen} label="Wiki Entries" value={wiki.total || 0}
          sub={`${wiki.approved || 0} approved`} link="/wiki" color="text-purple-400" />
        <StatCard icon={ClockIcon} label="Pending Review" value={wiki.pending_review || 0}
          sub="wiki entries" link="/wiki/review" color="text-amber-400" />
        <StatCard icon={FlaskConical} label="Training Examples" value={quality.total_feedback || 0}
          sub="collected" link="/training" color="text-emerald-400" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={MessageSquare} label="Chat Sessions" value={quality.total_answers ? '—' : 0}
          link="/sessions" color="text-cyan-400" />
        <StatCard icon={AlertTriangle} label="Knowledge Gaps" value="—"
          sub="open gaps" link="/gaps" color="text-orange-400" />
        <StatCard icon={Network} label="Graph Nodes" value={graph.node_count || 0}
          sub={`${graph.edge_count || 0} connections`} link="/graph" color="text-indigo-400" />
        <StatCard icon={TrendingUp} label="Coverage Score" value={`${coverageScore}%`}
          sub="knowledge coverage" color="text-emerald-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Services */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <span className="section-title text-sm">System Services</span>
            <ShieldCheck className="w-4 h-4 text-slate-500" />
          </div>
          <div className="card-body space-y-3">
            {Object.entries(services).map(([name, svc]: [string, any]) => (
              <div key={name} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ServiceDot status={svc.status} />
                  <span className="text-sm text-slate-300 capitalize">{name}</span>
                </div>
                <StatusBadge status={svc.status} />
              </div>
            ))}
            {Object.keys(services).length === 0 && (
              <p className="text-sm text-slate-500">Checking services...</p>
            )}
          </div>
        </div>

        {/* Active Models */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <span className="section-title text-sm">Active Models</span>
            <Database className="w-4 h-4 text-slate-500" />
          </div>
          <div className="card-body space-y-4">
            <div>
              <p className="text-xs text-slate-500 mb-1">LLM Model</p>
              <p className="text-sm font-mono text-emerald-400">{status?.models?.active_llm || 'Not configured'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Embedding Model</p>
              <p className="text-sm font-mono text-blue-400">{status?.models?.active_embedding || 'Not configured'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Available Models</p>
              <p className="text-sm text-slate-400">{status?.models?.available?.length || 0} loaded in Ollama</p>
            </div>
            <div className="pt-1 border-t border-slate-700/50">
              <p className="text-xs text-slate-600">Running 100% locally · No cloud APIs</p>
            </div>
          </div>
        </div>

        {/* Quality Summary */}
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <span className="section-title text-sm">Answer Quality</span>
            <Link to="/quality" className="text-xs text-brand-400 hover:text-brand-300">View all →</Link>
          </div>
          <div className="card-body space-y-3">
            {[
              { label: 'Helpful', count: quality.helpful_count, color: 'text-emerald-400' },
              { label: 'Not Helpful', count: quality.not_helpful_count, color: 'text-red-400' },
              { label: 'Wrong Source', count: quality.wrong_source_count, color: 'text-orange-400' },
              { label: 'Missing Info', count: quality.missing_info_count, color: 'text-amber-400' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between">
                <span className="text-sm text-slate-400">{item.label}</span>
                <span className={`text-sm font-semibold ${item.color}`}>{item.count || 0}</span>
              </div>
            ))}
            {quality.avg_total_ms && (
              <div className="pt-2 border-t border-slate-700/50">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="w-3 h-3" />
                  Avg response: {quality.avg_total_ms}ms
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Knowledge Pipeline Quick View */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <span className="section-title text-sm">Knowledge Lifecycle</span>
          <Link to="/pipeline" className="text-xs text-brand-400 hover:text-brand-300">Full pipeline →</Link>
        </div>
        <div className="card-body">
          <div className="flex items-center gap-1 overflow-x-auto pb-2">
            {[
              { label: 'Raw Documents', value: docs.total || 0, color: 'bg-blue-500/20 text-blue-300 border-blue-500/30' },
              { label: 'Indexed Chunks', value: '—', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
              { label: 'Wiki Drafts', value: wiki.draft || 0, color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
              { label: 'In Review', value: wiki.pending_review || 0, color: 'bg-orange-500/20 text-orange-300 border-orange-500/30' },
              { label: 'Approved', value: wiki.approved || 0, color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
              { label: 'Graph Nodes', value: graph.node_count || 0, color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' },
              { label: 'Training Data', value: quality.total_feedback || 0, color: 'bg-pink-500/20 text-pink-300 border-pink-500/30' },
            ].map((stage, i, arr) => (
              <React.Fragment key={stage.label}>
                <div className={`flex-shrink-0 px-4 py-3 rounded-xl border text-center min-w-[110px] ${stage.color}`}>
                  <div className="text-xl font-bold">{stage.value}</div>
                  <div className="text-[10px] mt-0.5 opacity-80">{stage.label}</div>
                </div>
                {i < arr.length - 1 && (
                  <ArrowRight className="w-4 h-4 flex-shrink-0 text-slate-600" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return <Clock className={className} />
}
