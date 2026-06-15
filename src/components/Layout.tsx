import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import AlertPanel from './AlertPanel'
import { useAppStore } from '@/store'

export default function Layout() {
  const alertPanelOpen = useAppStore(s => s.alertPanelOpen)
  const setAlertPanelOpen = useAppStore(s => s.setAlertPanelOpen)
  const fetchAll = useAppStore(s => s.fetchAll)
  const fetchEnvCurrent = useAppStore(s => s.fetchEnvCurrent)
  const fetchAlerts = useAppStore(s => s.fetchAlerts)

  useEffect(() => {
    fetchAll()
    const id = setInterval(() => { fetchEnvCurrent(); fetchAlerts() }, 5000)
    return () => clearInterval(id)
  }, [fetchAll, fetchEnvCurrent, fetchAlerts])

  return (
    <div className="min-h-screen bg-[#0a1628] text-slate-200">
      <Sidebar />
      <main className="ml-[220px] min-h-screen transition-all duration-300">
        <div className="h-14 border-b border-[#1e3050] bg-[#0f1b2d]/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs text-slate-400">系统运行中</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-500">
              {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
            </span>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-white text-xs font-bold">
              管
            </div>
          </div>
        </div>
        <div className="p-6">
          <Outlet />
        </div>
      </main>
      {alertPanelOpen && (
        <AlertPanel onClose={() => setAlertPanelOpen(false)} />
      )}
    </div>
  )
}
