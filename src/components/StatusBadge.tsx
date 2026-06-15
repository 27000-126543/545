import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  labels?: Record<string, string>
  colorMap?: Record<string, string>
  size?: 'sm' | 'md'
}

const DEFAULT_COLORS: Record<string, string> = {
  available: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  occupied: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  disinfecting: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  maintenance: 'bg-red-500/15 text-red-400 border-red-500/30',
  quarantine: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  feeding: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  experiment: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  pending_disposal: 'bg-red-500/15 text-red-400 border-red-500/30',
  draft: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  pending_approval: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  confirmed: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  adjustment_requested: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  cancelled: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  overdue: 'bg-red-500/15 text-red-400 border-red-500/30',
  pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  assigned: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  in_progress: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
}

export default function StatusBadge({ status, labels, colorMap, size = 'sm' }: StatusBadgeProps) {
  const label = labels?.[status] || status
  const color = colorMap?.[status] || DEFAULT_COLORS[status] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'

  return (
    <span className={cn(
      'inline-flex items-center rounded-full border font-medium',
      size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs',
      color
    )}>
      {label}
    </span>
  )
}
