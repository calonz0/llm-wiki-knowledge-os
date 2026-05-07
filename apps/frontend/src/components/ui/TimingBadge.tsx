import { Clock } from 'lucide-react'

interface Props {
  label: string
  ms?: number
  className?: string
}

export default function TimingBadge({ label, ms, className = '' }: Props) {
  if (!ms) return null
  const formatted = ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
  return (
    <span className={`inline-flex items-center gap-1 text-xs text-slate-500 ${className}`}>
      <Clock className="w-3 h-3" />
      {label}: {formatted}
    </span>
  )
}
