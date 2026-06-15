import { useState, useMemo } from 'react'
import { formatDistanceToNow, isToday, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { CheckCircle, XCircle, Clock, ClipboardList, MessageSquare, X } from 'lucide-react'
import { useAppStore } from '@/store'
import StatusBadge from '@/components/StatusBadge'
import { SCHEDULE_STATUS_LABELS, EXPERIMENT_TYPE_LABELS } from '@/types'
import type { Approval } from '@/types'
import { cn } from '@/lib/utils'

const APPROVAL_TYPE_LABELS: Record<string, string> = {
  schedule_approval: '排程审批',
  adjustment_approval: '调整审批',
}

const APPROVAL_TYPE_COLORS: Record<string, string> = {
  schedule_approval: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  adjustment_approval: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
}

const APPROVAL_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  rejected: 'bg-red-500/15 text-red-400 border-red-500/30',
}

export default function ApprovalPage() {
  const { approvals, schedules, users, loading, approveSchedule, rejectSchedule } = useAppStore()
  const [tab, setTab] = useState<'pending' | 'all'>('pending')
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null)
  const [detailComments, setDetailComments] = useState('')

  const getUserName = (id: string) => users.find(u => u.id === id)?.name ?? id
  const getSchedule = (id: string) => schedules.find(s => s.id === id)

  const pendingApprovals = useMemo(() => approvals.filter(a => a.status === 'pending'), [approvals])
  const displayList = tab === 'pending' ? pendingApprovals : approvals

  const stats = useMemo(() => ({
    pending: pendingApprovals.length,
    approvedToday: approvals.filter(a => a.status === 'approved' && a.approver && isToday(parseISO(a.createdAt))).length,
    rejectedToday: approvals.filter(a => a.status === 'rejected' && isToday(parseISO(a.createdAt))).length,
  }), [approvals, pendingApprovals])

  const handleApprove = async (id: string, comment?: string) => {
    await approveSchedule(id, comment)
    if (selectedApproval?.id === id) setSelectedApproval(null)
    setDetailComments('')
  }

  const handleReject = async (id: string, comment?: string) => {
    await rejectSchedule(id, comment)
    if (selectedApproval?.id === id) setSelectedApproval(null)
    setDetailComments('')
  }

  const handleApproveAll = async () => {
    for (const a of pendingApprovals) {
      await approveSchedule(a.id)
    }
  }

  const statItems = [
    { label: '待审批', value: stats.pending, icon: Clock, color: 'text-amber-400' },
    { label: '今日通过', value: stats.approvedToday, icon: CheckCircle, color: 'text-emerald-400' },
    { label: '今日驳回', value: stats.rejectedToday, icon: XCircle, color: 'text-red-400' },
  ]

  if (loading) {
    return <div className="flex h-96 items-center justify-center text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-xl font-semibold text-white">审批中心</h1>

      <div className="grid grid-cols-3 gap-3">
        {statItems.map(s => (
          <div key={s.label} className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-3 text-center">
            <s.icon className={cn('h-4 w-4 mx-auto mb-1', s.color)} />
            <div className={cn('font-mono-data text-lg font-bold', s.color)}>{s.value}</div>
            <div className="text-[10px] text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-[#0f1b2d] border border-[#1e3050] p-1">
          {(['pending', 'all'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded-md px-4 py-1.5 text-sm transition-colors',
                tab === t ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              )}
            >
              {t === 'pending' ? '待审批' : '全部审批'}
            </button>
          ))}
        </div>
        {pendingApprovals.length > 0 && (
          <button
            onClick={handleApproveAll}
            className="rounded-lg bg-emerald-600/80 px-4 py-1.5 text-sm text-white hover:bg-emerald-500 transition-colors flex items-center gap-1.5"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            全部通过
          </button>
        )}
      </div>

      {displayList.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-slate-600 text-sm">
          {tab === 'pending' ? '暂无待审批项目' : '暂无审批记录'}
        </div>
      ) : (
        <div className="space-y-2">
          {displayList.map(approval => {
            const schedule = getSchedule(approval.scheduleId)
            return (
              <div
                key={approval.id}
                onClick={() => setSelectedApproval(approval)}
                className="group cursor-pointer rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-4 hover:border-blue-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium',
                        APPROVAL_TYPE_COLORS[approval.type] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'
                      )}>
                        {APPROVAL_TYPE_LABELS[approval.type] || approval.type}
                      </span>
                      <StatusBadge status={approval.status} colorMap={APPROVAL_STATUS_COLORS} />
                    </div>
                    {schedule && (
                      <div className="text-sm text-slate-300">
                        <span className="font-mono-data">{schedule.animalId}</span>
                        <span className="mx-2 text-slate-600">·</span>
                        <span>{EXPERIMENT_TYPE_LABELS[schedule.type]}</span>
                        <span className="mx-2 text-slate-600">·</span>
                        <span className="font-mono-data text-slate-400">{schedule.date} {schedule.time}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>申请人: {getUserName(approval.requester)}</span>
                      <span>·</span>
                      <span>{formatDistanceToNow(parseISO(approval.createdAt), { addSuffix: true, locale: zhCN })}</span>
                    </div>
                  </div>
                  {approval.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => handleApprove(approval.id)}
                        className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs text-emerald-400 hover:bg-emerald-500/25 transition-colors flex items-center gap-1"
                      >
                        <CheckCircle className="h-3 w-3" /> 通过
                      </button>
                      <button
                        onClick={() => handleReject(approval.id)}
                        className="rounded-lg bg-red-500/15 border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/25 transition-colors flex items-center gap-1"
                      >
                        <XCircle className="h-3 w-3" /> 驳回
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {selectedApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => { setSelectedApproval(null); setDetailComments('') }}>
          <div className="absolute inset-0 bg-black/60" />
          <div
            className="relative w-[560px] max-h-[80vh] bg-[#0f1b2d] border border-[#1e3050] rounded-xl p-6 overflow-y-auto animate-fade-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-heading text-lg font-semibold text-white">审批详情</h2>
              <button onClick={() => { setSelectedApproval(null); setDetailComments('') }} className="text-slate-500 hover:text-slate-300">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className={cn(
                  'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium',
                  APPROVAL_TYPE_COLORS[selectedApproval.type] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'
                )}>
                  {APPROVAL_TYPE_LABELS[selectedApproval.type]}
                </span>
                <StatusBadge status={selectedApproval.status} colorMap={APPROVAL_STATUS_COLORS} size="md" />
              </div>

              {(() => {
                const schedule = getSchedule(selectedApproval.scheduleId)
                if (!schedule) return <div className="text-sm text-slate-500">关联排程信息未找到</div>
                return (
                  <div className="rounded-lg border border-[#1e3050] bg-[#0a1628] p-4 space-y-2 text-sm">
                    <h3 className="font-heading text-white font-medium flex items-center gap-2">
                      <ClipboardList className="h-4 w-4 text-blue-400" />
                      排程信息
                    </h3>
                    {([
                      ['动物编号', schedule.animalId],
                      ['实验类型', EXPERIMENT_TYPE_LABELS[schedule.type]],
                      ['排程日期', schedule.date],
                      ['排程时间', schedule.time],
                      ['笼位编号', schedule.cageId],
                      ['操作员', getUserName(schedule.operator)],
                      ['排程状态', SCHEDULE_STATUS_LABELS[schedule.status]],
                      ['课题组', schedule.group],
                      ['描述', schedule.description || '-'],
                    ] as const).map(([label, value]) => (
                      <div key={label} className="flex justify-between border-b border-[#1e3050]/30 pb-1.5">
                        <span className="text-slate-500">{label}</span>
                        <span className="font-mono-data text-slate-200">{value}</span>
                      </div>
                    ))}
                  </div>
                )
              })()}

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">申请人</span>
                  <span className="text-slate-200">{getUserName(selectedApproval.requester)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">提交时间</span>
                  <span className="font-mono-data text-slate-200">{formatDistanceToNow(parseISO(selectedApproval.createdAt), { addSuffix: true, locale: zhCN })}</span>
                </div>
                {selectedApproval.approver && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">审批人</span>
                    <span className="text-slate-200">{getUserName(selectedApproval.approver)}</span>
                  </div>
                )}
                {selectedApproval.reason && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">审批意见</span>
                    <span className="text-slate-300">{selectedApproval.reason}</span>
                  </div>
                )}
              </div>

              {selectedApproval.status === 'pending' && (
                <div className="space-y-3 pt-3 border-t border-[#1e3050]">
                  <div className="flex items-start gap-2">
                    <MessageSquare className="h-4 w-4 text-slate-500 mt-2 shrink-0" />
                    <textarea
                      className="flex-1 rounded-lg border border-[#1e3050] bg-[#0a1628] px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:border-blue-500/50 focus:outline-none resize-none"
                      rows={3}
                      placeholder="输入审批意见（可选）"
                      value={detailComments}
                      onChange={e => setDetailComments(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleReject(selectedApproval.id, detailComments || undefined)}
                      className="rounded-lg bg-red-500/15 border border-red-500/30 px-5 py-2 text-sm text-red-400 hover:bg-red-500/25 transition-colors flex items-center gap-1.5"
                    >
                      <XCircle className="h-3.5 w-3.5" /> 驳回
                    </button>
                    <button
                      onClick={() => handleApprove(selectedApproval.id, detailComments || undefined)}
                      className="rounded-lg bg-emerald-600 px-5 py-2 text-sm text-white hover:bg-emerald-500 transition-colors flex items-center gap-1.5"
                    >
                      <CheckCircle className="h-3.5 w-3.5" /> 通过
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
