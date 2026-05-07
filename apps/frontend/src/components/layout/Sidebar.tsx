import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, GitBranch, Network, FileText, BookOpen,
  ClipboardCheck, MessageSquare, History, FlaskConical,
  BarChart3, AlertTriangle, Settings, Shield, ChevronLeft,
  Brain, Cpu
} from 'lucide-react'
import { useAppStore } from '../../stores/appStore'

const navGroups = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { to: '/pipeline', icon: GitBranch, label: 'Knowledge Pipeline' },
      { to: '/graph', icon: Network, label: 'Knowledge Graph' },
    ],
  },
  {
    label: 'Knowledge',
    items: [
      { to: '/documents', icon: FileText, label: 'Documents' },
      { to: '/wiki', icon: BookOpen, label: 'LLM Wiki' },
      { to: '/wiki/review', icon: ClipboardCheck, label: 'Review Queue' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/chat', icon: MessageSquare, label: 'Chat' },
      { to: '/sessions', icon: History, label: 'Sessions' },
    ],
  },
  {
    label: 'Quality & Training',
    items: [
      { to: '/training', icon: FlaskConical, label: 'Training Data Lab' },
      { to: '/quality', icon: BarChart3, label: 'Answer Quality' },
      { to: '/gaps', icon: AlertTriangle, label: 'Knowledge Gaps' },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/admin', icon: Shield, label: 'Admin Status' },
      { to: '/settings', icon: Settings, label: 'Settings' },
    ],
  },
]

export default function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useAppStore()

  return (
    <aside
      className={`fixed left-0 top-0 h-full z-30 flex flex-col bg-surface-900 border-r border-slate-700/60 transition-all duration-200 ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700/60">
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-brand-500/20 flex items-center justify-center">
          <Brain className="w-4 h-4 text-brand-400" />
        </div>
        {!sidebarCollapsed && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-100 truncate">LLM Wiki</p>
            <p className="text-[10px] text-slate-500 truncate">Knowledge OS v0.1.0</p>
          </div>
        )}
        <button
          onClick={toggleSidebar}
          className="ml-auto p-1 rounded-md text-slate-500 hover:text-slate-300 hover:bg-surface-800 transition-colors"
        >
          <ChevronLeft className={`w-4 h-4 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!sidebarCollapsed && (
              <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    isActive ? 'nav-link-active' : 'nav-link'
                  }
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <item.icon className="w-4 h-4 flex-shrink-0" />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      {!sidebarCollapsed && (
        <div className="px-4 py-3 border-t border-slate-700/60">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Cpu className="w-3 h-3" />
            <span className="truncate">Local · Ollama · Qdrant</span>
          </div>
        </div>
      )}
    </aside>
  )
}
