import { useState, useEffect, useMemo } from 'react'
import { Thermometer, Droplets, Wind, Cloud, Activity, Users, Calendar, AlertTriangle, CheckCircle, TrendingUp, PawPrint } from 'lucide-react'
import { useAppStore } from '@/store'
import ParameterCard from '@/components/ParameterCard'
import StatusBadge from '@/components/StatusBadge'
import { ANIMAL_STATUS_LABELS, CAGE_STATUS_LABELS } from '@/types'

function getStatus(value: number, thresholds: { warning: number; danger: number; critical: number }, lowerIsWorse?: boolean): 'normal' | 'warning' | 'danger' | 'critical' {
  if (lowerIsWorse) {
    if (value <= thresholds.critical) return 'critical'
    if (value <= thresholds.danger) return 'danger'
    if (value <= thresholds.warning) return 'warning'
    return 'normal'
  }
  if (value >= thresholds.critical) return 'critical'
  if (value >= thresholds.danger) return 'danger'
  if (value >= thresholds.warning) return 'warning'
  return 'normal'
}

const CAGE_COLORS: Record<string, string> = {
  available: 'bg-emerald-500/80 shadow-emerald-500/20',
  occupied: 'bg-blue-500/80 shadow-blue-500/20',
  disinfecting: 'bg-amber-500/80 shadow-amber-500/20',
  maintenance: 'bg-red-500/80 shadow-red-500/20',
}

export default function Dashboard() {
  const { rooms, envRecords, cages, animals, schedules, approvals, alerts, thresholds, fetchAll, fetchEnvCurrent, fetchAlerts, setAlertPanelOpen } = useAppStore()
  const [selectedRoom, setSelectedRoom] = useState<string>('all')
  const [hoveredCage, setHoveredCage] = useState<string | null>(null)

  useEffect(() => { fetchAll() }, [fetchAll])
  useEffect(() => {
    const id = setInterval(() => { fetchEnvCurrent(); fetchAlerts() }, 5000)
    return () => clearInterval(id)
  }, [fetchEnvCurrent, fetchAlerts])

  const filteredRecords = useMemo(() =>
    selectedRoom === 'all' ? envRecords : envRecords.filter(r => r.roomId === selectedRoom),
    [envRecords, selectedRoom]
  )

  const filteredCages = useMemo(() =>
    selectedRoom === 'all' ? cages : cages.filter(c => c.roomId === selectedRoom),
    [cages, selectedRoom]
  )

  const roomTh = useMemo(() => {
    if (selectedRoom === 'all') return thresholds[0] || null
    return thresholds.find(t => t.roomId === selectedRoom) || null
  }, [thresholds, selectedRoom])

  const avgTemp = filteredRecords.length > 0
    ? filteredRecords.reduce((s, r) => s + r.temperature, 0) / filteredRecords.length : 0
  const avgHumidity = filteredRecords.length > 0
    ? filteredRecords.reduce((s, r) => s + r.humidity, 0) / filteredRecords.length : 0
  const avgPressure = filteredRecords.length > 0
    ? filteredRecords.reduce((s, r) => s + r.pressureDiff, 0) / filteredRecords.length : 0
  const avgAmmonia = filteredRecords.length > 0
    ? filteredRecords.reduce((s, r) => s + r.ammonia, 0) / filteredRecords.length : 0

  const tempStatus = roomTh ? getStatus(avgTemp, roomTh.temperature) : 'normal'
  const humStatus = roomTh ? getStatus(avgHumidity, roomTh.humidity) : 'normal'
  const presStatus = roomTh ? getStatus(avgPressure, roomTh.pressureDiff, true) : 'normal'
  const ammStatus = roomTh ? getStatus(avgAmmonia, roomTh.ammonia) : 'normal'

  const paramCards = [
    { title: '温度', value: avgTemp, unit: '°C', icon: <Thermometer size={18} />, status: tempStatus, trend: filteredRecords.map(r => r.temperature).slice(-24), min: 18, max: 32 },
    { title: '湿度', value: avgHumidity, unit: '%', icon: <Droplets size={18} />, status: humStatus, trend: filteredRecords.map(r => r.humidity).slice(-24), min: 30, max: 90 },
    { title: '压差', value: avgPressure, unit: 'Pa', icon: <Wind size={18} />, status: presStatus, trend: filteredRecords.map(r => r.pressureDiff).slice(-24), min: 0, max: 60 },
    { title: '氨气', value: avgAmmonia, unit: 'ppm', icon: <Cloud size={18} />, status: ammStatus, trend: filteredRecords.map(r => r.ammonia).slice(-24), min: 0, max: 30 },
  ]

  const quickStats = [
    { label: '动物总数', value: animals.length, icon: <PawPrint size={16} />, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: '可用笼位', value: cages.filter(c => c.status === 'available').length, icon: <CheckCircle size={16} />, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: '活跃实验', value: schedules.filter(s => s.status === 'in_progress').length, icon: <Activity size={16} />, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: '待审批', value: approvals.filter(a => a.status === 'pending').length, icon: <Calendar size={16} />, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: '活跃告警', value: alerts.filter(a => !a.acknowledged).length, icon: <AlertTriangle size={16} />, color: 'text-red-400', bg: 'bg-red-500/10' },
  ]

  const recentSchedules = useMemo(() =>
    [...schedules].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6),
    [schedules]
  )

  const racks = useMemo(() => {
    const rackMap = new Map<string, typeof cages>()
    for (const cage of filteredCages) {
      const key = cage.rackId
      if (!rackMap.has(key)) rackMap.set(key, [])
      rackMap.get(key)!.push(cage)
    }
    return Array.from(rackMap.entries())
      .map(([id, cageList]) => ({ id, cages: cageList.sort((a, b) => a.col - b.col) }))
      .sort((a, b) => {
        const ai = parseInt(a.id.split('-').pop() || '0')
        const bi = parseInt(b.id.split('-').pop() || '0')
        return ai - bi
      })
  }, [filteredCages])

  const selectedRoomName = useMemo(() => {
    if (selectedRoom === 'all') return '全部房间'
    const room = rooms.find(r => r.id === selectedRoom)
    return room?.name || selectedRoom
  }, [selectedRoom, rooms])

  const unackAlerts = alerts.filter(a => !a.acknowledged)
  const hasCriticalAlert = unackAlerts.some(a => a.level === 'critical')

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-heading font-bold text-white">实时监控仪表盘</h1>
          <p className="text-xs text-slate-500 mt-0.5">SPF级实验动物中心 · 环境监控系统</p>
        </div>
        <div className="flex items-center gap-3">
          {hasCriticalAlert && (
            <div className="flex items-center gap-2 bg-red-500/15 border border-red-500/40 rounded-lg px-3 py-1.5 animate-pulse-subtle">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span className="text-xs text-red-400 font-medium">存在危急告警</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-subtle" />
            <span className="text-xs text-slate-500">实时同步中</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {paramCards.map(p => <ParameterCard key={p.title} {...p} />)}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setSelectedRoom('all')}
          className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
            selectedRoom === 'all'
              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
              : 'bg-[#0f1b2d] text-slate-400 border border-[#1e3050] hover:border-[#2a4060]'
          }`}
        >
          全部房间
        </button>
        {rooms.map(room => (
          <button
            key={room.id}
            onClick={() => setSelectedRoom(room.id)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
              selectedRoom === room.id
                ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                : 'bg-[#0f1b2d] text-slate-400 border border-[#1e3050] hover:border-[#2a4060]'
            }`}
          >
            {room.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_300px] gap-5">
        <div className="space-y-5">
          <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-heading font-semibold text-slate-200">房间布局 · 笼架状态</h2>
                <p className="text-[10px] text-slate-500 mt-0.5">{selectedRoomName} · {racks.length} 个笼架 · {filteredCages.length} 个笼位</p>
              </div>
              <div className="flex gap-4 text-[10px] text-slate-500">
                {Object.entries(CAGE_STATUS_LABELS).map(([key, label]) => (
                  <span key={key} className="flex items-center gap-1">
                    <span className={`w-2 h-2 rounded-sm ${CAGE_COLORS[key] || 'bg-slate-500'}`} />
                    {label}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {racks.slice(0, 8).map(rack => (
                <div
                  key={rack.id}
                  className="rounded-lg border border-[#1e3050] bg-[#0a1628]/40 p-2.5 hover:border-blue-500/30 hover:bg-[#0a1628]/70 transition-all duration-300 group"
                >
                  <div className="text-[10px] text-slate-500 mb-2 font-mono-data flex items-center justify-between">
                    <span>笼架 {rack.id.split('-').pop()}</span>
                    <span className="text-slate-600">{rack.cages.length}笼</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {rack.cages.slice(0, 6).map(cage => (
                      <div
                        key={cage.id}
                        className="relative"
                        onMouseEnter={() => setHoveredCage(cage.id)}
                        onMouseLeave={() => setHoveredCage(null)}
                      >
                        <div
                          className={`aspect-square rounded-sm shadow-sm transition-all duration-200 hover:scale-125 hover:z-20 cursor-pointer ${CAGE_COLORS[cage.status] || 'bg-slate-700/50'}`}
                        />
                        {hoveredCage === cage.id && (
                          <div className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full z-30 bg-[#0a1628] border border-[#2a4060] rounded px-2 py-1.5 text-[9px] text-slate-300 whitespace-nowrap shadow-xl pointer-events-none">
                            <div className="font-mono-data text-slate-200 mb-0.5">{cage.id}</div>
                            <div className="text-slate-500">状态: {CAGE_STATUS_LABELS[cage.status]}</div>
                            {cage.animalStrain && <div className="text-slate-500">品系: {cage.animalStrain}</div>}
                          </div>
                        )}
                      </div>
                    ))}
                    {Array.from({ length: Math.max(0, 6 - rack.cages.length) }).map((_, i) => (
                      <div key={`empty-${i}`} className="aspect-square rounded-sm border border-dashed border-[#1e3050] opacity-40" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
              <h3 className="text-xs font-heading font-semibold text-slate-400 mb-3 flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5" />
                动物状态分布
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(['quarantine', 'feeding', 'experiment', 'pending_disposal'] as const).map(status => {
                  const count = animals.filter(a => a.status === status).length
                  const pct = animals.length > 0 ? (count / animals.length) * 100 : 0
                  return (
                    <div key={status} className="bg-[#0a1628]/40 rounded-lg p-2.5 border border-[#1e3050]/50">
                      <div className="flex items-center justify-between mb-1">
                        <StatusBadge status={status} labels={ANIMAL_STATUS_LABELS} size="sm" />
                        <span className="text-sm font-mono-data font-semibold text-white">{count}</span>
                      </div>
                      <div className="h-1 bg-[#1e3050] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
              <h3 className="text-xs font-heading font-semibold text-slate-400 mb-3 flex items-center gap-2">
                <Users className="w-3.5 h-3.5" />
                课题组分布
              </h3>
              <div className="space-y-2">
                {['课题组A', '课题组B', '课题组C'].map(group => {
                  const count = animals.filter(a => a.group === group).length
                  const pct = animals.length > 0 ? (count / animals.length) * 100 : 0
                  const colors: Record<string, string> = { '课题组A': 'from-blue-500 to-cyan-400', '课题组B': 'from-purple-500 to-pink-400', '课题组C': 'from-emerald-500 to-teal-400' }
                  return (
                    <div key={group}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] text-slate-400">{group}</span>
                        <span className="text-[11px] font-mono-data text-slate-300">{count}只</span>
                      </div>
                      <div className="h-1.5 bg-[#1e3050] rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${colors[group] || 'from-blue-500 to-cyan-400'} rounded-full transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
            <h3 className="text-xs font-heading font-semibold text-slate-400 mb-3">快速统计</h3>
            <div className="space-y-2.5">
              {quickStats.map(s => (
                <div key={s.label} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg ${s.bg} flex items-center justify-center`}>
                      <span className={s.color}>{s.icon}</span>
                    </div>
                    <span className="text-xs text-slate-400">{s.label}</span>
                  </div>
                  <span className="font-mono-data text-sm font-semibold text-white">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-heading font-semibold text-slate-400">最近告警</h3>
              <button
                onClick={() => setAlertPanelOpen(true)}
                className="text-[10px] text-blue-400 hover:text-blue-300 transition-colors"
              >
                查看全部
              </button>
            </div>
            <div className="space-y-2 max-h-[180px] overflow-y-auto scrollbar-thin">
              {unackAlerts.slice(0, 5).map(alert => (
                <div
                  key={alert.id}
                  className={`flex items-start gap-2 p-2 rounded-lg border-l-2 bg-[#0a1628]/40
                    ${alert.level === 'critical' ? 'border-red-500' : alert.level === 'danger' ? 'border-orange-500' : 'border-amber-500'}`}
                >
                  <AlertTriangle className={`w-3.5 h-3.5 flex-shrink-0 mt-0.5
                    ${alert.level === 'critical' ? 'text-red-400' : alert.level === 'danger' ? 'text-orange-400' : 'text-amber-400'}`}
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-300 line-clamp-2">{alert.message}</p>
                    <p className="text-[9px] text-slate-600 mt-0.5">
                      {new Date(alert.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              {unackAlerts.length === 0 && (
                <div className="text-center text-slate-600 py-6">
                  <CheckCircle className="w-6 h-6 mx-auto mb-1 opacity-30" />
                  <p className="text-[10px]">暂无告警</p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
            <h3 className="text-xs font-heading font-semibold text-slate-400 mb-3">最近调度</h3>
            <div className="space-y-2 max-h-[200px] overflow-y-auto scrollbar-thin">
              {recentSchedules.length === 0 && <div className="text-xs text-slate-600 text-center py-4">暂无数据</div>}
              {recentSchedules.map(s => (
                <div key={s.id} className="flex items-center justify-between py-1.5 border-b border-[#1e3050]/50 last:border-0">
                  <div>
                    <div className="text-[11px] text-slate-300">
                      {s.type === 'drug_admin' ? '给药' : s.type === 'blood_collection' ? '采血' : '行为学测试'}
                      <span className="text-slate-600 ml-1.5">· {s.operator}</span>
                    </div>
                    <div className="text-[9px] text-slate-600 font-mono-data">{s.date} {s.time}</div>
                  </div>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full
                    ${s.status === 'in_progress' ? 'bg-blue-500/15 text-blue-400' :
                      s.status === 'approved' ? 'bg-emerald-500/15 text-emerald-400' :
                      s.status === 'pending' ? 'bg-amber-500/15 text-amber-400' :
                      s.status === 'completed' ? 'bg-slate-500/15 text-slate-400' :
                      'bg-red-500/15 text-red-400'}`}
                  >
                    {s.status === 'pending' ? '待审批' : s.status === 'approved' ? '已审批' : s.status === 'in_progress' ? '进行中' : s.status === 'completed' ? '已完成' : '已取消'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
