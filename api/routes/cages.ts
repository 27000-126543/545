import { Router, type Request, type Response } from 'express'
import { cages, animals, rooms, updateCage } from '../data/store.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const { roomId, status, rackId } = req.query
  let filtered = [...cages]
  if (roomId) filtered = filtered.filter(c => c.roomId === roomId)
  if (status) filtered = filtered.filter(c => c.status === status)
  if (rackId) filtered = filtered.filter(c => c.rackId === rackId)
  res.json({ success: true, data: filtered, total: filtered.length })
})

router.post('/allocate', (req: Request, res: Response) => {
  const { strain, experimentType, isolationLevel } = req.body
  if (!strain) {
    res.status(400).json({ success: false, error: '缺少品种信息' })
    return
  }

  const level = isolationLevel || 'standard'
  const available = cages.filter(c => c.status === 'available')

  if (available.length === 0) {
    res.status(404).json({ success: false, error: '没有可用笼位' })
    return
  }

  let bestCage: typeof cages[0] | undefined
  let matchReason = ''

  if (level === 'maximum') {
    const rackAnimalCounts: Record<string, string[]> = {}
    for (const a of animals) {
      if (!rackAnimalCounts[a.cageId]) rackAnimalCounts[a.cageId] = []
      rackAnimalCounts[a.cageId].push(a.strain)
    }

    const emptyRackCages = available.filter(c => {
      const sameRackCages = cages.filter(rc => rc.rackId === c.rackId)
      const hasOtherAnimals = sameRackCages.some(rc =>
        rc.status === 'occupied' && rackAnimalCounts[rc.id]?.length > 0
      )
      return !hasOtherAnimals
    })

    if (emptyRackCages.length > 0) {
      bestCage = emptyRackCages[0]
      matchReason = '最高隔离：分配至空笼架，确保无其他动物同架'
    } else {
      const sameStrainOnlyRoom = available.filter(c => {
        const roomAnimals = animals.filter(a => a.roomId === c.roomId)
        return roomAnimals.every(a => a.strain === strain)
      })
      if (sameStrainOnlyRoom.length > 0) {
        bestCage = sameStrainOnlyRoom[0]
        matchReason = '最高隔离（降级）：无空笼架，分配至同品系专用房间'
      }
    }
  } else if (level === 'enhanced') {
    const sameStrainRoom = available.filter(c => {
      const roomAnimals = animals.filter(a => a.roomId === c.roomId)
      const hasDifferentStrain = roomAnimals.some(a => a.strain !== strain)
      return !hasDifferentStrain || roomAnimals.length === 0
    })

    const sameStrainRack = sameStrainRoom.length > 0
      ? sameStrainRoom.filter(c => {
          const rackAnimals = animals.filter(a => {
            const cageInRack = cages.find(rc => rc.id === a.cageId)
            return cageInRack?.rackId === c.rackId
          })
          return rackAnimals.every(a => a.strain === strain)
        })
      : []

    if (sameStrainRack.length > 0) {
      bestCage = sameStrainRack[0]
      matchReason = '增强隔离：分配至同品系专用笼架'
    } else if (sameStrainRoom.length > 0) {
      bestCage = sameStrainRoom[0]
      matchReason = '增强隔离：分配至同品系房间（笼架有混合）'
    }
  }

  if (!bestCage) {
    const sameStrainCages = available.filter(c => {
      const roomAnimals = animals.filter(a => a.roomId === c.roomId && a.strain === strain)
      return roomAnimals.length > 0
    })

    if (sameStrainCages.length > 0) {
      bestCage = sameStrainCages[0]
      matchReason = '标准分配：同品系同房间优先'
    } else {
      const sorted = [...available].sort((a, b) => {
        const countA = animals.filter(an => an.roomId === a.roomId).length
        const countB = animals.filter(an => an.roomId === b.roomId).length
        return countA - countB
      })
      bestCage = sorted[0]
      matchReason = '标准分配：选择动物最少的房间'
    }
  }

  if (!bestCage) {
    res.status(404).json({ success: false, error: '没有合适的笼位' })
    return
  }

  const updated = updateCage(bestCage.id, {
    status: 'occupied',
    animalStrain: strain,
    disinfectionDate: new Date().toISOString(),
    nextAvailableDate: daysFromNow(14),
  })

  res.json({ success: true, data: updated, isolationLevel: level, matchReason })
})

function daysFromNow(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString()
}

router.put('/:id/status', (req: Request, res: Response) => {
  const { id } = req.params
  const { status, animalStrain, disinfectionDate, nextAvailableDate } = req.body
  if (!status) {
    res.status(400).json({ success: false, error: '缺少状态信息' })
    return
  }
  const updates: Record<string, unknown> = { status }
  if (animalStrain !== undefined) updates.animalStrain = animalStrain
  if (disinfectionDate !== undefined) updates.disinfectionDate = disinfectionDate
  if (nextAvailableDate !== undefined) updates.nextAvailableDate = nextAvailableDate

  const result = updateCage(id, updates)
  if (!result) {
    res.status(404).json({ success: false, error: '未找到该笼位' })
    return
  }
  res.json({ success: true, data: result })
})

router.get('/disinfection-schedule', (req: Request, res: Response) => {
  const DISINFECTION_CYCLE_DAYS = 7

  const disinfecting = cages.filter(c => c.status === 'disinfecting').map(c => {
    const startDate = new Date(c.disinfectionDate)
    const minEnd = new Date(startDate)
    minEnd.setDate(minEnd.getDate() + DISINFECTION_CYCLE_DAYS)
    const currentEnd = c.nextAvailableDate ? new Date(c.nextAvailableDate) : minEnd
    const effectiveEnd = currentEnd < minEnd ? minEnd : currentEnd
    return { ...c, nextAvailableDate: effectiveEnd.toISOString() }
  })

  const upcoming = cages.filter(c => {
    if (c.status !== 'occupied') return false
    const startDate = new Date(c.disinfectionDate)
    const nextDisinfectionStart = new Date(startDate)
    nextDisinfectionStart.setDate(nextDisinfectionStart.getDate() + DISINFECTION_CYCLE_DAYS)
    const weekLater = new Date()
    weekLater.setDate(weekLater.getDate() + 7)
    return nextDisinfectionStart <= weekLater
  })

  res.json({
    success: true,
    data: {
      inProgress: disinfecting,
      upcoming,
      totalDisinfecting: disinfecting.length,
      totalUpcoming: upcoming.length,
    },
  })
})

export default router
