import React from 'react'

const STATUS_STYLES: Record<string, string> = {
  // Document statuses
  uploaded: 'badge-blue',
  queued: 'badge-blue',
  processing: 'badge-yellow',
  parsing: 'badge-yellow',
  parsed: 'badge-yellow',
  chunked: 'badge-yellow',
  embedded: 'badge-yellow',
  indexed: 'badge-green',
  failed: 'badge-red',
  archived: 'badge-gray',

  // Wiki statuses
  draft: 'badge-gray',
  needs_review: 'badge-yellow',
  approved: 'badge-green',
  rejected: 'badge-red',

  // Gap statuses
  open: 'badge-red',
  in_review: 'badge-yellow',
  resolved: 'badge-green',
  ignored: 'badge-gray',

  // Service statuses
  healthy: 'badge-green',
  error: 'badge-red',
  degraded: 'badge-yellow',

  // Generic
  active: 'badge-green',
  pending: 'badge-yellow',
  ready: 'badge-green',
}

interface Props {
  status: string
  className?: string
}

export default function StatusBadge({ status, className = '' }: Props) {
  const style = STATUS_STYLES[status?.toLowerCase()] || 'badge-gray'
  return (
    <span className={`${style} ${className}`}>
      {status?.replace(/_/g, ' ')}
    </span>
  )
}
