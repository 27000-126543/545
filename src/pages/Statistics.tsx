import { useState, useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { format, subDays, subMonths } from 'date-fns'
import { FileDown, PawPrint, FlaskConical, TrendingUp, AlertTriangle } from 'lucide-react'
import jsPDF from 'jspdf'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'

type TimeRange = '7d' | '30d' | '3m' | 'custom'

const GROUPS = ['课题组A', '课题组B', '课题组C']
const STRAINS = ['SD大鼠', 'C57BL/6小鼠', 'BALB/c小鼠', '比格犬', '新西兰兔', '裸鼠']

const darkAxis = { axisLine: { lineStyle: { color: '#1e3050' } }, axisLabel: { color: '#64748b', fontSize: 10 }, axisTick: { show: false } }
const darkSplit = { splitLine: { lineStyle: { color: '#1e3050' } } }
const darkTooltip = { backgroundColor: '#0f1b2d', borderColor: '#1e3050', textStyle: { color: '#cbd5e1', fontSize: 11 } }

export default function Statistics() {
  const { animals, schedules } = useAppStore()
  const [timeRange, setTimeRange] = useState<TimeRange>('30d')

  const dateRange = useMemo(() => {
    const now = new Date()
    let start: Date
    if (timeRange === '7d') start = subDays(now, 7)
    else if (timeRange === '30d') start = subDays(now, 30)
    else if (timeRange === '3m') start = subMonths(now, 3)
    else start = subDays(now, 30)
    return { start, end: now }
  }, [timeRange])

  const stats = useMemo(() => {
    const totalAnimals = animals.length
    const completed = schedules.filter(s => s.status === 'completed').length
    const overdue = animals.filter(a => a.overdueExperiment).length
    const total = schedules.length || 1
    return {
      totalAnimals,
      experimentsCompleted: completed,
      completionRate: Math.round((completed / total) * 100),
      overdueRate: Math.round((overdue / total) * 100),
    }
  }, [animals, schedules])

  const strainData = useMemo(() => {
    const counts: Record<string, number> = {}
    STRAINS.forEach(s => { counts[s] = 0 })
    animals.forEach(a => { counts[a.strain] = (counts[a.strain] || 0) + 1 })
    return Object.entries(counts).filter(([, v]) => v > 0)
  }, [animals])

  const groupData = useMemo(() => {
    const counts: Record<string, number> = {}
    GROUPS.forEach(g => { counts[g] = 0 })
    animals.forEach(a => { counts[a.group] = (counts[a.group] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [animals])

  const monthlyData = useMemo(() => {
    const months: string[] = []
    const usageArr: number[] = []
    const completionArr: number[] = []
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i)
      const key = format(d, 'yyyy-MM')
      months.push(format(d, 'MM月'))
      const monthAnimals = animals.filter(a => format(new Date(a.entryDate), 'yyyy-MM') === key).length
      const monthCompleted = schedules.filter(s => s.status === 'completed' && format(new Date(s.date), 'yyyy-MM') === key).length
      usageArr.push(monthAnimals)
      completionArr.push(monthCompleted)
    }
    return { months, usageArr, completionArr }
  }, [animals, schedules])

  const strainChartOption = {
    backgroundColor: 'transparent',
    textStyle: { color: '#94a3b8' },
    grid: { left: 100, right: 30, top: 20, bottom: 20 },
    tooltip: { trigger: 'axis', ...darkTooltip },
    xAxis: { type: 'value', ...darkSplit, axisLine: { show: false }, axisLabel: { color: '#64748b', fontSize: 10 } },
    yAxis: { type: 'category', data: strainData.map(([n]) => n), ...darkAxis },
    series: [{
      type: 'bar', data: strainData.map(([, v]) => v), barWidth: 16,
      itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 1, y2: 0, colorStops: [{ offset: 0, color: '#3b82f6' }, { offset: 1, color: '#06b6d4' }] }, borderRadius: [0, 4, 4, 0] },
    }],
  }

  const pieChartOption = {
    backgroundColor: 'transparent',
    textStyle: { color: '#94a3b8' },
    tooltip: { trigger: 'item', ...darkTooltip },
    legend: { bottom: 0, textStyle: { color: '#94a3b8', fontSize: 10 } },
    series: [{
      type: 'pie', radius: ['45%', '70%'], center: ['50%', '45%'],
      data: groupData, label: { color: '#94a3b8', fontSize: 10 },
      itemStyle: { borderColor: '#0f1b2d', borderWidth: 2 },
      color: ['#3b82f6', '#8b5cf6', '#10b981'],
    }],
  }

  const gaugeChartOption = {
    backgroundColor: 'transparent',
    series: [{
      type: 'gauge', startAngle: 200, endAngle: -20,
      radius: '90%', center: ['50%', '55%'],
      min: 0, max: 100,
      axisLine: { lineStyle: { width: 14, color: [[0.6, '#10b981'], [0.8, '#f59e0b'], [1, '#ef4444']] } },
      pointer: { width: 4, length: '60%', itemStyle: { color: '#cbd5e1' } },
      axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
      detail: { valueAnimation: true, formatter: '{value}%', color: '#e2e8f0', fontSize: 20, fontFamily: 'JetBrains Mono', offsetCenter: [0, '30%'] },
      data: [{ value: stats.completionRate }],
    }],
  }

  const lineChartOption = {
    backgroundColor: 'transparent',
    textStyle: { color: '#94a3b8' },
    grid: { left: 50, right: 20, top: 30, bottom: 30 },
    tooltip: { trigger: 'axis', ...darkTooltip },
    legend: { data: ['动物使用量', '实验完成数'], textStyle: { color: '#94a3b8', fontSize: 10 }, top: 0 },
    xAxis: { type: 'category', data: monthlyData.months, ...darkAxis },
    yAxis: { type: 'value', ...darkSplit, axisLine: { show: false }, axisLabel: { color: '#64748b', fontSize: 10 } },
    series: [
      { name: '动物使用量', type: 'line', data: monthlyData.usageArr, smooth: true, symbol: 'circle', symbolSize: 6, lineStyle: { color: '#3b82f6', width: 2 }, itemStyle: { color: '#3b82f6' }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#3b82f640' }, { offset: 1, color: '#3b82f605' }] } } },
      { name: '实验完成数', type: 'line', data: monthlyData.completionArr, smooth: true, symbol: 'circle', symbolSize: 6, lineStyle: { color: '#10b981', width: 2 }, itemStyle: { color: '#10b981' }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#10b98140' }, { offset: 1, color: '#10b98105' }] } } },
    ],
  }

  const handleExportPDF = () => {
    const doc = new jsPDF()
    doc.setFontSize(20)
    doc.text('SPF Animal Center Monthly Report', 105, 20, { align: 'center' })
    doc.setFontSize(10)
    doc.text(`Date Range: ${format(dateRange.start, 'yyyy-MM-dd')} ~ ${format(dateRange.end, 'yyyy-MM-dd')}`, 105, 30, { align: 'center' })
    doc.setFontSize(12)
    doc.text('Key Statistics', 20, 45)
    doc.setFontSize(10)
    let y = 55
    const lines = [
      `Total Animals: ${stats.totalAnimals}`,
      `Experiments Completed: ${stats.experimentsCompleted}`,
      `Completion Rate: ${stats.completionRate}%`,
      `Overdue Rate: ${stats.overdueRate}%`,
      '',
      'Animal Usage by Strain:',
      ...strainData.map(([name, count]) => `  ${name}: ${count}`),
      '',
      'Animal Distribution by Group:',
      ...groupData.map(g => `  ${g.name}: ${g.value}`),
    ]
    lines.forEach(line => {
      doc.text(line, 20, y)
      y += 7
    })
    doc.save('spf-monthly-report.pdf')
  }

  const statCards = [
    { label: '动物使用总量', value: stats.totalAnimals, icon: PawPrint, color: 'text-blue-400' },
    { label: '实验完成数', value: stats.experimentsCompleted, icon: FlaskConical, color: 'text-emerald-400' },
    { label: '完成率', value: `${stats.completionRate}%`, icon: TrendingUp, color: stats.completionRate >= 80 ? 'text-emerald-400' : stats.completionRate >= 50 ? 'text-amber-400' : 'text-red-400' },
    { label: '超期率', value: `${stats.overdueRate}%`, icon: AlertTriangle, color: stats.overdueRate > 10 ? 'text-red-400' : 'text-amber-400' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-xl font-semibold text-white">统计报表</h1>
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {([['7d', '近7天'], ['30d', '近30天'], ['3m', '近3月']] as [TimeRange, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTimeRange(key)}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-medium transition-all border',
                  timeRange === key
                    ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                    : 'bg-[#0f1b2d] text-slate-400 border-[#1e3050] hover:border-[#2a4060]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 transition-colors"
          >
            <FileDown className="h-4 w-4" />
            导出月度报告
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {statCards.map(s => (
          <div key={s.label} className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-3 text-center">
            <s.icon className={cn('h-4 w-4 mx-auto mb-1', s.color)} />
            <div className={cn('font-mono-data text-lg font-bold', s.color)}>{s.value}</div>
            <div className="text-[10px] text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
          <h3 className="text-xs font-heading font-semibold text-slate-400 mb-2">品系使用分布</h3>
          <ReactECharts option={strainChartOption} style={{ height: 220 }} />
        </div>
        <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
          <h3 className="text-xs font-heading font-semibold text-slate-400 mb-2">课题组分布</h3>
          <ReactECharts option={pieChartOption} style={{ height: 220 }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
          <h3 className="text-xs font-heading font-semibold text-slate-400 mb-2">实验完成率</h3>
          <ReactECharts option={gaugeChartOption} style={{ height: 200 }} />
        </div>
        <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-4">
          <h3 className="text-xs font-heading font-semibold text-slate-400 mb-2">月度趋势</h3>
          <ReactECharts option={lineChartOption} style={{ height: 200 }} />
        </div>
      </div>
    </div>
  )
}
