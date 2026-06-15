import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Monitor, Box, CalendarClock,
  CheckSquare, PawPrint, Wrench, Package, BarChart3,
  ChevronLeft, ChevronRight, AlertTriangle, Activity,
} from 'lucide-react'
import { useState } from 'react'
import { useAppStore } from '@/store'

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: '实时仪表盘' },
  { to: '/monitor', icon: Monitor, label: '环境监控' },
  { to: '/cages', icon: Box, label: '笼位管理' },
  { to: '/schedule', icon: CalendarClock, label: '实验排程' },
  { to: '/approval', icon: CheckSquare, label: '审批中心' },
  { to: '/animals', icon: PawPrint, label: '动物状态' },
  { to: '/maintenance', icon: Wrench, label: '设备维保' },
  { to: '/inventory', icon: Package, label: '库存管理' },
  { to: '/statistics', icon: BarChart3, label: '统计分析' },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const alerts = useAppStore(s => s.alerts)
  const unackAlerts = alerts.filter(a => !a.acknowledged).length
  const setAlertPanelOpen = useAppStore(s => s.setAlertPanelOpen)

  return (
    <aside
      className={`fixed left-0 top-0 h-screen z-40 flex flex-col transition-all duration-300 ease-in-out
        ${collapsed ? 'w-[68px]' : 'w-[220px]'}
        bg-[#0f1b2d] border-r border-[#1e3050]`}
    >
      <div className={`flex items-center h-16 px-4 border-b border-[#1e3050]
        ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0">
          <Activity className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-white truncate leading-tight">SPF动物中心</h1>
            <p className="text-[10px] text-slate-400 truncate">环境监控与排程调度</p>
          </div>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          const isActive = location.pathname === item.to
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 transition-all duration-200 group
                ${isActive
                  ? 'bg-blue-500/20 text-blue-400'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
              {!collapsed && (
                <span className="text-sm truncate">{item.label}</span>
              )}
              {!collapsed && item.to === '/' && unackAlerts > 0 && (
                <span className="ml-auto bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full leading-none">
                  {unackAlerts}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="px-2 pb-3">
        <button
          onClick={() => unackAlerts > 0 ? setAlertPanelOpen(true) : undefined}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg transition-all
            ${unackAlerts > 0
              ? 'bg-red-500/15 text-red-400 animate-pulse'
              : 'bg-emerald-500/10 text-emerald-400'
            }`}
        >
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          {!collapsed && (
            <span className="text-sm">
              {unackAlerts > 0 ? `${unackAlerts} 条告警` : '系统正常'}
            </span>
          )}
        </button>
      </div>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center h-10 border-t border-[#1e3050] text-slate-500 hover:text-slate-300 transition-colors"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  )
}
