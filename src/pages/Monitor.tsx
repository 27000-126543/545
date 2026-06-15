import { useState, useEffect, useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { format } from 'date-fns'
import { useAppStore } from '@/store'
import type { Thresholds } from '@/types'

const ROOM_IDS = ['room-01', 'room-02', 'room-03'] as const
const ROOM_NAMES: Record<string, string> = { 'room-01': 'SPF-01', 'room-02': 'SPF-02', 'room-03': 'SPF-03' }
const CHART_PARAMS = [
  { key: 'temperature' as const, label: '温度', unit: '°C', color: '#10b981', invert: false },
  { key: 'humidity' as const, label: '湿度', unit: '%', color: '#3b82f6', invert: false },
  { key: 'pressureDiff' as const, label: '压差', unit: 'Pa', color: '#8b5cf6', invert: true },
  { key: 'ammonia' as const, label: '氨气', unit: 'ppm', color: '#f59e0b', invert: false },
]

function buildChartOption(
  data: { time: string; value: number }[],
  th: { warning: number; danger: number; critical: number },
  color: string,
  unit: string,
) {
  const markLines = [
    { yAxis: th.warning, lineStyle: { color: '#fbbf24', type: 'dashed' as const, width: 1 }, label: { formatter: '预警', color: '#fbbf24', fontSize: 9, position: 'insideEndTop' as const } },
    { yAxis: th.danger, lineStyle: { color: '#f97316', type: 'dashed' as const, width: 1 }, label: { formatter: '危险', color: '#f97316', fontSize: 9, position: 'insideEndTop' as const } },
    { yAxis: th.critical, lineStyle: { color: '#ef4444', type: 'dashed' as const, width: 1 }, label: { formatter: '临界', color: '#ef4444', fontSize: 9, position: 'insideEndTop' as const } },
  ]

  return {
    backgroundColor: 'transparent',
    textStyle: { color: '#94a3b8' },
    grid: { left: 50, right: 60, top: 20, bottom: 25 },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#0f1b2d',
      borderColor: '#1e3050',
      textStyle: { color: '#cbd5e1', fontSize: 11 },
      valueFormatter: (v: number) => `${v.toFixed(1)} ${unit}`,
    },
    xAxis: {
      type: 'category',
      data: data.map(d => d.time),
      axisLine: { lineStyle: { color: '#1e3050' } },
      axisLabel: { color: '#64748b', fontSize: 9 },
      axisTick: { show: false },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#1e3050' } },
      axisLabel: { color: '#64748b', fontSize: 10 },
      axisLine: { show: false },
    },
    series: [
      {
        type: 'line',
        data: data.map(d => d.value),
        smooth: true,
        symbol: 'none',
        lineStyle: { color, width: 2 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: color + '30' },
              { offset: 1, color: color + '03' },
            ],
          },
        },
        markLine: {
          silent: true,
          symbol: 'none',
          data: markLines,
        },
      },
    ],
  }
}

export default function Monitor() {
  const { envRecords, ivcStatuses, thresholds, fetchAll } = useAppStore()
  const [selectedRoom, setSelectedRoom] = useState<string>(ROOM_IDS[0])

  useEffect(() => { fetchAll() }, [fetchAll])

  const roomTh = useMemo<Thresholds>(() =>
    thresholds.find(t => t.roomId === selectedRoom) || {
      roomId: selectedRoom,
      temperature: { warning: 24, danger: 26, critical: 28 },
      humidity: { warning: 60, danger: 70, critical: 80 },
      pressureDiff: { warning: 10, danger: 8, critical: 5 },
      ammonia: { warning: 14, danger: 20, critical: 25 },
    } as any,
    [thresholds, selectedRoom]
  )

  const filteredRecords = useMemo(() => envRecords.filter(r => r.roomId === selectedRoom), [envRecords, selectedRoom])
  const filteredIVC = useMemo(() => {
    const list = ivcStatuses.filter(s => s.roomId === selectedRoom)
    return list.sort((a, b) => a.rackIndex - b.rackIndex)
  }, [ivcStatuses, selectedRoom])

  const chartData = useMemo(() => {
    const sorted = [...filteredRecords].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    const last24h = sorted.slice(-48)
    return CHART_PARAMS.map(p => ({
      ...p,
      data: last24h.map(r => ({ time: format(new Date(r.timestamp), 'HH:mm'), value: r[p.key] })),
    }))
  }, [filteredRecords])

  const filterColor = (status: string) => {
    if (status === 'normal' || status === 'good') return 'text-emerald-400'
    if (status === 'warning') return 'text-amber-400'
    if (status === 'replace') return 'text-orange-400'
    return 'text-red-400'
  }

  const statusLabel = (status: string) => {
    if (status === 'normal') return '正常'
    if (status === 'warning') return '预警'
    if (status === 'replace') return '需更换'
    if (status === 'danger') return '危险'
    return '异常'
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-heading font-bold text-white">环境监控详情</h1>
        <div className="flex gap-2">
          {ROOM_IDS.map(id => (
            <button
              key={id}
              onClick={() => setSelectedRoom(id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedRoom === id
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/40'
                  : 'bg-[#0f1b2d] text-slate-400 border border-[#1e3050] hover:border-[#2a4060]'
              }`}
            >
              {ROOM_NAMES[id] || id}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {chartData.map(c => (
          <div key={c.key} className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
            <h3 className="text-xs font-heading font-semibold text-slate-400 mb-2">
              {c.label}趋势 <span className="text-slate-600">({c.unit})</span>
            </h3>
            <ReactECharts
              option={buildChartOption(c.data, roomTh[c.key] as any, c.color, c.unit)}
              style={{ height: 200 }}
              notMerge={true}
              lazyUpdate={false}
            />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-5">
        <h3 className="text-sm font-heading font-semibold text-slate-300 mb-4">IVC 笼架监控</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1e3050]">
                <th className="text-left py-2 px-3 text-slate-500 font-medium">笼架编号</th>
                <th className="text-left py-2 px-3 text-slate-500 font-medium">风机转速</th>
                <th className="text-left py-2 px-3 text-slate-500 font-medium">送风温度</th>
                <th className="text-left py-2 px-3 text-slate-500 font-medium">回风温度</th>
                <th className="text-left py-2 px-3 text-slate-500 font-medium">运行状态</th>
                <th className="text-left py-2 px-3 text-slate-500 font-medium">过滤器压差</th>
              </tr>
            </thead>
            <tbody>
              {filteredIVC.length === 0 && (
                <tr><td colSpan={6} className="py-4 text-center text-slate-600">暂无IVC数据</td></tr>
              )}
              {filteredIVC.map((ivc) => (
                <tr key={ivc.rackId} className="border-b border-[#1e3050]/50 hover:bg-[#0a1628]/50 transition-colors">
                  <td className="py-2.5 px-3 font-mono-data text-slate-300">Rack-{String(ivc.rackIndex + 1).padStart(2, '0')}</td>
                  <td className="py-2.5 px-3 font-mono-data text-slate-300">{ivc.fanSpeed} <span className="text-slate-600">RPM</span></td>
                  <td className="py-2.5 px-3 font-mono-data text-slate-300">{ivc.supplyTemp.toFixed(1)}°C</td>
                  <td className="py-2.5 px-3 font-mono-data text-slate-300">{ivc.returnTemp.toFixed(1)}°C</td>
                  <td className="py-2.5 px-3">
                    <span className={`${filterColor(ivc.status)} text-xs`}>
                      {statusLabel(ivc.status)}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-data text-slate-300">{ivc.filterPressure} <span className="text-slate-600">Pa</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-5">
        <h3 className="text-sm font-heading font-semibold text-slate-300 mb-4">阈值配置</h3>
        <div className="grid grid-cols-2 gap-6">
          {(['temperature', 'humidity', 'pressureDiff', 'ammonia'] as const).map(param => (
            <div key={param} className="space-y-2">
              <h4 className="text-xs font-heading font-semibold text-slate-300">
                { { temperature: '温度 (°C)', humidity: '湿度 (%)', pressureDiff: '压差 (Pa)', ammonia: '氨气 (ppm)' }[param] }
              </h4>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'warning', label: '预警', color: 'text-amber-400', bg: 'bg-amber-500/10' },
                  { key: 'danger', label: '危险', color: 'text-orange-400', bg: 'bg-orange-500/10' },
                  { key: 'critical', label: '临界', color: 'text-red-400', bg: 'bg-red-500/10' },
                ].map(f => (
                  <div key={f.key}>
                    <label className="text-[10px] text-slate-500 block mb-1">{f.label}</label>
                    <div className={`${f.bg} border border-[#1e3050] rounded px-2 py-1.5 font-mono-data text-xs ${f.color} text-center`}>
                      {(roomTh[param] as any)[f.key]}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[10px] text-slate-600">* 阈值配置请联系系统管理员修改</p>
      </div>
    </div>
  )
}
