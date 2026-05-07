import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { MessageSquare, Clock } from 'lucide-react'
import { chatApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import EmptyState from '../components/ui/EmptyState'
import { formatDistanceToNow } from 'date-fns'

export default function SessionsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn: chatApi.listSessions,
  })

  const sessions = data?.sessions || []

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="flex items-center justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No chat sessions yet"
          description="Start a new conversation in the Chat page."
          action={<Link to="/chat" className="btn-primary">Go to Chat</Link>}
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="card-header">
            <h3 className="section-title text-sm">All Sessions ({sessions.length})</h3>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/60">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Session</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Mode</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Messages</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/40">
              {sessions.map((s: any) => (
                <tr key={s.id} className="table-row-hover">
                  <td className="px-4 py-3">
                    <Link to={`/chat`} className="text-slate-200 hover:text-brand-300 font-medium">
                      {s.title || 'Untitled Session'}
                    </Link>
                    <p className="text-xs text-slate-600 font-mono mt-0.5">{s.id.slice(0, 8)}...</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge badge-indigo">{s.mode}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{s.message_count}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(s.updated_at), { addSuffix: true })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
