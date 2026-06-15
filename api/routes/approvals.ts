import { Router, type Request, type Response } from 'express'
import { approvals, schedules, updateApproval, updateSchedule } from '../data/store.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const { status, type, scheduleId } = req.query
  let filtered = [...approvals]
  if (status) filtered = filtered.filter(a => a.status === status)
  if (type) filtered = filtered.filter(a => a.type === type)
  if (scheduleId) filtered = filtered.filter(a => a.scheduleId === scheduleId)
  const sorted = filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  res.json({ success: true, data: sorted, total: sorted.length })
})

router.post('/:id/approve', (req: Request, res: Response) => {
  const { id } = req.params
  const { approver } = req.body
  if (!approver) {
    res.status(400).json({ success: false, error: '缺少审批人' })
    return
  }

  const approval = approvals.find(a => a.id === id)
  if (!approval) {
    res.status(404).json({ success: false, error: '未找到该审批记录' })
    return
  }
  if (approval.status !== 'pending') {
    res.status(400).json({ success: false, error: '该审批已处理' })
    return
  }

  const updatedApproval = updateApproval(id, {
    status: 'approved',
    approver,
    processedAt: new Date().toISOString(),
  })

  if (approval.scheduleId) {
    const schedule = schedules.find(s => s.id === approval.scheduleId)
    if (schedule && schedule.status === 'pending') {
      updateSchedule(approval.scheduleId, { status: 'approved' })
    }
  }

  res.json({ success: true, data: updatedApproval })
})

router.post('/:id/reject', (req: Request, res: Response) => {
  const { id } = req.params
  const { approver, reason } = req.body
  if (!approver) {
    res.status(400).json({ success: false, error: '缺少审批人' })
    return
  }

  const approval = approvals.find(a => a.id === id)
  if (!approval) {
    res.status(404).json({ success: false, error: '未找到该审批记录' })
    return
  }
  if (approval.status !== 'pending') {
    res.status(400).json({ success: false, error: '该审批已处理' })
    return
  }

  const updatedApproval = updateApproval(id, {
    status: 'rejected',
    approver,
    reason: reason || '未提供原因',
    processedAt: new Date().toISOString(),
  })

  if (approval.scheduleId) {
    const schedule = schedules.find(s => s.id === approval.scheduleId)
    if (schedule && schedule.status === 'pending') {
      updateSchedule(approval.scheduleId, { status: 'cancelled' })
    }
  }

  res.json({ success: true, data: updatedApproval })
})

export default router
