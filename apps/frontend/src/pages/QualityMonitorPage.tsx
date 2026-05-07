import { useQuery } from '@tanstack/react-query'
import { ThumbsUp, ThumbsDown, AlertTriangle, Clock, BarChart3, TrendingUp, HelpCircle } from 'lucide-react'
import { qualityApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import { formatDistanceToNow } from 'date-fns'

function MetricCard({ label, value, icon: Icon, color = 'text-slate-300' }: any) {
  return (
    <div className="stat-card">
      <div className={`w-8 h-8 rounded-lg bg-surface-800 flex items-center justify-center mb-2 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className={`text-2xl font-bold ${color}`}>{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}

export default function QualityMonitorPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['quality-summary'],
    queryFn: qualityApi.getSummary,
    refetchInterval: 30_000,
  })

  const { data: eventsData } = useQuery({
    queryKey: ['quality-events'],
    queryFn: () => qualityApi.getEvents({ limit: 50 }),
  })

  const summary = data?.summary || {}
  const topFailed = data?.top_failed_questions || []
  const events = eventsData?.events || []

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>
  }

  const totalFeedback = (parseInt(summary.helpful_count || 0) + parseInt(summary.not_helpful_count || 0) +
    parseInt(summary.wrong_source_count || 0) + parseInt(summary.missing_info_count || 0))

  const satisfactionRate = totalFeedback > 0
    ? Math.round((parseInt(summary.helpful_count || 0) / totalFeedback) * 100)
    : null

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Helpful Answers" value={summary.helpful_count} icon={ThumbsUp} color="text-emerald-400" />
        <MetricCard label="Not Helpful" value={summary.not_helpful_count} icon={ThumbsDown} color="text-red-400" />
        <MetricCard label="Wrong Source" value={summary.wrong_source_count} icon={AlertTriangle} color="text-orange-400" />
        <MetricCard label="Missing Info" value={summary.missing_info_count} icon={HelpCircle} color="text-amber-400" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <MetricCard
          label="Satisfaction Rate"
          value={satisfactionRate !== null ? `${satisfactionRate}%` : '—'}
          icon={TrendingUp}
          color={satisfactionRate && satisfactionRate > 70 ? 'text-emerald-400' : 'text-amber-400'}
        />
        <MetricCard label="Avg Retrieval" value={summary.avg_retrieval_ms ? `${summary.avg_retrieval_ms}ms` : '—'} icon={Clock} color="text-blue-400" />
        <MetricCard label="Avg Generation" value={summary.avg_generation_ms ? `${summary.avg_generation_ms}ms` : '—'} icon={BarChart3} color="text-purple-400" />
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Top Failed Questions */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="section-title text-sm">Top Failed Questions</h3>
          </div>
          {topFailed.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">No failed questions recorded yet</div>
          ) : (
            <div className="divide-y divide-slate-700/40">
              {topFailed.map((q: any, i: number) => (
                <div key={i} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm text-slate-300 flex-1">{q.question}</p>
                    <span className="badge badge-red flex-shrink-0">{q.failure_count}x</span>
                  </div>
                  {q.labels?.length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {q.labels.map((l: string) => (
                        <span key={l} className="badge badge-gray text-[10px]">{l}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Events */}
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="section-title text-sm">Recent Events</h3>
          </div>
          {events.length === 0 ? (
            <div className="p-6 text-sm text-slate-500 text-center">No events yet</div>
          ) : (
            <div className="divide-y divide-slate-700/40 overflow-y-auto max-h-80">
              {events.map((ev: any) => (
                <div key={ev.id} className="px-4 py-3">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={`badge ${
                      ev.feedback_label === 'helpful' ? 'badge-green' :
                      ev.feedback_label === 'not_helpful' ? 'badge-red' :
                      ev.event_type === 'chat_answer' ? 'badge-blue' : 'badge-gray'
                    }`}>
                      {ev.feedback_label || ev.event_type}
                    </span>
                    <span className="text-xs text-slate-600">
                      {formatDistanceToNow(new Date(ev.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  {ev.question && (
                    <p className="text-xs text-slate-400 truncate">{ev.question}</p>
                  )}
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-600">
                    {ev.retrieval_ms && <span>Retrieval: {ev.retrieval_ms}ms</span>}
                    {ev.generation_ms && <span>Generation: {ev.generation_ms}ms</span>}
                    {ev.retrieval_score && <span>Score: {(ev.retrieval_score * 100).toFixed(0)}%</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
