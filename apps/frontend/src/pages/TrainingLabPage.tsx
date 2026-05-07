import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Download, Database, Plus, FlaskConical, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { trainingApi } from '../api'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import EmptyState from '../components/ui/EmptyState'
import StatusBadge from '../components/ui/StatusBadge'
import { formatDistanceToNow } from 'date-fns'

const FORMATS = [
  { value: 'jsonl_instruction', label: 'JSONL Instruction Tuning', desc: 'Standard instruction/input/output format for SFT' },
  { value: 'qa_pairs', label: 'Q&A Pairs (JSON)', desc: 'Simple question/answer pairs' },
  { value: 'rag_evaluation', label: 'RAG Evaluation (JSON)', desc: 'Context/question/answer triples for RAG eval' },
  { value: 'preference_pairs', label: 'Preference Pairs (JSONL)', desc: 'Chosen/rejected pairs for future DPO-style training' },
]

export default function TrainingLabPage() {
  const [exportForm, setExportForm] = useState({
    name: `Dataset ${new Date().toLocaleDateString()}`,
    description: '',
    format: 'jsonl_instruction',
  })

  const { data: examplesData, isLoading: examplesLoading } = useQuery({
    queryKey: ['training-examples'],
    queryFn: () => trainingApi.listExamples({ limit: 100 }),
  })

  const { data: datasetsData, isLoading: datasetsLoading, refetch } = useQuery({
    queryKey: ['training-datasets'],
    queryFn: trainingApi.listDatasets,
  })

  const exportMutation = useMutation({
    mutationFn: trainingApi.exportDataset,
    onSuccess: (data) => {
      toast.success(`Dataset exported: ${data.dataset.example_count} examples`)
      refetch()
    },
    onError: (e: Error) => toast.error(e.message),
  })

  const examples = examplesData?.examples || []
  const datasets = datasetsData?.datasets || []

  const feedbackCounts = examples.reduce((acc: Record<string, number>, e: any) => {
    const label = e.feedback_label || 'unlabeled'
    acc[label] = (acc[label] || 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Examples', value: examplesData?.total || 0, color: 'text-brand-400' },
          { label: 'Helpful', value: feedbackCounts['helpful'] || 0, color: 'text-emerald-400' },
          { label: 'Corrections', value: (feedbackCounts['not_helpful'] || 0) + (feedbackCounts['wrong_answer'] || 0), color: 'text-amber-400' },
          { label: 'Datasets Exported', value: datasets.length, color: 'text-purple-400' },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className={`stat-value ${s.color}`}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Export Form */}
        <div className="card p-5 space-y-4">
          <h3 className="section-title text-sm">Export Training Dataset</h3>
          <p className="text-xs text-slate-500">
            Export collected examples as training data for future fine-tuning, LoRA or evaluation workflows.
            <span className="text-amber-400 block mt-1">⚠ Actual fine-tuning is a future phase (v0.2+)</span>
          </p>
          <div>
            <label className="label">Dataset Name</label>
            <input
              value={exportForm.name}
              onChange={(e) => setExportForm({ ...exportForm, name: e.target.value })}
              className="input text-sm"
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              value={exportForm.description}
              onChange={(e) => setExportForm({ ...exportForm, description: e.target.value })}
              rows={2}
              className="input text-sm resize-none"
              placeholder="Optional description..."
            />
          </div>
          <div>
            <label className="label">Export Format</label>
            <div className="space-y-2">
              {FORMATS.map((f) => (
                <label key={f.value} className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    value={f.value}
                    checked={exportForm.format === f.value}
                    onChange={() => setExportForm({ ...exportForm, format: f.value })}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm text-slate-200">{f.label}</div>
                    <div className="text-xs text-slate-500">{f.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
          <button
            onClick={() => exportMutation.mutate(exportForm)}
            disabled={exportMutation.isPending}
            className="btn-primary w-full justify-center"
          >
            {exportMutation.isPending ? <LoadingSpinner size="sm" /> : <Download className="w-4 h-4" />}
            Export Dataset
          </button>
        </div>

        {/* Examples table */}
        <div className="col-span-2 card overflow-hidden">
          <div className="card-header flex items-center justify-between">
            <h3 className="section-title text-sm">Training Examples ({examplesData?.total || 0})</h3>
          </div>
          {examplesLoading ? (
            <div className="flex items-center justify-center py-16"><LoadingSpinner size="lg" /></div>
          ) : examples.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No training examples yet"
              description="Submit feedback on chat answers to automatically collect training examples."
            />
          ) : (
            <div className="overflow-y-auto max-h-96">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface-900">
                  <tr className="border-b border-slate-700/60">
                    <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Question</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Source</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Label</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/40">
                  {examples.map((ex: any) => (
                    <tr key={ex.id} className="table-row-hover">
                      <td className="px-4 py-3 max-w-xs truncate text-slate-300">
                        {ex.input_question || ex.original_answer?.slice(0, 60) + '...' || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="badge badge-indigo">{ex.source_type?.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="px-4 py-3">
                        {ex.feedback_label ? (
                          <span className={`badge ${ex.feedback_label === 'helpful' ? 'badge-green' : ex.feedback_label === 'not_helpful' ? 'badge-red' : 'badge-yellow'}`}>
                            {ex.feedback_label}
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDistanceToNow(new Date(ex.created_at), { addSuffix: true })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Exported Datasets */}
      <div className="card overflow-hidden">
        <div className="card-header flex items-center justify-between">
          <h3 className="section-title text-sm">Exported Datasets</h3>
        </div>
        {datasets.length === 0 ? (
          <EmptyState icon={Database} title="No datasets exported yet" description="Export your first training dataset above." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/60">
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Name</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Format</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Examples</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Created</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/40">
              {datasets.map((ds: any) => (
                <tr key={ds.id} className="table-row-hover">
                  <td className="px-4 py-3 text-slate-200">{ds.name}</td>
                  <td className="px-4 py-3"><span className="badge badge-indigo">{ds.format}</span></td>
                  <td className="px-4 py-3 text-slate-300">{ds.example_count}</td>
                  <td className="px-4 py-3"><StatusBadge status={ds.status} /></td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {formatDistanceToNow(new Date(ds.created_at), { addSuffix: true })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {ds.status === 'ready' && (
                      <a href={trainingApi.downloadDataset(ds.id)} className="btn-ghost text-xs">
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
