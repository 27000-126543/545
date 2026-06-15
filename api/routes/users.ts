import { Router, type Request, type Response } from 'express'
import { users } from '../data/store.js'

const router = Router()

router.get('/', (_req: Request, res: Response) => {
  res.json({ success: true, data: users })
})

export default router
