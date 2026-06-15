import { Router, type Request, type Response } from 'express'
import { rooms, envRecords, alerts, thresholds, acknowledgeAlert, updateThreshold, getLatestEnvRecord } from '../data/store.js'

const router = Router()

router.get('/current', (_req: Request, res: Response) => {
  const data = rooms.map(room => {
    const latest = getLatestEnvRecord(room.id)
    return {
      room: room,
      ...latest,
    }
  })
  res.json({ success: true, data })
})

router.get('/history', (req: Request, res: Response) => {
  const { roomId, from, to } = req.query
  let records = envRecords
  if (roomId) {
    records = records.filter(r => r.roomId === roomId)
  }
  if (from) {
    records = records.filter(r => new Date(r.timestamp) >= new Date(from as string))
  }
  if (to) {
    records = records.filter(r => new Date(r.timestamp) <= new Date(to as string))
  }
  const sorted = [...records].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
  res.json({ success: true, data: sorted, total: sorted.length })
})

router.get('/ivc', (_req: Request, res: Response) => {
  const ivcData: Array<{
    rackId: string
    roomId: string
    rackIndex: number
    fanSpeed: number
    supplyTemp: number
    returnTemp: number
    filterPressure: number
    status: 'normal' | 'warning' | 'replace'
  }> = []

  for (const room of rooms) {
    const latest = getLatestEnvRecord(room.id)
    for (let i = 1; i <= 8; i++) {
      const baseFan = 1200 + Math.floor(Math.random() * 200)
      const baseSupply = latest ? latest.temperature + randSmall() : 22
      const baseReturn = baseSupply + 0.5 + randSmall()
      const basePressure = 80 + Math.floor(Math.random() * 40)

      let status: 'normal' | 'warning' | 'replace' = 'normal'
      if (basePressure > 110) {
        status = 'replace'
      } else if (basePressure > 100 || baseFan < 1250) {
        status = 'warning'
      }

      ivcData.push({
        rackId: `rack-${room.id}-${i}`,
        roomId: room.id,
        rackIndex: i,
        fanSpeed: baseFan,
        supplyTemp: Math.round(baseSupply * 10) / 10,
        returnTemp: Math.round(baseReturn * 10) / 10,
        filterPressure: basePressure,
        status,
      })
    }
  }

  res.json({ success: true, data: ivcData })
})

router.get('/alerts', (req: Request, res: Response) => {
  const { roomId, level, acknowledged } = req.query
  let filtered = [...alerts]
  if (roomId) filtered = filtered.filter(a => a.roomId === roomId)
  if (level) filtered = filtered.filter(a => a.level === level)
  if (acknowledged !== undefined) filtered = filtered.filter(a => a.acknowledged === (acknowledged === 'true'))
  const sorted = filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  res.json({ success: true, data: sorted, total: sorted.length })
})

router.get('/thresholds', (_req: Request, res: Response) => {
  res.json({ success: true, data: thresholds })
})

router.get('/thresholds/:roomId', (req: Request, res: Response) => {
  const { roomId } = req.params
  const t = thresholds.find(t => t.roomId === roomId)
  if (!t) {
    res.status(404).json({ success: false, error: '未找到对应的阈值配置' })
    return
  }
  res.json({ success: true, data: t })
})

router.put('/thresholds', (req: Request, res: Response) => {
  const { roomId, metric, level, value } = req.body
  if (!roomId || !metric || !level || value === undefined) {
    res.status(400).json({ success: false, error: '缺少必要参数' })
    return
  }
  const result = updateThreshold(roomId, metric, level, value)
  if (!result) {
    res.status(404).json({ success: false, error: '未找到对应的阈值配置' })
    return
  }
  res.json({ success: true, data: result })
})

router.post('/alerts/:id/acknowledge', (req: Request, res: Response) => {
  const { id } = req.params
  const { acknowledgedBy } = req.body
  if (!acknowledgedBy) {
    res.status(400).json({ success: false, error: '缺少确认人' })
    return
  }
  const result = acknowledgeAlert(id, acknowledgedBy)
  if (!result) {
    res.status(404).json({ success: false, error: '未找到该告警' })
    return
  }
  res.json({ success: true, data: result })
})

function randSmall(): number {
  return Math.round((Math.random() - 0.5) * 2 * 10) / 10
}

export default router
