export interface Room {
  id: string
  name: string
  floor: number
  capacity: number
}

export interface EnvRecord {
  id: string
  roomId: string
  timestamp: string
  temperature: number
  humidity: number
  pressureDiff: number
  ammonia: number
}

export interface Cage {
  id: string
  roomId: string
  rackId: string
  row: number
  col: number
  status: 'available' | 'occupied' | 'disinfecting' | 'maintenance'
  animalStrain: string
  disinfectionDate: string
  nextAvailableDate: string
}

export interface Animal {
  id: string
  strain: string
  status: 'quarantine' | 'feeding' | 'experiment' | 'pending_disposal'
  cageId: string
  roomId: string
  entryDate: string
  group: string
  experimentCount: number
  consecutiveOps: number
  lastOperationDate: string
  overdueExperiment: boolean
}

export interface Schedule {
  id: string
  type: 'drug_admin' | 'blood_collection' | 'behavioral_test'
  animalId: string
  cageId: string
  roomId: string
  date: string
  time: string
  status: 'pending' | 'approved' | 'in_progress' | 'completed' | 'cancelled'
  operator: string
  group: string
  description: string
  requiresApproval: boolean
  createdAt: string
}

export interface Approval {
  id: string
  scheduleId: string
  type: string
  requester: string
  approver: string
  status: 'pending' | 'approved' | 'rejected'
  reason: string
  createdAt: string
  processedAt: string
}

export interface User {
  id: string
  name: string
  role: 'director' | 'feeder' | 'experimenter' | 'admin' | 'maintenance'
  department: string
  phone: string
}

export interface Equipment {
  id: string
  name: string
  type: string
  roomId: string
  status: 'running' | 'stopped' | 'maintenance'
  runningHours: number
  maintenanceCycle: number
  lastMaintenanceDate: string
  nextMaintenanceDate: string
}

export interface MaintenanceOrder {
  id: string
  equipmentId: string
  type: 'preventive' | 'corrective' | 'emergency'
  status: 'pending' | 'assigned' | 'in_progress' | 'completed'
  description: string
  assignee: string
  createdAt: string
  scheduledDate: string
  completedDate: string
  priority: 'low' | 'medium' | 'high'
}

export interface InventoryItem {
  id: string
  name: string
  category: 'filter' | 'bedding' | 'feed' | 'water' | 'other'
  currentStock: number
  safetyStock: number
  unit: string
  unitPrice: number
  supplier: string
  lastRestockDate: string
}

export interface Alert {
  id: string
  roomId: string
  type: string
  level: 'warning' | 'danger' | 'critical'
  message: string
  value: number
  threshold: number
  acknowledged: boolean
  createdAt: string
  acknowledgedAt: string
  acknowledgedBy: string
  ventilationTriggered: boolean
  backupACTriggered: boolean
}

export interface ThresholdLevels {
  warning: number
  danger: number
  critical: number
}

export interface ThresholdConfig {
  roomId: string
  temperature: ThresholdLevels
  humidity: ThresholdLevels
  pressureDiff: ThresholdLevels
  ammonia: ThresholdLevels
}

const now = new Date()
const isoNow = now.toISOString()

function daysAgo(n: number): string {
  const d = new Date(now)
  d.setDate(d.getDate() - n)
  return d.toISOString()
}

function daysFromNow(n: number): string {
  const d = new Date(now)
  d.setDate(d.getDate() + n)
  return d.toISOString()
}

function rand(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 10) / 10
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export const rooms: Room[] = [
  { id: 'room-01', name: 'SPF-01', floor: 3, capacity: 48 },
  { id: 'room-02', name: 'SPF-02', floor: 3, capacity: 48 },
  { id: 'room-03', name: 'SPF-03', floor: 4, capacity: 48 },
]

export const thresholds: ThresholdConfig[] = [
  {
    roomId: 'room-01',
    temperature: { warning: 26, danger: 28, critical: 30 },
    humidity: { warning: 70, danger: 80, critical: 90 },
    pressureDiff: { warning: 10, danger: 5, critical: 0 },
    ammonia: { warning: 14, danger: 20, critical: 25 },
  },
  {
    roomId: 'room-02',
    temperature: { warning: 26, danger: 28, critical: 30 },
    humidity: { warning: 70, danger: 80, critical: 90 },
    pressureDiff: { warning: 10, danger: 5, critical: 0 },
    ammonia: { warning: 14, danger: 20, critical: 25 },
  },
  {
    roomId: 'room-03',
    temperature: { warning: 26, danger: 28, critical: 30 },
    humidity: { warning: 70, danger: 80, critical: 90 },
    pressureDiff: { warning: 10, danger: 5, critical: 0 },
    ammonia: { warning: 14, danger: 20, critical: 25 },
  },
]

export let envRecords: EnvRecord[] = []
for (const room of rooms) {
  for (let i = 48; i >= 0; i--) {
    envRecords.push({
      id: `env-${room.id}-${i}`,
      roomId: room.id,
      timestamp: daysAgo(i),
      temperature: rand(20, 26),
      humidity: rand(40, 70),
      pressureDiff: rand(10, 50),
      ammonia: rand(0, 25),
    })
  }
}

const strains = ['SD大鼠', 'C57BL/6小鼠', 'BALB/c小鼠', '比格犬', '新西兰兔', '裸鼠']
const cageStatuses: Cage['status'][] = ['available', 'occupied', 'occupied', 'occupied', 'disinfecting', 'maintenance']

export let cages: Cage[] = []
let cageIdx = 0
for (const room of rooms) {
  for (let rack = 1; rack <= 8; rack++) {
    for (let col = 1; col <= 6; col++) {
      cageIdx++
      const status = cageStatuses[randInt(0, cageStatuses.length - 1)]
      cages.push({
        id: `cage-${String(cageIdx).padStart(3, '0')}`,
        roomId: room.id,
        rackId: `rack-${room.id}-${rack}`,
        row: rack,
        col,
        status,
        animalStrain: status === 'occupied' ? strains[randInt(0, strains.length - 1)] : '',
        disinfectionDate: status === 'disinfecting' ? daysAgo(randInt(0, 2)) : daysAgo(randInt(7, 30)),
        nextAvailableDate: status === 'disinfecting' ? daysFromNow(randInt(5, 7)) : (status === 'available' ? isoNow : daysFromNow(randInt(10, 30))),
      })
    }
  }
}

const groups = ['课题组A', '课题组B', '课题组C']
const animalStatuses: Animal['status'][] = ['quarantine', 'feeding', 'feeding', 'feeding', 'experiment', 'pending_disposal']

export let animals: Animal[] = []
const occupiedCages = cages.filter(c => c.status === 'occupied')
for (let i = 1; i <= 50; i++) {
  const cage = occupiedCages[i % occupiedCages.length]
  const status = animalStatuses[randInt(0, animalStatuses.length - 1)]
  const expCount = randInt(0, 8)
  const consOps = randInt(0, 4)
  animals.push({
    id: `animal-${String(i).padStart(3, '0')}`,
    strain: strains[randInt(0, strains.length - 1)],
    status,
    cageId: cage.id,
    roomId: cage.roomId,
    entryDate: daysAgo(randInt(5, 90)),
    group: groups[randInt(0, 2)],
    experimentCount: expCount,
    consecutiveOps: consOps,
    lastOperationDate: daysAgo(randInt(0, 7)),
    overdueExperiment: consOps >= 3 || Math.random() > 0.85,
  })
}

const scheduleTypes: Schedule['type'][] = ['drug_admin', 'blood_collection', 'behavioral_test']
const scheduleStatuses: Schedule['status'][] = ['pending', 'approved', 'in_progress', 'completed', 'cancelled']
const operators = ['张研究员', '李研究员', '王研究员', '赵研究员']

export let schedules: Schedule[] = []
for (let i = 1; i <= 30; i++) {
  const animal = animals[randInt(0, animals.length - 1)]
  const type = scheduleTypes[randInt(0, 2)]
  const status = scheduleStatuses[randInt(0, scheduleStatuses.length - 1)]
  const dayOffset = randInt(-7, 7)
  const schedDate = dayOffset >= 0 ? daysFromNow(dayOffset) : daysAgo(-dayOffset)
  schedules.push({
    id: `schedule-${String(i).padStart(3, '0')}`,
    type,
    animalId: animal.id,
    cageId: animal.cageId,
    roomId: animal.roomId,
    date: schedDate.split('T')[0],
    time: `${String(randInt(8, 17)).padStart(2, '0')}:${String(randInt(0, 59)).padStart(2, '0')}`,
    status,
    operator: operators[randInt(0, 3)],
    group: animal.group,
    description: getScheduleDesc(type),
    requiresApproval: status === 'pending',
    createdAt: daysAgo(randInt(1, 5)),
  })
}

function getScheduleDesc(type: Schedule['type']): string {
  switch (type) {
    case 'drug_admin': return '药物给药实验'
    case 'blood_collection': return '血液采集'
    case 'behavioral_test': return '行为学测试'
  }
}

export let approvals: Approval[] = []
const pendingSchedules = schedules.filter(s => s.status === 'pending' || s.requiresApproval)
for (let i = 0; i < pendingSchedules.length; i++) {
  const s = pendingSchedules[i]
  const appStatus: Approval['status'] = s.status === 'pending' ? 'pending' : (Math.random() > 0.3 ? 'approved' : 'rejected')
  approvals.push({
    id: `approval-${String(i + 1).padStart(3, '0')}`,
    scheduleId: s.id,
    type: s.type,
    requester: s.operator,
    approver: appStatus !== 'pending' ? '刘主任' : '',
    status: appStatus,
    reason: appStatus === 'rejected' ? '日程冲突，请调整时间' : '',
    createdAt: s.createdAt,
    processedAt: appStatus !== 'pending' ? daysAgo(randInt(0, 2)) : '',
  })
}

export const users: User[] = [
  { id: 'user-01', name: '刘主任', role: 'director', department: '动物中心', phone: '13800000001' },
  { id: 'user-02', name: '陈饲养员', role: 'feeder', department: '饲养组', phone: '13800000002' },
  { id: 'user-03', name: '张研究员', role: 'experimenter', department: '课题组A', phone: '13800000003' },
  { id: 'user-04', name: '王管理员', role: 'admin', department: '动物中心', phone: '13800000004' },
  { id: 'user-05', name: '孙维护', role: 'maintenance', department: '设备组', phone: '13800000005' },
]

export let equipment: Equipment[] = [
  { id: 'equip-01', name: 'IVC笼架系统A', type: 'ivc', roomId: 'room-01', status: 'running', runningHours: 4320, maintenanceCycle: 2000, lastMaintenanceDate: daysAgo(30), nextMaintenanceDate: daysFromNow(15) },
  { id: 'equip-02', name: 'IVC笼架系统B', type: 'ivc', roomId: 'room-02', status: 'running', runningHours: 3800, maintenanceCycle: 2000, lastMaintenanceDate: daysAgo(45), nextMaintenanceDate: daysFromNow(5) },
  { id: 'equip-03', name: 'IVC笼架系统C', type: 'ivc', roomId: 'room-03', status: 'maintenance', runningHours: 2100, maintenanceCycle: 2000, lastMaintenanceDate: daysAgo(60), nextMaintenanceDate: daysAgo(1) },
  { id: 'equip-04', name: '空调净化机组', type: 'hvac', roomId: 'room-01', status: 'running', runningHours: 8760, maintenanceCycle: 4000, lastMaintenanceDate: daysAgo(20), nextMaintenanceDate: daysFromNow(20) },
  { id: 'equip-05', name: '高压灭菌器', type: 'sterilizer', roomId: 'room-02', status: 'running', runningHours: 1500, maintenanceCycle: 3000, lastMaintenanceDate: daysAgo(50), nextMaintenanceDate: daysFromNow(30) },
  { id: 'equip-06', name: '环境监测传感器组', type: 'sensor', roomId: 'room-03', status: 'running', runningHours: 6000, maintenanceCycle: 5000, lastMaintenanceDate: daysAgo(10), nextMaintenanceDate: daysFromNow(40) },
]

export let maintenanceOrders: MaintenanceOrder[] = [
  { id: 'maint-01', equipmentId: 'equip-03', type: 'preventive', status: 'in_progress', description: 'IVC笼架系统C定期维护保养', assignee: '孙维护', createdAt: daysAgo(3), scheduledDate: daysAgo(1), completedDate: '', priority: 'medium' },
  { id: 'maint-02', equipmentId: 'equip-02', type: 'preventive', status: 'pending', description: 'IVC笼架系统B滤芯更换', assignee: '', createdAt: daysAgo(1), scheduledDate: daysFromNow(5), completedDate: '', priority: 'high' },
  { id: 'maint-03', equipmentId: 'equip-04', type: 'corrective', status: 'assigned', description: '空调净化机组异常噪音检查', assignee: '孙维护', createdAt: daysAgo(2), scheduledDate: daysFromNow(2), completedDate: '', priority: 'medium' },
  { id: 'maint-04', equipmentId: 'equip-05', type: 'preventive', status: 'completed', description: '高压灭菌器密封圈更换', assignee: '孙维护', createdAt: daysAgo(15), scheduledDate: daysAgo(10), completedDate: daysAgo(9), priority: 'low' },
  { id: 'maint-05', equipmentId: 'equip-06', type: 'emergency', status: 'pending', description: '环境监测传感器数据异常校准', assignee: '', createdAt: isoNow, scheduledDate: daysFromNow(1), completedDate: '', priority: 'high' },
]

export let inventoryItems: InventoryItem[] = [
  { id: 'inv-01', name: 'HEPA过滤器', category: 'filter', currentStock: 24, safetyStock: 10, unit: '个', unitPrice: 580, supplier: '洁净设备公司', lastRestockDate: daysAgo(15) },
  { id: 'inv-02', name: '预过滤器', category: 'filter', currentStock: 8, safetyStock: 15, unit: '个', unitPrice: 120, supplier: '洁净设备公司', lastRestockDate: daysAgo(30) },
  { id: 'inv-03', name: '活性炭过滤器', category: 'filter', currentStock: 12, safetyStock: 8, unit: '个', unitPrice: 350, supplier: '洁净设备公司', lastRestockDate: daysAgo(20) },
  { id: 'inv-04', name: '玉米芯垫料', category: 'bedding', currentStock: 50, safetyStock: 20, unit: '袋', unitPrice: 45, supplier: '实验材料公司', lastRestockDate: daysAgo(5) },
  { id: 'inv-05', name: '杨木垫料', category: 'bedding', currentStock: 15, safetyStock: 20, unit: '袋', unitPrice: 38, supplier: '实验材料公司', lastRestockDate: daysAgo(10) },
  { id: 'inv-06', name: '标准饲料', category: 'feed', currentStock: 80, safetyStock: 30, unit: '袋', unitPrice: 65, supplier: '饲料公司', lastRestockDate: daysAgo(3) },
  { id: 'inv-07', name: '高脂饲料', category: 'feed', currentStock: 12, safetyStock: 10, unit: '袋', unitPrice: 120, supplier: '饲料公司', lastRestockDate: daysAgo(7) },
  { id: 'inv-08', name: '无菌水袋', category: 'water', currentStock: 200, safetyStock: 100, unit: '个', unitPrice: 15, supplier: '实验材料公司', lastRestockDate: daysAgo(2) },
]

export let alerts: Alert[] = [
  { id: 'alert-01', roomId: 'room-01', type: 'temperature', level: 'warning', message: 'SPF-01室温偏高', value: 26.5, threshold: 26, acknowledged: false, createdAt: daysAgo(0.1), acknowledgedAt: '', acknowledgedBy: '', ventilationTriggered: true, backupACTriggered: false },
  { id: 'alert-02', roomId: 'room-02', type: 'humidity', level: 'danger', message: 'SPF-02湿度超标', value: 75.2, threshold: 70, acknowledged: false, createdAt: daysAgo(0.2), acknowledgedAt: '', acknowledgedBy: '', ventilationTriggered: true, backupACTriggered: true },
  { id: 'alert-03', roomId: 'room-03', type: 'ammonia', level: 'critical', message: 'SPF-03氨气浓度严重超标', value: 28.3, threshold: 25, acknowledged: false, createdAt: daysAgo(0.05), acknowledgedAt: '', acknowledgedBy: '', ventilationTriggered: true, backupACTriggered: true },
  { id: 'alert-04', roomId: 'room-01', type: 'pressureDiff', level: 'warning', message: 'SPF-01压差偏低', value: 9.8, threshold: 10, acknowledged: true, createdAt: daysAgo(1), acknowledgedAt: daysAgo(0.9), acknowledgedBy: '王管理员', ventilationTriggered: true, backupACTriggered: false },
  { id: 'alert-05', roomId: 'room-02', type: 'temperature', level: 'warning', message: 'SPF-02室温偏低', value: 19.5, threshold: 20, acknowledged: true, createdAt: daysAgo(2), acknowledgedAt: daysAgo(1.8), acknowledgedBy: '王管理员', ventilationTriggered: false, backupACTriggered: true },
]

let nextEnvId = envRecords.length + 1
let nextAlertId = alerts.length + 1
let nextScheduleId = schedules.length + 1
let nextApprovalId = approvals.length + 1

export function addEnvRecord(record: Omit<EnvRecord, 'id'>): EnvRecord {
  const newRecord: EnvRecord = { ...record, id: `env-${nextEnvId++}` }
  envRecords.push(newRecord)
  return newRecord
}

export function updateCage(id: string, updates: Partial<Cage>): Cage | null {
  const idx = cages.findIndex(c => c.id === id)
  if (idx === -1) return null
  cages[idx] = { ...cages[idx], ...updates }
  return cages[idx]
}

export function addSchedule(schedule: Omit<Schedule, 'id' | 'createdAt'>): Schedule {
  const newSchedule: Schedule = { ...schedule, id: `schedule-${String(nextScheduleId++).padStart(3, '0')}`, createdAt: new Date().toISOString() }
  schedules.push(newSchedule)
  return newSchedule
}

export function updateSchedule(id: string, updates: Partial<Schedule>): Schedule | null {
  const idx = schedules.findIndex(s => s.id === id)
  if (idx === -1) return null
  schedules[idx] = { ...schedules[idx], ...updates }
  return schedules[idx]
}

export function addApproval(approval: Omit<Approval, 'id' | 'createdAt'>): Approval {
  const newApproval: Approval = { ...approval, id: `approval-${String(nextApprovalId++).padStart(3, '0')}`, createdAt: new Date().toISOString() }
  approvals.push(newApproval)
  return newApproval
}

export function updateApproval(id: string, updates: Partial<Approval>): Approval | null {
  const idx = approvals.findIndex(a => a.id === id)
  if (idx === -1) return null
  approvals[idx] = { ...approvals[idx], ...updates }
  return approvals[idx]
}

export function updateAnimal(id: string, updates: Partial<Animal>): Animal | null {
  const idx = animals.findIndex(a => a.id === id)
  if (idx === -1) return null
  animals[idx] = { ...animals[idx], ...updates }
  return animals[idx]
}

export function addAlert(alert: Omit<Alert, 'id' | 'acknowledged' | 'acknowledgedAt' | 'acknowledgedBy' | 'ventilationTriggered' | 'backupACTriggered'>): Alert {
  const ventilationTriggered = alert.level === 'danger' || alert.level === 'critical' || alert.type === 'ammonia' || alert.type === 'pressureDiff'
  const backupACTriggered = alert.level === 'critical' || (alert.level === 'danger' && (alert.type === 'temperature' || alert.type === 'humidity'))
  const newAlert: Alert = { ...alert, id: `alert-${nextAlertId++}`, acknowledged: false, acknowledgedAt: '', acknowledgedBy: '', ventilationTriggered, backupACTriggered }
  alerts.unshift(newAlert)
  return newAlert
}

export function acknowledgeAlert(id: string, by: string): Alert | null {
  const idx = alerts.findIndex(a => a.id === id)
  if (idx === -1) return null
  alerts[idx].acknowledged = true
  alerts[idx].acknowledgedAt = new Date().toISOString()
  alerts[idx].acknowledgedBy = by
  return alerts[idx]
}

export function updateMaintenanceOrder(id: string, updates: Partial<MaintenanceOrder>): MaintenanceOrder | null {
  const idx = maintenanceOrders.findIndex(m => m.id === id)
  if (idx === -1) return null
  maintenanceOrders[idx] = { ...maintenanceOrders[idx], ...updates }
  return maintenanceOrders[idx]
}

export function addMaintenanceOrder(order: Omit<MaintenanceOrder, 'id' | 'createdAt'>): MaintenanceOrder {
  const newOrder: MaintenanceOrder = { ...order, id: `maint-${String(maintenanceOrders.length + 1).padStart(2, '0')}`, createdAt: new Date().toISOString() }
  maintenanceOrders.push(newOrder)
  return newOrder
}

export function updateInventoryItem(id: string, updates: Partial<InventoryItem>): InventoryItem | null {
  const idx = inventoryItems.findIndex(i => i.id === id)
  if (idx === -1) return null
  inventoryItems[idx] = { ...inventoryItems[idx], ...updates }
  return inventoryItems[idx]
}

export function updateThreshold(roomId: string, metric: string, level: string, value: number): ThresholdConfig | null {
  const t = thresholds.find(t => t.roomId === roomId)
  if (!t) return null
  const metricKey = metric as keyof Omit<ThresholdConfig, 'roomId'>
  if (!t[metricKey]) return null
  const m = t[metricKey] as ThresholdLevels
  const levelKey = level as keyof ThresholdLevels
  if (m[levelKey] === undefined) return null
  m[levelKey] = value
  return t
}

export function getLatestEnvRecord(roomId: string): EnvRecord | undefined {
  const records = envRecords.filter(r => r.roomId === roomId)
  return records[records.length - 1]
}

export function checkThreshold(roomId: string, metric: string, value: number): Alert['level'] | null {
  const t = thresholds.find(t => t.roomId === roomId)
  if (!t) return null
  const metricKey = metric as keyof Omit<ThresholdConfig, 'roomId'>
  const m = t[metricKey] as ThresholdLevels | undefined
  if (!m) return null
  const lowerIsWorse = metric === 'pressureDiff'
  if (lowerIsWorse) {
    if (value <= m.critical) return 'critical'
    if (value <= m.danger) return 'danger'
    if (value <= m.warning) return 'warning'
  } else {
    if (value >= m.critical) return 'critical'
    if (value >= m.danger) return 'danger'
    if (value >= m.warning) return 'warning'
  }
  return null
}
