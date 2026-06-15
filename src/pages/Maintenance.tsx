import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { Wrench, ClipboardList, CheckCircle2, Clock, Zap, ChevronDown } from 'lucide-react'
import { useAppStore } from '@/store'
import StatusBadge from '@/components/StatusBadge'
import { MAINTENANCE_STATUS_LABELS, MAINTENANCE_TYPE_LABELS } from '@/types'
import { cn } from '@/lib/utils'

const MAINT_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  assigned: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  in_progress: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  completed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
}

const ASSIGNEES = ['张师傅', '李师傅', '王师傅']
type StatusFilter = '' | 'pending' | 'assigned' | 'in_progress' | 'completed'

export default function Maintenance() {
  const { equipment, maintenanceOrders, loading, autoGenerateMaintenance, assignMaintenance, startMaintenance, completeMaintenance } = useAppStore()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('')
  const [assigningId, setAssigningId] = useState<string | null>(null)
  const [selectedAssignee, setSelectedAssignee] = useState(ASSIGNEES[0])

  const stats = useMemo(() => {
    const now = new Date()
    const thisMonth = maintenanceOrders.filter(o => {
      if (o.status !== 'completed') return false
      return o.completedDate && format(new Date(o.completedDate), 'yyyy-MM') === format(now, 'yyyy-MM')
    })
    return {
      totalEquipment: equipment.length,
      pending: maintenanceOrders.filter(o => o.status === 'pending').length,
      inProgress: maintenanceOrders.filter(o => o.status === 'assigned' || o.status === 'in_progress').length,
      completedMonth: thisMonth.length,
    }
  }, [equipment, maintenanceOrders])

  const filteredOrders = useMemo(() => {
    if (!statusFilter) return maintenanceOrders
    return maintenanceOrders.filter(o => o.status === statusFilter)
  }, [maintenanceOrders, statusFilter])

  const getProgressColor = (ratio: number) => {
    if (ratio > 0.9) return 'bg-red-500'
    if (ratio > 0.7) return 'bg-amber-500'
    return 'bg-emerald-500'
  }

  const getProgressTrack = (ratio: number) => {
    if (ratio > 0.9) return 'bg-red-500/20'
    if (ratio > 0.7) return 'bg-amber-500/20'
    return 'bg-emerald-500/20'
  }

  if (loading) {
    return <div className="flex h-96 items-center justify-center text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-xl font-semibold text-white">设备维保</h1>
        <button
          onClick={autoGenerateMaintenance}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors"
        >
          <Zap className="h-4 w-4" />
          自动生成维保工单
        </button>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '设备总数', value: stats.totalEquipment, icon: Wrench, color: 'text-blue-400' },
          { label: '待处理工单', value: stats.pending, icon: ClipboardList, color: 'text-amber-400' },
          { label: '进行中', value: stats.inProgress, icon: Clock, color: 'text-purple-400' },
          { label: '本月完成', value: stats.completedMonth, icon: CheckCircle2, color: 'text-emerald-400' },
        ].map(s => (
          <div key={s.label} className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-3 text-center">
            <s.icon className={cn('h-4 w-4 mx-auto mb-1', s.color)} />
            <div className={cn('font-mono-data text-lg font-bold', s.color)}>{s.value}</div>
            <div className="text-[10px] text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div>
        <h2 className="font-heading text-sm font-semibold text-slate-300 mb-3">设备概览</h2>
        <div className="grid grid-cols-3 gap-3">
          {equipment.map(eq => {
            const ratio = eq.maintenanceCycle > 0 ? eq.runningHours / eq.maintenanceCycle : 0
            const clamped = Math.min(ratio, 1)
            return (
              <div key={eq.id} className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-white">{eq.name}</span>
                  <span className="text-[10px] text-slate-500">{eq.roomId}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>运行 <span className="font-mono-data text-slate-200">{eq.runningHours}h</span></span>
                  <span>周期 <span className="font-mono-data text-slate-200">{eq.maintenanceCycle}h</span></span>
                </div>
                <div className={cn('h-1.5 rounded-full', getProgressTrack(ratio))}>
                  <div
                    className={cn('h-full rounded-full transition-all', getProgressColor(ratio))}
                    style={{ width: `${clamped * 100}%` }}
                  />
                </div>
                <div className="text-right text-[10px] font-mono-data" style={{ color: ratio > 0.9 ? '#ef4444' : ratio > 0.7 ? '#f59e0b' : '#10b981' }}>
                  {Math.round(ratio * 100)}%
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading text-sm font-semibold text-slate-300">维保工单</h2>
          <div className="flex gap-1">
            {(['', 'pending', 'assigned', 'in_progress', 'completed'] as StatusFilter[]).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-medium transition-all border',
                  statusFilter === s
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                    : 'bg-[#0f1b2d] text-slate-400 border-[#1e3050] hover:border-[#2a4060]'
                )}
              >
                {s === '' ? '全部' : MAINTENANCE_STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {filteredOrders.length === 0 && (
            <div className="flex h-24 items-center justify-center text-slate-600 text-sm">暂无工单数据</div>
          )}
          {filteredOrders.map(order => {
            const eq = equipment.find(e => e.id === order.equipmentId)
            return (
            <div
              key={order.id}
              className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-4 hover:border-[#2a4060] transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono-data text-sm font-semibold text-white">{order.id}</span>
                    <StatusBadge status={order.status} labels={MAINTENANCE_STATUS_LABELS} colorMap={MAINT_STATUS_COLORS} />
                  </div>
                  <div className="grid grid-cols-4 gap-x-6 gap-y-1 text-xs">
                    <div>
                      <span className="text-slate-500">设备</span>
                      <div className="text-slate-200">{eq?.name || order.equipmentId}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">运行时长</span>
                      <div className="font-mono-data text-slate-200">{eq?.runningHours ?? '-'}h</div>
                    </div>
                    <div>
                      <span className="text-slate-500">维保类型</span>
                      <div className="text-slate-200">{MAINTENANCE_TYPE_LABELS[order.type] || order.type}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">负责人</span>
                      <div className="text-slate-200">{order.assignee || '-'}</div>
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-600">
                    创建: {format(new Date(order.createdAt), 'yyyy-MM-dd HH:mm')}
                    {order.completedDate && (
                      <> · 完成: {format(new Date(order.completedDate), 'yyyy-MM-dd HH:mm')}</>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {order.status === 'pending' && (
                    <button
                      onClick={() => setAssigningId(order.id)}
                      className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 text-xs font-medium text-amber-400 hover:bg-amber-500/25 transition-colors"
                    >
                      分配班组
                    </button>
                  )}
                  {order.status === 'assigned' && (
                    <button
                      onClick={() => startMaintenance(order.id)}
                      className="rounded-lg bg-blue-500/15 border border-blue-500/30 px-3 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-500/25 transition-colors"
                    >
                      开始处理
                    </button>
                  )}
                  {order.status === 'in_progress' && (
                    <button
                      onClick={() => completeMaintenance(order.id)}
                      className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/25 transition-colors"
                    >
                      完成工单
                    </button>
                  )}
                </div>
              </div>
            </div>
          )})}
        </div>
      </div>

      {assigningId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setAssigningId(null)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="relative w-[360px] rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="font-heading text-base font-semibold text-white">分配维修负责人</h3>
            <div className="relative">
              <select
                value={selectedAssignee}
                onChange={e => setSelectedAssignee(e.target.value)}
                className="w-full appearance-none rounded-lg border border-[#1e3050] bg-[#0a1628] px-4 py-2.5 text-sm text-slate-200 focus:border-blue-500/50 focus:outline-none"
              >
                {ASSIGNEES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setAssigningId(null)}
                className="px-4 py-2 rounded-lg text-xs text-slate-400 border border-[#1e3050] hover:border-[#2a4060] transition-colors"
              >
                取消
              </button>
              <button
                onClick={async () => {
                  await assignMaintenance(assigningId, selectedAssignee)
                  setAssigningId(null)
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-medium text-white hover:bg-blue-500 transition-colors"
              >
                确认分配
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
