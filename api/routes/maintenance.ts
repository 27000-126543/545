import { Router, type Request, type Response } from 'express'
import { equipment, maintenanceOrders, users, addMaintenanceOrder, updateMaintenanceOrder, type MaintenanceOrder } from '../data/store.js'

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
  const newOrders: MaintenanceOrder[] = []

  for (const eq of equipment) {
    if (eq.runningHours < eq.maintenanceCycle) continue
    if (eq.status === 'maintenance') continue

    const existing = maintenanceOrders.find(
      m => m.equipmentId === eq.id && (m.status === 'pending' || m.status === 'assigned' || m.status === 'in_progress')
    )
    if (existing) continue

    const ratio = eq.runningHours / eq.maintenanceCycle
    const order = addMaintenanceOrder({
      equipmentId: eq.id,
      type: ratio >= 1.5 ? 'emergency' : 'preventive',
      status: 'pending',
      description: `${eq.name}定期维护保养（运行${eq.runningHours}h/周期${eq.maintenanceCycle}h）`,
      assignee: '',
      scheduledDate: new Date().toISOString(),
      completedDate: '',
      priority: ratio >= 2 ? 'high' : ratio >= 1.5 ? 'medium' : 'low',
    })
    newOrders.push(order)
  }

  res.json({
    success: true,
    data: newOrders,
    message: newOrders.length > 0
      ? `已自动生成${newOrders.length}条维护工单`
      : '没有需要维保的设备（所有超标设备已有未完成工单或无超标设备）',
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

  const eq = equipment.find(e => e.id === order.equipmentId)
  if (eq) {
    eq.status = 'maintenance'
  }

  const result = updateMaintenanceOrder(id, { assignee, status: 'assigned' })
  res.json({ success: true, data: result })
})

router.put('/:id/start', (req: Request, res: Response) => {
  const { id } = req.params
  const order = maintenanceOrders.find(m => m.id === id)
  if (!order) {
    res.status(404).json({ success: false, error: '未找到该工单' })
    return
  }
  if (order.status !== 'assigned') {
    res.status(400).json({ success: false, error: '只能开始已分配的工单' })
    return
  }

  const result = updateMaintenanceOrder(id, { status: 'in_progress' })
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
