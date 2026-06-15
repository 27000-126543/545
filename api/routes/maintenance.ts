import { Router, type Request, type Response } from 'express'
import { equipment, maintenanceOrders, users, addMaintenanceOrder, updateMaintenanceOrder } from '../data/store.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const { status, type, equipmentId } = req.query
  let filtered = [...maintenanceOrders]
  if (status) filtered = filtered.filter(m => m.status === status)
  if (type) filtered = filtered.filter(m => m.type === type)
  if (equipmentId) filtered = filtered.filter(m => m.equipmentId === equipmentId)
  res.json({ success: true, data: filtered, total: filtered.length })
})

router.post('/auto-generate', (_req: Request, res: Response) => {
  const overdue = equipment.filter(e => {
    const next = new Date(e.nextMaintenanceDate)
    return next <= new Date() && e.status !== 'maintenance'
  })

  const upcoming = equipment.filter(e => {
    const next = new Date(e.nextMaintenanceDate)
    const weekLater = new Date()
    weekLater.setDate(weekLater.getDate() + 7)
    return next > new Date() && next <= weekLater && e.status !== 'maintenance'
  })

  const newOrders = []
  const allToCreate = [...overdue, ...upcoming]

  for (const eq of allToCreate) {
    const existing = maintenanceOrders.find(
      m => m.equipmentId === eq.id && (m.status === 'pending' || m.status === 'assigned' || m.status === 'in_progress')
    )
    if (existing) continue

    const order = addMaintenanceOrder({
      equipmentId: eq.id,
      type: 'preventive',
      status: 'pending',
      description: `${eq.name}定期维护保养`,
      assignee: '',
      scheduledDate: eq.nextMaintenanceDate,
      completedDate: '',
      priority: overdue.includes(eq) ? 'high' : 'medium',
    })
    newOrders.push(order)
  }

  res.json({
    success: true,
    data: newOrders,
    message: `已自动生成${newOrders.length}条维护工单`,
  })
})

router.put('/:id/assign', (req: Request, res: Response) => {
  const { id } = req.params
  const { assignee } = req.body
  if (!assignee) {
    res.status(400).json({ success: false, error: '缺少指派人' })
    return
  }

  const order = maintenanceOrders.find(m => m.id === id)
  if (!order) {
    res.status(404).json({ success: false, error: '未找到该工单' })
    return
  }
  if (order.status !== 'pending') {
    res.status(400).json({ success: false, error: '只能指派待处理工单' })
    return
  }

  const result = updateMaintenanceOrder(id, { assignee, status: 'assigned' })
  res.json({ success: true, data: result })
})

router.put('/:id/complete', (req: Request, res: Response) => {
  const { id } = req.params
  const order = maintenanceOrders.find(m => m.id === id)
  if (!order) {
    res.status(404).json({ success: false, error: '未找到该工单' })
    return
  }
  if (order.status !== 'assigned' && order.status !== 'in_progress') {
    res.status(400).json({ success: false, error: '只能完成已指派或进行中的工单' })
    return
  }

  const result = updateMaintenanceOrder(id, {
    status: 'completed',
    completedDate: new Date().toISOString(),
  })

  const eq = equipment.find(e => e.id === order.equipmentId)
  if (eq) {
    const nextDate = new Date()
    nextDate.setHours(nextDate.getHours() + eq.maintenanceCycle)
    eq.lastMaintenanceDate = new Date().toISOString()
    eq.nextMaintenanceDate = nextDate.toISOString()
    eq.runningHours = 0
    eq.status = 'running'
  }

  res.json({ success: true, data: result })
})

export default router
