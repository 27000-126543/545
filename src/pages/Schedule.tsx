import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Plus, X, Check, AlertTriangle, CalendarClock } from 'lucide-react'
import { startOfWeek, addDays, format, isSameDay, parseISO, isToday } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { useAppStore } from '@/store'
import StatusBadge from '@/components/StatusBadge'
import { EXPERIMENT_TYPE_LABELS, SCHEDULE_STATUS_LABELS } from '@/types'
import type { ExperimentSchedule } from '@/types'

const EXP_TYPES = ['drug_admin', 'blood_collection', 'behavioral_test'] as const
const TYPE_COLORS: Record<string, string> = {
  drug_admin: 'bg-blue-500/20 border-blue-500/40 text-blue-300',
  blood_collection: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
  behavioral_test: 'bg-purple-500/20 border-purple-500/40 text-purple-300',
}
const TYPE_DOT: Record<string, string> = {
  drug_admin: 'bg-blue-400',
  blood_collection: 'bg-emerald-400',
  behavioral_test: 'bg-purple-400',
}

export default function Schedule() {
  const schedules = useAppStore(s => s.schedules)
  const animals = useAppStore(s => s.animals)
  const cages = useAppStore(s => s.cages)
  const loading = useAppStore(s => s.loading)
  const createSchedule = useAppStore(s => s.createSchedule)
  const requestAdjustment = useAppStore(s => s.requestAdjustment)

  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    animalId: '', type: 'drug_admin' as string,
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '09:00', description: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [constraints, setConstraints] = useState<any>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])

  const weekSchedules = useMemo(() => schedules.filter(s => {
    const d = parseISO(s.date)
    return d >= weekStart && d <= addDays(weekStart, 6)
  }), [schedules, weekStart])

  const filteredSchedules = useMemo(() => schedules.filter(s => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false
    if (typeFilter !== 'all' && s.type !== typeFilter) return false
    return true
  }), [schedules, statusFilter, typeFilter])

  const checkConstraints = () => {
    if (!form.animalId || !form.date) return
    const animal = animals.find(a => a.id === form.animalId)
    if (!animal) return
    const result = {
      disinfectionOk: true,
      consecutiveOk: (animal.consecutiveOps || 0) < 3,
      cageAvailable: cages.some(c => c.status === 'available'),
    }
    if (animal.cageId) {
      const cage = cages.find(c => c.id === animal.cageId)
      if (cage?.nextAvailableDate) {
        const avail = parseISO(cage.nextAvailableDate)
        const sched = parseISO(form.date)
        result.disinfectionOk = sched >= avail
      }
    }
    setConstraints(result)
  }

  const handleSubmit = async () => {
    if (!constraints || !constraints.disinfectionOk || !constraints.consecutiveOk || !constraints.cageAvailable) return
    setSubmitting(true)
    const res = await createSchedule({
      animalId: form.animalId,
      type: form.type as ExperimentSchedule['type'],
      date: form.date,
      time: form.time,
      description: form.description,
    })
    setSubmitting(false)
    if (res.success) {
      setShowCreate(false)
      setConstraints(null)
      setForm({ animalId: '', type: 'drug_admin', date: format(new Date(), 'yyyy-MM-dd'), time: '09:00', description: '' })
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-pulse text-slate-500">加载中...</div></div>
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-white font-heading">实验排程</h1>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 text-sm hover:bg-blue-500/30 transition-colors">
          <Plus className="w-4 h-4" />新建排程
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => setWeekStart(d => addDays(d, -7))} className="p-1.5 rounded-lg bg-[#0f1b2d] border border-[#1e3050] text-slate-400 hover:text-white transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))} className="px-3 py-1.5 rounded-lg bg-[#0f1b2d] border border-[#1e3050] text-xs text-slate-300 hover:text-white transition-colors">
          今天
        </button>
        <button onClick={() => setWeekStart(d => addDays(d, 7))} className="p-1.5 rounded-lg bg-[#0f1b2d] border border-[#1e3050] text-slate-400 hover:text-white transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
        <span className="text-xs text-slate-400 ml-2 font-mono-data">
          {format(weekStart, 'MM/dd')} - {format(addDays(weekStart, 6), 'MM/dd')}
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weekDays.map(day => {
          const daySchedules = weekSchedules.filter(s => isSameDay(parseISO(s.date), day))
          return (
            <div key={day.toISOString()} className={`rounded-xl border bg-[#0f1b2d] p-2 min-h-[140px] ${isToday(day) ? 'border-blue-500/40' : 'border-[#1e3050]'}`}>
              <div className={`text-[10px] mb-2 text-center ${isToday(day) ? 'text-blue-400 font-bold' : 'text-slate-500'}`}>
                {format(day, 'EEE', { locale: zhCN })}
                <div className={`font-mono-data text-sm ${isToday(day) ? 'text-blue-400' : 'text-slate-300'}`}>{format(day, 'dd')}</div>
              </div>
              <div className="space-y-1.5">
                {daySchedules.map(s => (
                  <div key={s.id} className={`rounded-md border px-2 py-1.5 text-[10px] ${TYPE_COLORS[s.type] || 'bg-slate-500/20 border-slate-500/40 text-slate-300'}`}>
                    <div className="font-medium truncate">{s.animalId}</div>
                    <div className="opacity-70 truncate">{EXPERIMENT_TYPE_LABELS[s.type as keyof typeof EXPERIMENT_TYPE_LABELS]}</div>
                    <div className="opacity-60">{s.time}</div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white font-heading">排程列表</h2>
          <div className="flex items-center gap-2">
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-[#0a1628] border border-[#1e3050] rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none">
              <option value="all">全部状态</option>
              {Object.entries(SCHEDULE_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-[#0a1628] border border-[#1e3050] rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none">
              <option value="all">全部类型</option>
              {EXP_TYPES.map(t => <option key={t} value={t}>{EXPERIMENT_TYPE_LABELS[t]}</option>)}
            </select>
          </div>
        </div>
        {filteredSchedules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500">
            <CalendarClock className="w-10 h-10 mb-3 opacity-30" />
            <p className="text-sm">暂无排程数据</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 border-b border-[#1e3050]">
                  <th className="text-left py-2 px-3">动物ID</th>
                  <th className="text-left py-2 px-3">类型</th>
                  <th className="text-left py-2 px-3">日期/时间</th>
                  <th className="text-left py-2 px-3">笼位</th>
                  <th className="text-left py-2 px-3">操作员</th>
                  <th className="text-left py-2 px-3">状态</th>
                  <th className="text-left py-2 px-3">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.map(s => (
                  <tr key={s.id} className="border-b border-[#1e3050]/50 hover:bg-white/[0.02]">
                    <td className="py-2 px-3 text-slate-200 font-mono-data text-xs">{s.animalId}</td>
                    <td className="py-2 px-3">
                      <span className={`inline-flex items-center gap-1 text-xs`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT[s.type] || 'bg-slate-400'}`} />
                        {EXPERIMENT_TYPE_LABELS[s.type as keyof typeof EXPERIMENT_TYPE_LABELS]}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs text-slate-300 font-mono-data">{s.date} {s.time}</td>
                    <td className="py-2 px-3 text-xs text-slate-400">{s.cageId || '-'}</td>
                    <td className="py-2 px-3 text-xs text-slate-400">{s.operator || '-'}</td>
                    <td className="py-2 px-3"><StatusBadge status={s.status} labels={SCHEDULE_STATUS_LABELS} /></td>
                    <td className="py-2 px-3">
                      {s.status === 'approved' && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => requestAdjustment(s.id, '')} className="text-xs text-amber-400 hover:text-amber-300 transition-colors">调整</button>
                          <button onClick={() => {}} className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-0.5">
                            <Check className="w-3 h-3" />完成
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50" onClick={() => { setShowCreate(false); setConstraints(null) }} />
          <div className="relative w-full max-w-md h-full bg-[#0f1b2d] border-l border-[#1e3050] shadow-2xl flex flex-col animate-slide-in-right">
            <div className="flex items-center justify-between px-5 h-14 border-b border-[#1e3050]">
              <h3 className="text-sm font-semibold text-white font-heading">新建排程</h3>
              <button onClick={() => { setShowCreate(false); setConstraints(null) }} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">动物</label>
                <select value={form.animalId} onChange={e => setForm(f => ({ ...f, animalId: e.target.value }))} className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50">
                  <option value="">选择动物</option>
                  {animals.map(a => <option key={a.id} value={a.id}>{a.id} - {a.strain}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">实验类型</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50">
                  {EXP_TYPES.map(t => <option key={t} value={t}>{EXPERIMENT_TYPE_LABELS[t]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">日期</label>
                <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">时间</label>
                <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">备注</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50 resize-none" />
              </div>
              <button onClick={checkConstraints} disabled={!form.animalId} className="w-full py-2 rounded-lg border border-[#1e3050] text-xs text-slate-300 hover:bg-white/5 disabled:opacity-30 transition-colors">
                检查约束条件
              </button>
              {constraints && (
                <div className="space-y-2 rounded-lg border border-[#1e3050] bg-[#0a1628] p-3">
                  {[
                    { ok: constraints.disinfectionOk, label: '消毒周期 ≥ 7天' },
                    { ok: constraints.consecutiveOk, label: '连续操作 ≤ 3次' },
                    { ok: constraints.cageAvailable, label: '笼位可用' },
                  ].map(c => (
                    <div key={c.label} className={`flex items-center gap-2 text-xs ${c.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                      {c.ok ? <Check className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      {c.label}
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={handleSubmit}
                disabled={submitting || !constraints || !constraints.disinfectionOk || !constraints.consecutiveOk || !constraints.cageAvailable}
                className="w-full py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
              >
                {submitting ? '提交中...' : '确认创建'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
