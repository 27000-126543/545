export interface Room {
  id: string
  name: string
  floor: number
  capacity: number
}

export interface EnvRecord {
  id: string
  roomId: string
  temperature: number
  humidity: number
  pressureDiff: number
  ammonia: number
  timestamp: string
  room?: Room
}

export interface IVCStatus {
  rackId: string
  roomId: string
  rackIndex: number
  fanSpeed: number
  supplyTemp: number
  returnTemp: number
  filterPressure: number
  status: string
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

export type ExperimentSchedule = Schedule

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

export interface Thresholds {
  roomId: string
  temperature: { warning: number; danger: number; critical: number }
  humidity: { warning: number; danger: number; critical: number }
  pressureDiff: { warning: number; danger: number; critical: number }
  ammonia: { warning: number; danger: number; critical: number }
}

export const EXPERIMENT_TYPE_LABELS: Record<string, string> = {
  drug_admin: '给药',
  blood_collection: '采血',
  behavioral_test: '行为学测试',
}

export const ANIMAL_STATUS_LABELS: Record<string, string> = {
  quarantine: '检疫中',
  feeding: '饲养中',
  experiment: '实验中',
  pending_disposal: '待处置',
}

export const CAGE_STATUS_LABELS: Record<string, string> = {
  available: '可用',
  occupied: '占用',
  disinfecting: '消毒中',
  maintenance: '维护中',
}

export const SCHEDULE_STATUS_LABELS: Record<string, string> = {
  pending: '待审批',
  approved: '已审批',
  in_progress: '进行中',
  completed: '已完成',
  cancelled: '已取消',
}

export const MAINTENANCE_STATUS_LABELS: Record<string, string> = {
  pending: '待分配',
  assigned: '已分配',
  in_progress: '进行中',
  completed: '已完成',
}

export const MAINTENANCE_TYPE_LABELS: Record<string, string> = {
  preventive: '预防性',
  corrective: '纠正性',
  emergency: '紧急',
}

export const CATEGORY_LABELS: Record<string, string> = {
  filter: '过滤器',
  bedding: '垫料',
  feed: '饲料',
  water: '饮水',
  other: '其他',
}
