import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { Search, AlertTriangle, X, PawPrint, ShieldCheck, FlaskConical, Trash2, Clock } from 'lucide-react'
import { useAppStore } from '@/store'
import StatusBadge from '@/components/StatusBadge'
import { ANIMAL_STATUS_LABELS } from '@/types'
import type { Animal } from '@/types'
import { cn } from '@/lib/utils'

const STRAINS = ['SD大鼠', 'C57BL/6小鼠', 'BALB/c小鼠', '比格犬', '新西兰兔', '裸鼠']
const GROUPS = ['课题组A', '课题组B', '课题组C']
const STATUS_OPTIONS: Animal['status'][] = ['quarantine', 'feeding', 'experiment', 'pending_disposal']
const STATUS_TRANSITIONS: Record<string, Animal['status'][]> = {
  quarantine: ['feeding'],
  feeding: ['experiment', 'pending_disposal'],
  experiment: ['feeding', 'pending_disposal'],
  pending_disposal: [],
}

export default function Animals() {
  const { animals, loading, updateAnimalStatus } = useAppStore()
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [strainFilter, setStrainFilter] = useState<string>('')
  const [groupFilter, setGroupFilter] = useState<string>('')
  const [searchId, setSearchId] = useState('')
  const [selectedAnimal, setSelectedAnimal] = useState<Animal | null>(null)

  const overdueAnimals = useMemo(() => animals.filter(a => a.overdueExperiment), [animals])

  const stats = useMemo(() => ({
    total: animals.length,
    quarantine: animals.filter(a => a.status === 'quarantine').length,
    feeding: animals.filter(a => a.status === 'feeding').length,
    experiment: animals.filter(a => a.status === 'experiment').length,
    pending_disposal: animals.filter(a => a.status === 'pending_disposal').length,
    overdue: overdueAnimals.length,
  }), [animals, overdueAnimals])

  const filtered = useMemo(() => animals.filter(a => {
    if (statusFilter && a.status !== statusFilter) return false
    if (strainFilter && a.strain !== strainFilter) return false
    if (groupFilter && a.group !== groupFilter) return false
    if (searchId && !a.id.toLowerCase().includes(searchId.toLowerCase())) return false
    return true
  }), [animals, statusFilter, strainFilter, groupFilter, searchId])

  const statItems = [
    { label: '总数', value: stats.total, icon: PawPrint, color: 'text-blue-400' },
    { label: '检疫', value: stats.quarantine, icon: ShieldCheck, color: 'text-amber-400' },
    { label: '饲养', value: stats.feeding, icon: PawPrint, color: 'text-emerald-400' },
    { label: '实验', value: stats.experiment, icon: FlaskConical, color: 'text-purple-400' },
    { label: '待处置', value: stats.pending_disposal, icon: Trash2, color: 'text-red-400' },
    { label: '超期', value: stats.overdue, icon: Clock, color: stats.overdue > 0 ? 'text-red-500' : 'text-slate-500' },
  ]

  if (loading) {
    return <div className="flex h-96 items-center justify-center text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-5">
      <h1 className="font-heading text-xl font-semibold text-white">动物管理</h1>

      {overdueAnimals.length > 0 && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-4 space-y-3">
          <div className="flex items-center gap-2 text-red-400 font-heading font-medium">
            <AlertTriangle className="h-4 w-4" />
            <span>超期预警 ({overdueAnimals.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {overdueAnimals.map(a => (
              <div key={a.id} className="flex items-center gap-2 rounded bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-sm">
                <span className="font-mono-data text-red-300">{a.id}</span>
                <span className="text-slate-400">{a.strain}</span>
                <button
                  className="rounded bg-red-500/20 px-2 py-0.5 text-[10px] text-red-300 hover:bg-red-500/30 transition-colors"
                  onClick={() => setSelectedAnimal(a)}
                >
                  通知
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-6 gap-3">
        {statItems.map(s => (
          <div key={s.label} className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-3 text-center">
            <s.icon className={cn('h-4 w-4 mx-auto mb-1', s.color)} />
            <div className={cn('font-mono-data text-lg font-bold', s.color)}>{s.value}</div>
            <div className="text-[10px] text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
          <input
            className="w-full rounded-lg border border-[#1e3050] bg-[#0f1b2d] py-2 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-600 focus:border-blue-500/50 focus:outline-none"
            placeholder="搜索动物编号..."
            value={searchId}
            onChange={e => setSearchId(e.target.value)}
          />
        </div>
        <select
          className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] px-3 py-2 text-sm text-slate-300 focus:outline-none"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">全部状态</option>
          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{ANIMAL_STATUS_LABELS[s]}</option>)}
        </select>
        <select
          className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] px-3 py-2 text-sm text-slate-300 focus:outline-none"
          value={strainFilter}
          onChange={e => setStrainFilter(e.target.value)}
        >
          <option value="">全部品系</option>
          {STRAINS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] px-3 py-2 text-sm text-slate-300 focus:outline-none"
          value={groupFilter}
          onChange={e => setGroupFilter(e.target.value)}
        >
          <option value="">全部课题组</option>
          {GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-slate-600 text-sm">暂无匹配的动物数据</div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map(animal => (
            <div
              key={animal.id}
              onClick={() => setSelectedAnimal(animal)}
              className="group cursor-pointer rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-4 hover:border-blue-500/40 transition-colors space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-data text-base font-semibold text-white">{animal.id}</span>
                <div className="flex items-center gap-2">
                  {animal.overdueExperiment && (
                    <AlertTriangle className="h-4 w-4 text-red-500 animate-pulse-subtle" />
                  )}
                  <StatusBadge status={animal.status} labels={ANIMAL_STATUS_LABELS} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-700/50 px-2 py-0.5 text-[10px] text-slate-300">{animal.strain}</span>
                <span className="text-xs text-slate-500">笼位 {animal.cageId}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="text-slate-500">入场日期</div>
                <div className="text-slate-300 font-mono-data">{format(new Date(animal.entryDate), 'yyyy-MM-dd')}</div>
                <div className="text-slate-500">课题组</div>
                <div className="text-slate-300">{animal.group}</div>
                <div className="text-slate-500">实验次数</div>
                <div className="text-slate-300">
                  <span className="font-mono-data">{animal.experimentCount}</span>
                  {animal.consecutiveOps > 0 && (
                    <span className="ml-1 text-amber-400 text-[10px]">连续{animal.consecutiveOps}次</span>
                  )}
                </div>
                <div className="text-slate-500">最近操作</div>
                <div className="font-mono-data text-slate-300">
                  {animal.lastOperationDate ? format(new Date(animal.lastOperationDate), 'yyyy-MM-dd') : '-'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedAnimal && (
        <div className="fixed inset-0 z-50 flex justify-end" onClick={() => setSelectedAnimal(null)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="relative w-[400px] h-full bg-[#0f1b2d] border-l border-[#1e3050] p-6 overflow-y-auto animate-slide-in-right"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-lg font-semibold text-white">动物详情</h2>
              <button onClick={() => setSelectedAnimal(null)} className="text-slate-500 hover:text-slate-300">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="text-center">
                <div className="font-mono-data text-2xl font-bold text-white">{selectedAnimal.id}</div>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="rounded bg-slate-700/50 px-2 py-0.5 text-xs text-slate-300">{selectedAnimal.strain}</span>
                  <StatusBadge status={selectedAnimal.status} labels={ANIMAL_STATUS_LABELS} size="md" />
                </div>
              </div>
              <div className="space-y-2 text-sm">
                {([
                  ['笼位编号', selectedAnimal.cageId],
                  ['入场日期', format(new Date(selectedAnimal.entryDate), 'yyyy-MM-dd')],
                  ['课题组', selectedAnimal.group],
                  ['实验次数', String(selectedAnimal.experimentCount)],
                  ['连续操作', `${selectedAnimal.consecutiveOps}次`],
                  ['最近操作', selectedAnimal.lastOperationDate ? format(new Date(selectedAnimal.lastOperationDate), 'yyyy-MM-dd') : '-'],
                ] as const).map(([label, value]) => (
                  <div key={label} className="flex justify-between border-b border-[#1e3050]/50 pb-2">
                    <span className="text-slate-500">{label}</span>
                    <span className="font-mono-data text-slate-200">{value}</span>
                  </div>
                ))}
              </div>
              {selectedAnimal.overdueExperiment && (
                <div className="flex items-center gap-2 rounded bg-red-500/10 border border-red-500/20 px-3 py-2 text-sm text-red-400">
                  <AlertTriangle className="h-4 w-4 animate-pulse-subtle" />
                  <span>实验已超期，请及时处理</span>
                </div>
              )}
              <div className="pt-2">
                <label className="text-sm text-slate-400 mb-2 block">变更状态</label>
                <div className="flex gap-2">
                  <select
                    id="status-select"
                    className="flex-1 rounded-lg border border-[#1e3050] bg-[#0a1628] px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500/50"
                    defaultValue=""
                  >
                    <option value="" disabled>选择目标状态</option>
                    {STATUS_TRANSITIONS[selectedAnimal.status]?.map(s => (
                      <option key={s} value={s}>{ANIMAL_STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => {
                      const sel = document.getElementById('status-select') as HTMLSelectElement
                      if (sel.value) {
                        updateAnimalStatus(selectedAnimal.id, sel.value)
                        setSelectedAnimal(null)
                      }
                    }}
                    disabled={!STATUS_TRANSITIONS[selectedAnimal.status]?.length}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    确认
                  </button>
                </div>
                {!STATUS_TRANSITIONS[selectedAnimal.status]?.length && (
                  <p className="mt-1 text-xs text-slate-600">当前状态无可转换的目标状态</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
