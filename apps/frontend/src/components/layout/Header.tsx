import { useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Activity, Wifi, WifiOff } from 'lucide-react'
import { adminApi } from '../../api'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/pipeline': 'Knowledge Pipeline',
  '/graph': 'Knowledge Graph',
  '/documents': 'Documents',
  '/wiki': 'LLM Wiki',
  '/wiki/review': 'Review Queue',
  '/chat': 'Chat',
  '/sessions': 'Chat Sessions',
  '/training': 'Training Data Lab',
  '/quality': 'Answer Quality Monitor',
  '/gaps': 'Knowledge Gaps',
  '/admin': 'Admin & System Status',
  '/settings': 'Settings',
}

export default function Header() {
  const location = useLocation()
  const title = PAGE_TITLES[location.pathname] || 'LLM Wiki Knowledge OS'

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: adminApi.getHealth,
    refetchInterval: 30_000,
    retry: false,
  })

  const isHealthy = health?.status === 'ok'

  return (
    <header className="h-14 flex-shrink-0 flex items-center justify-between px-6 bg-surface-900/80 border-b border-slate-700/60 backdrop-blur-sm">
      <h1 className="text-sm font-semibold text-slate-100">{title}</h1>

      <div className="flex items-center gap-4">
        {/* System health indicator */}
        <div className="flex items-center gap-1.5">
          {isHealthy ? (
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-red-400" />
          )}
          <span className={`text-xs font-medium ${isHealthy ? 'text-emerald-400' : 'text-red-400'}`}>
            {isHealthy ? 'All systems online' : 'System degraded'}
          </span>
        </div>

        <div className="w-px h-4 bg-slate-700" />

        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Activity className="w-3.5 h-3.5" />
          <span>Local · No cloud</span>
        </div>
      </div>
    </header>
  )
}
