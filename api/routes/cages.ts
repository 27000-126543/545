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

  const available = cages.filter(c => c.status === 'available')

  if (available.length === 0) {
    res.status(404).json({ success: false, error: '没有可用笼位' })
    return
  }

  const sameStrainCages = available.filter(c => {
    const roomAnimals = animals.filter(a => a.roomId === c.roomId && a.strain === strain)
    return roomAnimals.length > 0
  })

  let bestCage = sameStrainCages[0]

  if (!bestCage) {
    const roomAnimalCounts: Record<string, number> = {}
    for (const c of available) {
      roomAnimalCounts[c.roomId] = roomAnimalCounts[c.roomId] || 0
      roomAnimalCounts[c.roomId]++
    }
    const sorted = [...available].sort((a, b) => {
      const countA = animals.filter(an => an.roomId === a.roomId).length
      const countB = animals.filter(an => an.roomId === b.roomId).length
      return countA - countB
    })
    bestCage = sorted[0]
  }

  if (isolationLevel === 'high') {
    const isolated = available.filter(c => {
      const cageAnimals = animals.filter(a => a.cageId === c.id)
      return cageAnimals.length === 0
    })
    if (isolated.length > 0) bestCage = isolated[0]
  }

  if (!bestCage) {
    res.status(404).json({ success: false, error: '没有合适的笼位' })
    return
  }

  const updated = updateCage(bestCage.id, {
    status: 'occupied',
    animalStrain: strain,
  })

  res.json({ success: true, data: updated })
})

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
  const disinfecting = cages.filter(c => c.status === 'disinfecting')
  const upcoming = cages.filter(c => {
    const nextDate = new Date(c.nextAvailableDate)
    const weekLater = new Date()
    weekLater.setDate(weekLater.getDate() + 7)
    return c.status === 'occupied' && nextDate <= weekLater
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
