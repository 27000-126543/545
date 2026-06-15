import { useState, useMemo } from 'react'
import { Box, Plus, Clock, X, SprayCan } from 'lucide-react'
import { differenceInDays, format, parseISO } from 'date-fns'
import { useAppStore } from '@/store'
import StatusBadge from '@/components/StatusBadge'
import { CAGE_STATUS_LABELS, EXPERIMENT_TYPE_LABELS } from '@/types'
import type { Cage } from '@/types'

const ROOM_MAP: Record<string, string> = { 'room-01': 'SPF-01', 'room-02': 'SPF-02', 'room-03': 'SPF-03' }
const ROOMS = ['room-01', 'room-02', 'room-03']
const STRAINS = ['SD大鼠', 'C57BL/6小鼠', 'BALB/c小鼠', '比格犬', '新西兰兔', '裸鼠']
const EXP_TYPES = ['drug_admin', 'blood_collection', 'behavioral_test'] as const
const ISO_LEVELS = ['standard', 'enhanced', 'maximum'] as const
const ISO_LABELS: Record<string, string> = { standard: '标准', enhanced: '增强', maximum: '最高' }
const DISINFECTION_DAYS = 7

function DisinfectionBar({ cage }: { cage: Cage }) {
  if (!cage.disinfectionDate || cage.status !== 'disinfecting') return null
  const start = parseISO(cage.disinfectionDate)
  const end = cage.nextAvailableDate ? parseISO(cage.nextAvailableDate) : null
  const elapsed = differenceInDays(new Date(), start)
  const total = end ? differenceInDays(end, start) : DISINFECTION_DAYS
  const pct = Math.min(100, Math.max(0, (elapsed / Math.max(total, 1)) * 100))
  const remaining = end ? differenceInDays(end, new Date()) : Math.max(0, DISINFECTION_DAYS - elapsed)

  return (
    <div className="mt-2">
      <div className="flex justify-between text-[10px] text-slate-500 mb-1">
        <span>上次消毒: {format(start, 'MM/dd')}</span>
        <span className={remaining <= 1 ? 'text-amber-400' : ''}>剩余 {remaining} 天</span>
      </div>
      <div className="h-1.5 bg-[#1e3050] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${pct >= 100 ? 'bg-emerald-500' : pct >= 70 ? 'bg-amber-500' : 'bg-blue-500'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {end && (
        <div className="text-[10px] text-slate-600 mt-1">可用日期: {format(end, 'MM/dd')}</div>
      )}
    </div>
  )
}

export default function Cages() {
  const cages = useAppStore(s => s.cages)
  const loading = useAppStore(s => s.loading)
  const allocateCage = useAppStore(s => s.allocateCage)
  const [roomFilter, setRoomFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [showAlloc, setShowAlloc] = useState(false)
  const [form, setForm] = useState({ strain: STRAINS[0], experimentType: 'drug_admin' as string, isolationLevel: 'standard' as string })
  const [submitting, setSubmitting] = useState(false)
  const [allocResult, setAllocResult] = useState<{ cage: Cage; isolationLevel: string; matchReason: string } | null>(null)

  const stats = useMemo(() => ({
    total: cages.length,
    available: cages.filter(c => c.status === 'available').length,
    occupied: cages.filter(c => c.status === 'occupied').length,
    disinfecting: cages.filter(c => c.status === 'disinfecting').length,
    maintenance: cages.filter(c => c.status === 'maintenance').length,
  }), [cages])

  const filtered = useMemo(() => cages.filter(c => {
    if (roomFilter !== 'all' && c.roomId !== roomFilter) return false
    if (statusFilter !== 'all' && c.status !== statusFilter) return false
    return true
  }), [cages, roomFilter, statusFilter])

  const disinfectingCages = useMemo(() => cages.filter(c => c.status === 'disinfecting'), [cages])

  const handleAllocate = async () => {
    setSubmitting(true)
    try {
      const res = await fetch('/api/cages/allocate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (json.success && json.data) {
        setAllocResult({
          cage: json.data as Cage,
          isolationLevel: json.isolationLevel || form.isolationLevel,
          matchReason: json.matchReason || '分配成功',
        })
        await allocateCage(form)
      }
    } catch {}
    setSubmitting(false)
    setShowAlloc(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-pulse text-slate-500">加载中...</div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-white font-heading">笼位管理</h1>
        <button
          onClick={() => setShowAlloc(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/20 text-blue-400 text-sm hover:bg-blue-500/30 transition-colors"
        >
          <Plus className="w-4 h-4" />
          分配笼位
        </button>
      </div>

      <div className="grid grid-cols-5 gap-3">
        {[
          { label: '总笼位', value: stats.total, color: 'text-slate-200' },
          { label: '可用', value: stats.available, color: 'text-emerald-400' },
          { label: '占用', value: stats.occupied, color: 'text-blue-400' },
          { label: '消毒中', value: stats.disinfecting, color: 'text-amber-400' },
          { label: '维护中', value: stats.maintenance, color: 'text-red-400' },
        ].map(s => (
          <div key={s.label} className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-3 text-center">
            <div className="text-[10px] text-slate-500">{s.label}</div>
            <div className={`text-xl font-bold font-mono-data mt-1 ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1 bg-[#0f1b2d] rounded-lg border border-[#1e3050] p-1">
          {['all', ...ROOMS].map(r => (
            <button
              key={r}
              onClick={() => setRoomFilter(r)}
              className={`px-3 py-1 rounded-md text-xs transition-colors ${roomFilter === r ? 'bg-blue-500/20 text-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              {r === 'all' ? '全部房间' : ROOM_MAP[r] || r}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 bg-[#0f1b2d] rounded-lg border border-[#1e3050] p-1">
          {['all', 'available', 'occupied', 'disinfecting', 'maintenance'].map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-md text-xs transition-colors ${statusFilter === s ? 'bg-blue-500/20 text-blue-400' : 'text-slate-400 hover:text-slate-200'}`}
            >
              {s === 'all' ? '全部状态' : CAGE_STATUS_LABELS[s as keyof typeof CAGE_STATUS_LABELS]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500">
          <Box className="w-10 h-10 mb-3 opacity-30" />
          <p className="text-sm">暂无笼位数据</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
          {filtered.map(cage => (
            <div key={cage.id} className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4 hover:border-[#2a4060] transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Box className="w-4 h-4 text-slate-500" />
                  <span className="text-sm font-medium text-white">{cage.id}</span>
                </div>
                <StatusBadge status={cage.status} labels={CAGE_STATUS_LABELS} />
              </div>
              <div className="text-xs text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>房间</span>
                  <span className="text-slate-300">{ROOM_MAP[cage.roomId] || cage.roomId}</span>
                </div>
                <div className="flex justify-between">
                  <span>笼架</span>
                  <span className="text-slate-300">{cage.rackId || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span>位置</span>
                  <span className="text-slate-300">R{cage.row}-C{cage.col}</span>
                </div>
                {cage.animalStrain && (
                  <div className="flex justify-between">
                    <span>品系</span>
                    <span className="text-slate-300">{cage.animalStrain}</span>
                  </div>
                )}
              </div>
              <DisinfectionBar cage={cage} />
            </div>
          ))}
        </div>
      )}

      {disinfectingCages.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-white font-heading mb-3 flex items-center gap-2">
            <SprayCan className="w-4 h-4 text-amber-400" />
            消毒排期
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {disinfectingCages.map(cage => {
              const end = cage.nextAvailableDate ? parseISO(cage.nextAvailableDate) : null
              const remaining = end ? differenceInDays(end, new Date()) : null
              return (
                <div key={cage.id} className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 flex items-center justify-between">
                  <div>
                    <span className="text-sm text-white">{cage.id}</span>
                    <span className="text-xs text-slate-400 ml-2">{ROOM_MAP[cage.roomId] || cage.roomId}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span className={`text-sm font-mono-data ${remaining !== null && remaining <= 1 ? 'text-amber-400' : 'text-slate-300'}`}>
                      {remaining !== null ? `${remaining}天` : '--'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {allocResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setAllocResult(null)} />
          <div className="relative w-full max-w-sm bg-[#0f1b2d] border border-[#1e3050] rounded-2xl shadow-2xl p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-white font-heading">笼位分配结果</h3>
              <button onClick={() => setAllocResult(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
                <div className="text-xs text-emerald-400 mb-1">分配笼位</div>
                <div className="text-lg font-bold text-white font-mono-data">{allocResult.cage.id}</div>
                <div className="text-xs text-slate-400 mt-1">
                  {ROOM_MAP[allocResult.cage.roomId] || allocResult.cage.roomId} · 笼架 {allocResult.cage.rackId?.split('-').pop()}
                </div>
              </div>
              <div className="rounded-lg border border-[#1e3050] bg-[#0a1628] p-3 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">隔离级别</span>
                  <span className={`font-medium ${
                    allocResult.isolationLevel === 'maximum' ? 'text-red-400' :
                    allocResult.isolationLevel === 'enhanced' ? 'text-amber-400' : 'text-blue-400'
                  }`}>
                    {ISO_LABELS[allocResult.isolationLevel] || allocResult.isolationLevel}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">品系</span>
                  <span className="text-slate-300">{allocResult.cage.animalStrain}</span>
                </div>
              </div>
              <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
                <div className="text-xs text-blue-400 mb-1">匹配策略</div>
                <div className="text-sm text-slate-300">{allocResult.matchReason}</div>
              </div>
              <button
                onClick={() => setAllocResult(null)}
                className="w-full py-2 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 transition-colors"
              >
                确认
              </button>
            </div>
          </div>
        </div>
      )}

      {showAlloc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowAlloc(false)} />
          <div className="relative w-full max-w-md bg-[#0f1b2d] border border-[#1e3050] rounded-2xl shadow-2xl p-6 animate-fade-in">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-white font-heading">分配笼位</h3>
              <button onClick={() => setShowAlloc(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">动物品系</label>
                <select
                  value={form.strain}
                  onChange={e => setForm(f => ({ ...f, strain: e.target.value }))}
                  className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50"
                >
                  {STRAINS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">实验类型</label>
                <select
                  value={form.experimentType}
                  onChange={e => setForm(f => ({ ...f, experimentType: e.target.value }))}
                  className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50"
                >
                  {EXP_TYPES.map(t => <option key={t} value={t}>{EXPERIMENT_TYPE_LABELS[t]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">隔离级别</label>
                <select
                  value={form.isolationLevel}
                  onChange={e => setForm(f => ({ ...f, isolationLevel: e.target.value }))}
                  className="w-full bg-[#0a1628] border border-[#1e3050] rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50"
                >
                  {ISO_LEVELS.map(l => <option key={l} value={l}>{ISO_LABELS[l]}</option>)}
                </select>
              </div>
              <button
                onClick={handleAllocate}
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
              >
                {submitting ? '提交中...' : '确认分配'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
