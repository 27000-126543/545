import { Router, type Request, type Response } from 'express'
import { animals, schedules, cages, rooms } from '../data/store.js'

const router = Router()

router.get('/animal-usage', (req: Request, res: Response) => {
  const strainCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = {}
  const groupCounts: Record<string, number> = {}

  for (const a of animals) {
    strainCounts[a.strain] = (strainCounts[a.strain] || 0) + 1
    statusCounts[a.status] = (statusCounts[a.status] || 0) + 1
    groupCounts[a.group] = (groupCounts[a.group] || 0) + 1
  }

  const cageUsage = rooms.map(room => {
    const roomCages = cages.filter(c => c.roomId === room.id)
    const occupied = roomCages.filter(c => c.status === 'occupied').length
    const total = roomCages.length
    return {
      roomId: room.id,
      roomName: room.name,
      total,
      occupied,
      available: roomCages.filter(c => c.status === 'available').length,
      usageRate: Math.round((occupied / total) * 100),
    }
  })

  res.json({
    success: true,
    data: {
      totalAnimals: animals.length,
      byStrain: strainCounts,
      byStatus: statusCounts,
      byGroup: groupCounts,
      cageUsage,
    },
  })
})

router.get('/completion-rate', (req: Request, res: Response) => {
  const total = schedules.length
  const completed = schedules.filter(s => s.status === 'completed').length
  const cancelled = schedules.filter(s => s.status === 'cancelled').length
  const inProgress = schedules.filter(s => s.status === 'in_progress').length
  const pending = schedules.filter(s => s.status === 'pending').length
  const approved = schedules.filter(s => s.status === 'approved').length

  const byType: Record<string, { total: number; completed: number; rate: number }> = {}
  for (const s of schedules) {
    if (!byType[s.type]) byType[s.type] = { total: 0, completed: 0, rate: 0 }
    byType[s.type].total++
    if (s.status === 'completed') byType[s.type].completed++
  }
  for (const key of Object.keys(byType)) {
    byType[key].rate = byType[key].total > 0 ? Math.round((byType[key].completed / byType[key].total) * 100) : 0
  }

  res.json({
    success: true,
    data: {
      total,
      completed,
      cancelled,
      inProgress,
      pending,
      approved,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      byType,
    },
  })
})

router.get('/monthly-report', (req: Request, res: Response) => {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const monthSchedules = schedules.filter(s => {
    const d = new Date(s.date)
    return d >= monthStart && d <= now
  })

  const newAnimals = animals.filter(a => new Date(a.entryDate) >= monthStart).length

  const overdueAnimals = animals.filter(a => a.overdueExperiment).length

  const strainCounts: Record<string, number> = {}
  for (const a of animals) {
    strainCounts[a.strain] = (strainCounts[a.strain] || 0) + 1
  }

  const totalCages = cages.length
  const occupiedCages = cages.filter(c => c.status === 'occupied').length

  res.json({
    success: true,
    data: {
      month: monthKey,
      animals: {
        total: animals.length,
        newThisMonth: newAnimals,
        overdue: overdueAnimals,
        byStrain: strainCounts,
      },
      cages: {
        total: totalCages,
        occupied: occupiedCages,
        usageRate: Math.round((occupiedCages / totalCages) * 100),
      },
      experiments: {
        totalThisMonth: monthSchedules.length,
        completed: monthSchedules.filter(s => s.status === 'completed').length,
        byType: {
          drug_admin: monthSchedules.filter(s => s.type === 'drug_admin').length,
          blood_collection: monthSchedules.filter(s => s.type === 'blood_collection').length,
          behavioral_test: monthSchedules.filter(s => s.type === 'behavioral_test').length,
        },
      },
    },
  })
})

export default router
