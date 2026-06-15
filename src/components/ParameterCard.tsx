interface ParameterCardProps {
  title: string
  value: number
  unit: string
  icon: React.ReactNode
  trend?: number[]
  status: 'normal' | 'warning' | 'danger' | 'critical'
  min?: number
  max?: number
}

const STATUS_STYLES: Record<string, { bg: string; border: string; glow: string; text: string }> = {
  normal: { bg: 'bg-[#0f1b2d]', border: 'border-[#1e3050]', glow: '', text: 'text-emerald-400' },
  warning: { bg: 'bg-amber-500/5', border: 'border-amber-500/30', glow: 'shadow-amber-500/10', text: 'text-amber-400' },
  danger: { bg: 'bg-orange-500/5', border: 'border-orange-500/30', glow: 'shadow-orange-500/10', text: 'text-orange-400' },
  critical: { bg: 'bg-red-500/5', border: 'border-red-500/30', glow: 'shadow-red-500/10', text: 'text-red-400' },
}

export default function ParameterCard({ title, value, unit, icon, trend, status, min, max }: ParameterCardProps) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.normal
  const percentage = min !== undefined && max !== undefined
    ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
    : undefined

  return (
    <div className={`rounded-xl border p-4 ${style.bg} ${style.border} ${style.glow ? `shadow-lg ${style.glow}` : ''} transition-all duration-300`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-slate-400">{title}</span>
        <div className={`${style.text}`}>
          {icon}
        </div>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className={`text-2xl font-bold tabular-nums ${style.text} tracking-tight`}>
          {value.toFixed(1)}
        </span>
        <span className="text-xs text-slate-500">{unit}</span>
      </div>

      {trend && trend.length > 0 && (
        <div className="mt-3 h-8 flex items-end gap-[2px]">
          {trend.slice(-20).map((v, i) => {
            const maxV = Math.max(...trend)
            const minV = Math.min(...trend)
            const range = maxV - minV || 1
            const h = ((v - minV) / range) * 100
            return (
              <div
                key={i}
                className={`flex-1 rounded-sm transition-all duration-300 ${
                  status === 'normal' ? 'bg-emerald-500/40' :
                  status === 'warning' ? 'bg-amber-500/40' :
                  status === 'danger' ? 'bg-orange-500/40' :
                  'bg-red-500/40'
                }`}
                style={{ height: `${Math.max(4, h)}%` }}
              />
            )
          })}
        </div>
      )}

      {percentage !== undefined && (
        <div className="mt-3">
          <div className="h-1 bg-[#1e3050] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                status === 'normal' ? 'bg-emerald-500' :
                status === 'warning' ? 'bg-amber-500' :
                status === 'danger' ? 'bg-orange-500' :
                'bg-red-500'
              }`}
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[9px] text-slate-600">
            <span>{min}</span>
            <span>{max}</span>
          </div>
        </div>
      )}
    </div>
  )
}
