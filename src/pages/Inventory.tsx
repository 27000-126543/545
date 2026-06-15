import { useState, useMemo } from 'react'
import { Package, AlertTriangle, DollarSign, ArrowDownCircle, ArrowUpCircle, X, ChevronDown } from 'lucide-react'
import { useAppStore } from '@/store'
import StatusBadge from '@/components/StatusBadge'
import { CATEGORY_LABELS } from '@/types'
import { cn } from '@/lib/utils'
import type { InventoryItem } from '@/types'

const CATEGORY_OPTIONS: Array<'' | InventoryItem['category']> = ['', 'filter', 'bedding', 'feed', 'water', 'other']

type StockOp = 'in' | 'out' | null

export default function Inventory() {
  const { inventoryItems, loading, stockIn, stockOut } = useAppStore()
  const [categoryFilter, setCategoryFilter] = useState<'' | InventoryItem['category']>('')
  const [stockOp, setStockOp] = useState<StockOp>(null)
  const [opItemId, setOpItemId] = useState('')
  const [opQty, setOpQty] = useState<number>(1)

  const lowStockItems = useMemo(() => inventoryItems.filter(i => i.currentStock <= i.safetyStock), [inventoryItems])

  const stats = useMemo(() => ({
    total: inventoryItems.length,
    lowStock: lowStockItems.length,
    totalValue: inventoryItems.reduce((sum, i) => sum + i.currentStock * 10, 0),
  }), [inventoryItems, lowStockItems])

  const filtered = useMemo(() => {
    if (!categoryFilter) return inventoryItems
    return inventoryItems.filter(i => i.category === categoryFilter)
  }, [inventoryItems, categoryFilter])

  const stockBarColor = (item: InventoryItem) => {
    const ratio = item.safetyStock > 0 ? item.currentStock / item.safetyStock : 1
    if (ratio < 0.5) return { bar: 'bg-red-500', track: 'bg-red-500/20' }
    if (ratio < 1) return { bar: 'bg-amber-500', track: 'bg-amber-500/20' }
    return { bar: 'bg-emerald-500', track: 'bg-emerald-500/20' }
  }

  const handleSubmitOp = async () => {
    if (!stockOp || !opItemId || opQty <= 0) return
    if (stockOp === 'in') await stockIn(opItemId, opQty)
    else await stockOut(opItemId, opQty)
    setStockOp(null)
    setOpItemId('')
    setOpQty(1)
  }

  if (loading) {
    return <div className="flex h-96 items-center justify-center text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <h1 className="font-heading text-xl font-semibold text-white">库存管理</h1>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: '物资总数', value: stats.total, icon: Package, color: 'text-blue-400' },
          { label: '低库存预警', value: stats.lowStock, icon: AlertTriangle, color: stats.lowStock > 0 ? 'text-red-400' : 'text-slate-500' },
          { label: '估值 (¥)', value: stats.totalValue.toLocaleString(), icon: DollarSign, color: 'text-emerald-400' },
        ].map(s => (
          <div key={s.label} className="rounded-lg border border-[#1e3050] bg-[#0f1b2d] p-3 text-center">
            <s.icon className={cn('h-4 w-4 mx-auto mb-1', s.color)} />
            <div className={cn('font-mono-data text-lg font-bold', s.color)}>{s.value}</div>
            <div className="text-[10px] text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {lowStockItems.length > 0 && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/5 p-4 space-y-3">
          <div className="flex items-center gap-2 text-red-400 font-heading font-medium">
            <AlertTriangle className="h-4 w-4" />
            <span>低库存预警 ({lowStockItems.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStockItems.map(item => (
              <div key={item.id} className="flex items-center gap-2 rounded bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-xs">
                <span className="text-slate-200">{item.name}</span>
                <span className="font-mono-data text-red-300">{item.currentStock}/{item.safetyStock}</span>
                <span className="text-slate-500">{item.unit}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {CATEGORY_OPTIONS.map(c => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={cn(
                'px-3 py-1 rounded-lg text-xs font-medium transition-all border',
                categoryFilter === c
                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
                  : 'bg-[#0f1b2d] text-slate-400 border-[#1e3050] hover:border-[#2a4060]'
              )}
            >
              {c === '' ? '全部' : CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setStockOp('in'); setOpItemId(''); setOpQty(1) }}
            className="flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/25 transition-colors"
          >
            <ArrowDownCircle className="h-3.5 w-3.5" /> 入库
          </button>
          <button
            onClick={() => { setStockOp('out'); setOpItemId(''); setOpQty(1) }}
            className="flex items-center gap-1 rounded-lg bg-orange-500/15 border border-orange-500/30 px-3 py-1.5 text-xs font-medium text-orange-400 hover:bg-orange-500/25 transition-colors"
          >
            <ArrowUpCircle className="h-3.5 w-3.5" /> 出库
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#1e3050] bg-[#0f1b2d] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1e3050]">
                <th className="text-left py-2.5 px-4 text-slate-500 font-medium">名称</th>
                <th className="text-left py-2.5 px-3 text-slate-500 font-medium">分类</th>
                <th className="text-left py-2.5 px-3 text-slate-500 font-medium">当前库存</th>
                <th className="text-left py-2.5 px-3 text-slate-500 font-medium">安全库存</th>
                <th className="text-left py-2.5 px-3 text-slate-500 font-medium">库存水平</th>
                <th className="text-left py-2.5 px-3 text-slate-500 font-medium">单位</th>
                <th className="text-left py-2.5 px-3 text-slate-500 font-medium">状态</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="py-6 text-center text-slate-600">暂无库存数据</td></tr>
              )}
              {filtered.map(item => {
                const colors = stockBarColor(item)
                const ratio = item.safetyStock > 0 ? Math.min(item.currentStock / item.safetyStock, 2) : 1
                return (
                  <tr
                    key={item.id}
                    className={cn(
                      'border-b border-[#1e3050]/50 hover:bg-[#0a1628]/50 transition-colors',
                      item.currentStock <= item.safetyStock && 'border-l-2 border-l-red-500'
                    )}
                  >
                    <td className="py-2.5 px-4 text-slate-200 font-medium">{item.name}</td>
                    <td className="py-2.5 px-3">
                      <span className="rounded bg-slate-700/50 px-2 py-0.5 text-slate-300">{CATEGORY_LABELS[item.category]}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono-data text-slate-200">{item.currentStock}</td>
                    <td className="py-2.5 px-3 font-mono-data text-slate-400">{item.safetyStock}</td>
                    <td className="py-2.5 px-3">
                      <div className={cn('h-1.5 w-20 rounded-full', colors.track)}>
                        <div className={cn('h-full rounded-full transition-all', colors.bar)} style={{ width: `${Math.min(ratio * 50, 100)}%` }} />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-400">{item.unit}</td>
                    <td className="py-2.5 px-3">
                      {item.currentStock <= item.safetyStock ? (
                        <StatusBadge status="pending" labels={{ pending: '低库存' }} colorMap={{ pending: 'bg-red-500/15 text-red-400 border-red-500/30' }} />
                      ) : (
                        <StatusBadge status="available" labels={{ available: '正常' }} colorMap={{ available: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' }} />
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {stockOp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setStockOp(null)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="relative w-[380px] rounded-xl border border-[#1e3050] bg-[#0f1b2d] p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-semibold text-white">
                {stockOp === 'in' ? '入库操作' : '出库操作'}
              </h3>
              <button onClick={() => setStockOp(null)} className="text-slate-500 hover:text-slate-300">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">物资</label>
                <div className="relative">
                  <select
                    value={opItemId}
                    onChange={e => setOpItemId(e.target.value)}
                    className="w-full appearance-none rounded-lg border border-[#1e3050] bg-[#0a1628] px-3 py-2 text-sm text-slate-200 focus:border-blue-500/50 focus:outline-none"
                  >
                    <option value="">选择物资</option>
                    {inventoryItems.map(i => <option key={i.id} value={i.id}>{i.name} ({i.currentStock}{i.unit})</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">数量</label>
                <input
                  type="number"
                  min={1}
                  value={opQty}
                  onChange={e => setOpQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full rounded-lg border border-[#1e3050] bg-[#0a1628] px-3 py-2 text-sm font-mono-data text-slate-200 focus:border-blue-500/50 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setStockOp(null)}
                className="px-4 py-2 rounded-lg text-xs text-slate-400 border border-[#1e3050] hover:border-[#2a4060] transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleSubmitOp}
                disabled={!opItemId || opQty <= 0}
                className={cn(
                  'px-4 py-2 rounded-lg text-xs font-medium text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed',
                  stockOp === 'in' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-orange-600 hover:bg-orange-500'
                )}
              >
                确认{stockOp === 'in' ? '入库' : '出库'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
