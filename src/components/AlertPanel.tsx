import { X, AlertTriangle, Bell, Clock, Fan, AirVent } from 'lucide-react'
import { useAppStore } from '@/store'

export default function AlertPanel({ onClose }: { onClose: () => void }) {
  const alerts = useAppStore(s => s.alerts)
  const acknowledgeAlert = useAppStore(s => s.acknowledgeAlert)

  const levelColor: Record<string, string> = {
    warning: 'border-amber-500/50 bg-amber-500/10',
    danger: 'border-orange-500/50 bg-orange-500/10',
    critical: 'border-red-500/50 bg-red-500/10',
  }
  const levelIcon: Record<string, string> = {
    warning: 'text-amber-400',
    danger: 'text-orange-400',
    critical: 'text-red-400',
  }
  const levelLabel: Record<string, string> = {
    warning: '预警',
    danger: '警告',
    critical: '危险',
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-[420px] h-full bg-[#0f1b2d] border-l border-[#1e3050] shadow-2xl flex flex-col animate-slide-in-right">
        <div className="flex items-center justify-between px-5 h-14 border-b border-[#1e3050]">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-red-400" />
            <h2 className="text-sm font-semibold text-white">告警中心</h2>
            <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
              {alerts.filter(a => !a.acknowledged).length}
            </span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {alerts.length === 0 && (
            <div className="text-center text-slate-500 py-12">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">暂无告警</p>
            </div>
          )}
          {alerts.map(alert => (
            <div
              key={alert.id}
              className={`rounded-lg border p-4 ${levelColor[alert.level]} ${!alert.acknowledged ? 'animate-pulse-subtle' : 'opacity-60'}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className={`w-4 h-4 ${levelIcon[alert.level]}`} />
                  <span className={`text-xs font-medium ${levelIcon[alert.level]}`}>
                    {levelLabel[alert.level]}
                  </span>
                  <span className="text-xs text-slate-400">
                    {alert.type}
                  </span>
                </div>
                {!alert.acknowledged && (
                  <button
                    onClick={() => acknowledgeAlert(alert.id)}
                    className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                  >
                    确认
                  </button>
                )}
              </div>
              <p className="text-sm text-slate-300 mt-2">{alert.message}</p>
              <div className="flex items-center gap-3 mt-2">
                {(alert.ventilationTriggered || alert.backupACTriggered) && (
                  <div className="flex items-center gap-2">
                    {alert.ventilationTriggered && (
                      <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded ${alert.acknowledged ? 'bg-emerald-500/10 text-emerald-500/60' : 'bg-emerald-500/15 text-emerald-400'}`}>
                        <Fan className="w-3 h-3" />
                        通风已联动
                      </span>
                    )}
                    {alert.backupACTriggered && (
                      <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded ${alert.acknowledged ? 'bg-cyan-500/10 text-cyan-500/60' : 'bg-cyan-500/15 text-cyan-400'}`}>
                        <AirVent className="w-3 h-3" />
                        备用空调已联动
                      </span>
                    )}
                  </div>
                )}
                {!alert.ventilationTriggered && !alert.backupACTriggered && (
                  <span className="text-[10px] text-slate-600">无联动触发</span>
                )}
              </div>
              <div className="flex items-center gap-1 mt-2 text-[10px] text-slate-500">
                <Clock className="w-3 h-3" />
                {new Date(alert.createdAt).toLocaleString('zh-CN')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
