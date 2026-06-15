import { Router, type Request, type Response } from 'express'
import { inventoryItems, updateInventoryItem } from '../data/store.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  const { category } = req.query
  let filtered = [...inventoryItems]
  if (category) filtered = filtered.filter(i => i.category === category)
  res.json({ success: true, data: filtered, total: filtered.length })
})

router.post('/stock-in', (req: Request, res: Response) => {
  const { itemId, quantity, date } = req.body
  if (!itemId || !quantity || quantity <= 0) {
    res.status(400).json({ success: false, error: '缺少必要参数或数量无效' })
    return
  }

  const item = inventoryItems.find(i => i.id === itemId)
  if (!item) {
    res.status(404).json({ success: false, error: '未找到该库存项' })
    return
  }

  const result = updateInventoryItem(itemId, {
    currentStock: item.currentStock + quantity,
    lastRestockDate: date || new Date().toISOString(),
  })

  res.json({ success: true, data: result })
})

router.post('/stock-out', (req: Request, res: Response) => {
  const { itemId, quantity, date } = req.body
  if (!itemId || !quantity || quantity <= 0) {
    res.status(400).json({ success: false, error: '缺少必要参数或数量无效' })
    return
  }

  const item = inventoryItems.find(i => i.id === itemId)
  if (!item) {
    res.status(404).json({ success: false, error: '未找到该库存项' })
    return
  }

  if (item.currentStock < quantity) {
    res.status(400).json({ success: false, error: '库存不足', currentStock: item.currentStock })
    return
  }

  const result = updateInventoryItem(itemId, {
    currentStock: item.currentStock - quantity,
  })

  res.json({ success: true, data: result })
})

router.get('/low-stock', (_req: Request, res: Response) => {
  const lowStock = inventoryItems.filter(i => i.currentStock <= i.safetyStock)
  res.json({ success: true, data: lowStock, total: lowStock.length })
})

export default router
