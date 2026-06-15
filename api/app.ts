import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import envRoutes from './routes/env.js'
import cageRoutes from './routes/cages.js'
import scheduleRoutes from './routes/schedules.js'
import approvalRoutes from './routes/approvals.js'
import animalRoutes from './routes/animals.js'
import maintenanceRoutes from './routes/maintenance.js'
import inventoryRoutes from './routes/inventory.js'
import statisticsRoutes from './routes/statistics.js'
import userRoutes from './routes/users.js'
import equipmentRoutes from './routes/equipment.js'
import { startMockGenerator } from './data/mockGenerator.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.use('/api/auth', authRoutes)
app.use('/api/env', envRoutes)
app.use('/api/cages', cageRoutes)
app.use('/api/schedules', scheduleRoutes)
app.use('/api/approvals', approvalRoutes)
app.use('/api/animals', animalRoutes)
app.use('/api/maintenance', maintenanceRoutes)
app.use('/api/inventory', inventoryRoutes)
app.use('/api/statistics', statisticsRoutes)
app.use('/api/users', userRoutes)
app.use('/api/equipment', equipmentRoutes)

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

startMockGenerator()

export default app
