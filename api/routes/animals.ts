import { Router, type Request, type Response } from 'express'
import { animals, updateAnimal } from '../data/store.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const { strain, status, roomId, cageId, group } = req.query
  let filtered = [...animals]
  if (strain) filtered = filtered.filter(a => a.strain === strain)
  if (status) filtered = filtered.filter(a => a.status === status)
  if (roomId) filtered = filtered.filter(a => a.roomId === roomId)
  if (cageId) filtered = filtered.filter(a => a.cageId === cageId)
  if (group) filtered = filtered.filter(a => a.group === group)
  res.json({ success: true, data: filtered, total: filtered.length })
})

router.put('/:id/status', (req: Request, res: Response) => {
  const { id } = req.params
  const { status, experimentCount, consecutiveOps, lastOperationDate, overdueExperiment } = req.body
  if (!status) {
    res.status(400).json({ success: false, error: '缺少状态信息' })
    return
  }

  const updates: Record<string, unknown> = { status }
  if (experimentCount !== undefined) updates.experimentCount = experimentCount
  if (consecutiveOps !== undefined) updates.consecutiveOps = consecutiveOps
  if (lastOperationDate !== undefined) updates.lastOperationDate = lastOperationDate
  if (overdueExperiment !== undefined) updates.overdueExperiment = overdueExperiment

  const result = updateAnimal(id, updates)
  if (!result) {
    res.status(404).json({ success: false, error: '未找到该动物' })
    return
  }
  res.json({ success: true, data: result })
})

router.get('/overdue', (_req: Request, res: Response) => {
  const overdue = animals.filter(a => a.overdueExperiment)
  res.json({ success: true, data: overdue, total: overdue.length })
})

export default router
