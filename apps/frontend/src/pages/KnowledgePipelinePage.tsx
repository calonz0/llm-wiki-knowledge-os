import { useQuery } from '@tanstack/react-query'
import { ArrowRight, FileText, Layers, BookOpen, CheckCircle, Network, MessageSquare, FlaskConical, Database } from 'lucide-react'
import { adminApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import { Link } from 'react-router-dom'

interface PipelineStage {
  id: string
  label: string
  description: string
  icon: React.ElementType
  color: string
  bgColor: string
  count: number | string
  link: string
  substages?: string[]
}

function StageCard({ stage }: { stage: PipelineStage }) {
  return (
    <Link to={stage.link} className="block">
      <div className={`rounded-xl border ${stage.bgColor} p-5 h-full hover:scale-[1.02] transition-transform`}>
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stage.color} bg-black/20`}>
            <stage.icon className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{stage.count}</div>
          </div>
        </div>
        <h3 className="font-semibold text-white mb-1">{stage.label}</h3>
        <p className="text-xs opacity-70 text-white">{stage.description}</p>
        {stage.substages && (
          <div className="mt-3 flex flex-wrap gap-1">
            {stage.substages.map((s) => (
              <span key={s} className="text-[10px] bg-black/20 text-white/80 px-2 py-0.5 rounded-full">{s}</span>
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}

export default function KnowledgePipelinePage() {
  const { data: status, isLoading } = useQuery({
    queryKey: ['admin-status'],
    queryFn: adminApi.getStatus,
    refetchInterval: 15_000,
  })

  const docs = status?.documents || {}
  const wiki = status?.wiki || {}
  const quality = status?.quality || {}
  const graph = status?.graph || {}

  const stages: PipelineStage[] = [
    {
      id: 'upload',
      label: 'Raw Documents',
      description: 'PDF, DOCX, XLSX, TXT files uploaded to the system',
      icon: FileText,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10 border-blue-500/30',
      count: docs.total || 0,
      link: '/documents',
      substages: ['PDF', 'DOCX', 'XLSX', 'TXT', 'CSV'],
    },
    {
      id: 'chunks',
      label: 'Extracted & Indexed',
      description: 'Text extracted, chunked and embedded into Qdrant vector store',
      icon: Layers,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10 border-cyan-500/30',
      count: docs.indexed || 0,
      link: '/documents',
      substages: ['Parsed', 'Chunked', 'Embedded', 'Indexed'],
    },
    {
      id: 'draft',
      label: 'Wiki Drafts',
      description: 'LLM-generated structured knowledge entries pending review',
      icon: BookOpen,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      count: wiki.draft || 0,
      link: '/wiki',
      substages: ['Generated', 'Needs Review'],
    },
    {
      id: 'review',
      label: 'Human Review',
      description: 'Knowledge entries reviewed, edited and validated by humans',
      icon: CheckCircle,
      color: 'text-orange-400',
      bgColor: 'bg-orange-500/10 border-orange-500/30',
      count: wiki.pending_review || 0,
      link: '/wiki/review',
      substages: ['Approve', 'Edit', 'Reject'],
    },
    {
      id: 'approved',
      label: 'Approved Knowledge',
      description: 'Human-validated wiki entries indexed for chat retrieval',
      icon: Database,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      count: wiki.approved || 0,
      link: '/wiki',
      substages: ['Indexed in Qdrant', 'Ready for Chat'],
    },
    {
      id: 'graph',
      label: 'Knowledge Graph',
      description: 'Nodes and edges connecting all knowledge entities',
      icon: Network,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10 border-purple-500/30',
      count: graph.node_count || 0,
      link: '/graph',
      substages: ['Documents', 'Wiki Entries', 'Gaps', 'Sessions'],
    },
    {
      id: 'chat',
      label: 'Chat Answers',
      description: 'Hybrid RAG queries answered using wiki + document retrieval',
      icon: MessageSquare,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      count: quality.total_answers || 0,
      link: '/chat',
      substages: ['Wiki Search', 'Doc Search', 'Hybrid Rank', 'LLM Generate'],
    },
    {
      id: 'training',
      label: 'Training Data',
      description: 'Feedback, corrections and approvals stored for future fine-tuning',
      icon: FlaskConical,
      color: 'text-pink-400',
      bgColor: 'bg-pink-500/10 border-pink-500/30',
      count: quality.total_feedback || 0,
      link: '/training',
      substages: ['Feedback', 'Corrections', 'Preference Pairs', 'JSONL Export'],
    },
  ]

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><LoadingSpinner size="lg" /></div>
  }

  return (
    <div className="space-y-8">
      <div className="card p-6">
        <p className="text-sm text-slate-400 mb-6">
          The complete knowledge lifecycle from raw documents to training-ready datasets.
          Each stage is automated where possible, with human review at critical decision points.
        </p>

        {/* Pipeline visualization */}
        <div className="flex items-stretch gap-3 overflow-x-auto pb-4">
          {stages.map((stage, i) => (
            <div key={stage.id} className="flex items-center gap-3 flex-shrink-0">
              <div className="w-44">
                <StageCard stage={stage} />
              </div>
              {i < stages.length - 1 && (
                <ArrowRight className="w-5 h-5 text-slate-600 flex-shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Detailed status table */}
      <div className="card overflow-hidden">
        <div className="card-header">
          <h3 className="section-title text-sm">Pipeline Stage Details</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/60">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Stage</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Description</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Count</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Automation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/40">
              {[
                { stage: 'Document Upload', desc: 'File ingestion via UI dropzone', count: docs.total, auto: 'User action → Auto queue' },
                { stage: 'Text Extraction', desc: 'PDF/DOCX/XLSX parsing', count: docs.indexed, auto: 'BullMQ worker (automatic)' },
                { stage: 'Chunking & Embedding', desc: 'Split text, embed with nomic-embed-text', count: docs.indexed, auto: 'Automatic after parse' },
                { stage: 'Wiki Generation', desc: 'LLM generates structured entries', count: wiki.total, auto: 'User-triggered per document' },
                { stage: 'Human Review', desc: 'Approve, edit or reject entries', count: wiki.pending_review, auto: 'Manual review required' },
                { stage: 'Knowledge Indexing', desc: 'Approved entries in Qdrant', count: wiki.approved, auto: 'Automatic on approval' },
                { stage: 'Graph Update', desc: 'Nodes/edges in knowledge graph', count: graph.node_count, auto: 'Automatic on all events' },
                { stage: 'Chat & Retrieval', desc: 'Hybrid RAG answers', count: quality.total_answers, auto: 'User-initiated queries' },
                { stage: 'Feedback & Training', desc: 'Training examples collected', count: quality.total_feedback, auto: 'Automatic from feedback' },
              ].map((row) => (
                <tr key={row.stage} className="table-row-hover">
                  <td className="px-4 py-3 font-medium text-slate-200">{row.stage}</td>
                  <td className="px-4 py-3 text-slate-400">{row.desc}</td>
                  <td className="px-4 py-3">
                    <span className="text-lg font-bold text-brand-400">{row.count || 0}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">{row.auto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
