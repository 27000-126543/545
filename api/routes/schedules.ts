import { Router, type Request, type Response } from 'express'
import { schedules, animals, cages, addSchedule, updateSchedule, addApproval } from '../data/store.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const { roomId, type, status, group, date } = req.query
  let filtered = [...schedules]
  if (roomId) filtered = filtered.filter(s => s.roomId === roomId)
  if (type) filtered = filtered.filter(s => s.type === type)
  if (status) filtered = filtered.filter(s => s.status === status)
  if (group) filtered = filtered.filter(s => s.group === group)
  if (date) filtered = filtered.filter(s => s.date === date)
  const sorted = filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  res.json({ success: true, data: sorted, total: sorted.length })
})

router.post('/', (req: Request, res: Response) => {
  const { type, animalId, cageId, roomId, date, time, operator, group, description } = req.body
  if (!type || !animalId || !date || !operator) {
    res.status(400).json({ success: false, error: '缺少必要参数' })
    return
  }

  const animal = animals.find(a => a.id === animalId)
  if (!animal) {
    res.status(404).json({ success: false, error: '未找到该动物' })
    return
  }

  const constraints = checkConstraintsInternal(animalId, date, cageId)
  if (!constraints.ok) {
    res.status(409).json({ success: false, error: '约束检查未通过', details: constraints.violations })
    return
  }

  const newSchedule = addSchedule({
    type,
    animalId,
    cageId: cageId || animal.cageId,
    roomId: roomId || animal.roomId,
    date,
    time: time || '09:00',
    status: 'pending',
    operator,
    group: group || animal.group,
    description: description || '',
    requiresApproval: true,
  })

  addApproval({
    scheduleId: newSchedule.id,
    type,
    requester: operator,
    approver: '',
    status: 'pending',
    reason: '',
    processedAt: '',
  })

  res.json({ success: true, data: newSchedule })
})

router.put('/:id', (req: Request, res: Response) => {
  const { id } = req.params
  const { date, time, status, description } = req.body

  const existing = schedules.find(s => s.id === id)
  if (!existing) {
    res.status(404).json({ success: false, error: '未找到该排程' })
    return
  }

  if (date && date !== existing.date) {
    const constraints = checkConstraintsInternal(existing.animalId, date, existing.cageId)
    if (!constraints.ok) {
      res.status(409).json({ success: false, error: '约束检查未通过', details: constraints.violations })
      return
    }
  }

  const result = updateSchedule(id, {
    ...(date && { date }),
    ...(time && { time }),
    ...(status && { status }),
    ...(description && { description }),
  })
  res.json({ success: true, data: result })
})

router.post('/:id/request-adjustment', (req: Request, res: Response) => {
  const { id } = req.params
  const { newDate, newTime, reason } = req.body
  if (!reason) {
    res.status(400).json({ success: false, error: '缺少调整原因' })
    return
  }

  const existing = schedules.find(s => s.id === id)
  if (!existing) {
    res.status(404).json({ success: false, error: '未找到该排程' })
    return
  }

  addApproval({
    scheduleId: id,
    type: 'adjustment',
    requester: existing.operator,
    approver: '',
    status: 'pending',
    reason,
    processedAt: '',
  })

  if (newDate || newTime) {
    updateSchedule(id, {
      ...(newDate && { date: newDate }),
      ...(newTime && { time: newTime }),
    })
  }

  res.json({ success: true, message: '调整申请已提交' })
})

router.get('/constraints-check', (req: Request, res: Response) => {
  const { animalId, date, cageId } = req.query
  if (!animalId || !date) {
    res.status(400).json({ success: false, error: '缺少animalId或date参数' })
    return
  }
  const result = checkConstraintsInternal(animalId as string, date as string, cageId as string)
  res.json({ success: true, data: result })
})

function checkConstraintsInternal(
  animalId: string,
  date: string,
  cageId?: string
): {
  ok: boolean
  constraints: {
    disinfectionOk: boolean
    restTimeOk: boolean
    cageOk: boolean
    consecutiveOpsOk: boolean
  }
  violations: string[]
} {
  const violations: string[] = []
  let disinfectionOk = true
  let restTimeOk = true
  let cageOk = true
  let consecutiveOpsOk = true

  const animal = animals.find(a => a.id === animalId)
  if (!animal) {
    violations.push('动物不存在')
    return {
      ok: false,
      constraints: { disinfectionOk: false, restTimeOk: false, cageOk: false, consecutiveOpsOk: false },
      violations,
    }
  }

  if (animal.consecutiveOps >= 3) {
    consecutiveOpsOk = false
    violations.push(`该动物已连续操作${animal.consecutiveOps}次，超过上限3次`)
  }

  if (animal.overdueExperiment) {
    restTimeOk = false
    violations.push('该动物有待处理的逾期实验')
  }

  const daySchedules = schedules.filter(s => s.date === date && s.animalId === animalId && s.status !== 'cancelled')
  if (daySchedules.length >= 2) {
    restTimeOk = false
    violations.push('同一天同一动物已有2次以上实验安排')
  }

  const effectiveCageId = cageId || animal.cageId
  const cage = cages.find(c => c.id === effectiveCageId)
  if (cage && cage.status !== 'occupied' && cage.status !== 'available') {
    cageOk = false
    violations.push(`笼位${effectiveCageId}当前状态为${cage.status}，不可用`)
  }

  const cageSchedules = schedules.filter(s => s.cageId === effectiveCageId && s.date === date && s.status !== 'cancelled')
  if (cageSchedules.length >= 3) {
    cageOk = false
    violations.push('该笼位当日实验排期已满')
  }

  if (cage) {
    const disinfectionDate = new Date(cage.disinfectionDate)
    const scheduleDate = new Date(date)
    const diffDays = (scheduleDate.getTime() - disinfectionDate.getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays < 7) {
      disinfectionOk = false
      violations.push(`笼位消毒周期不足7天（当前${Math.floor(diffDays)}天）`)
    }
  }

  const ok = disinfectionOk && restTimeOk && cageOk && consecutiveOpsOk
  return {
    ok,
    constraints: { disinfectionOk, restTimeOk, cageOk, consecutiveOpsOk },
    violations,
  }
}

export default router
