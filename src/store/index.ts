import { create } from 'zustand'
import type {
  Room, EnvRecord, IVCStatus, Cage, Animal,
  Schedule, Approval, User, Equipment,
  MaintenanceOrder, InventoryItem, Alert, Thresholds,
} from '@/types'

interface AppState {
  rooms: Room[]
  envRecords: EnvRecord[]
  ivcStatuses: IVCStatus[]
  cages: Cage[]
  animals: Animal[]
  schedules: Schedule[]
  approvals: Approval[]
  users: User[]
  equipment: Equipment[]
  maintenanceOrders: MaintenanceOrder[]
  inventoryItems: InventoryItem[]
  alerts: Alert[]
  thresholds: Thresholds[]
  loading: boolean
  alertPanelOpen: boolean

  fetchAll: () => Promise<void>
  fetchEnvCurrent: () => Promise<void>
  fetchThresholds: () => Promise<void>
  fetchAlerts: () => Promise<void>
  setAlertPanelOpen: (open: boolean) => void

  allocateCage: (params: { strain: string; experimentType: string; isolationLevel: string }) => Promise<Cage | null>
  updateCageStatus: (id: string, status: string) => Promise<void>

  createSchedule: (schedule: Partial<Schedule>) => Promise<{ success: boolean; constraints?: any; errors?: string[] }>
  requestAdjustment: (id: string, notes: string) => Promise<void>

  approveSchedule: (id: string, comments?: string) => Promise<void>
  rejectSchedule: (id: string, comments?: string) => Promise<void>

  updateAnimalStatus: (id: string, status: string) => Promise<void>

  assignMaintenance: (id: string, team: string) => Promise<void>
  startMaintenance: (id: string) => Promise<void>
  completeMaintenance: (id: string) => Promise<void>
  autoGenerateMaintenance: () => Promise<void>

  stockIn: (id: string, qty: number) => Promise<void>
  stockOut: (id: string, qty: number) => Promise<void>

  acknowledgeAlert: (id: string) => Promise<void>
  updateThresholds: (roomId: string, thresholds: Partial<Thresholds>) => Promise<void>
}

const API = '/api'

async function apiFetch<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  })
  if (!res.ok) throw new Error(`API error: ${res.status}`)
  const json = await res.json()
  return (json.data !== undefined ? json.data : json) as T
}

export const useAppStore = create<AppState>((set, get) => ({
  rooms: [],
  envRecords: [],
  ivcStatuses: [],
  cages: [],
  animals: [],
  schedules: [],
  approvals: [],
  users: [],
  equipment: [],
  maintenanceOrders: [],
  inventoryItems: [],
  alerts: [],
  thresholds: [],
  loading: false,
  alertPanelOpen: false,

  fetchAll: async () => {
    set({ loading: true })
    try {
      const [envData, ivcData, thresholdsData, cagesData, animalsData, schedulesData, approvalsData, usersData, equipmentData, maintData, invData, alertsData] = await Promise.all([
        apiFetch<any[]>('/env/current').catch(() => []),
        apiFetch<IVCStatus[]>('/env/ivc').catch(() => []),
        apiFetch<Thresholds[]>('/env/thresholds').catch(() => []),
        apiFetch<Cage[]>('/cages').catch(() => []),
        apiFetch<Animal[]>('/animals').catch(() => []),
        apiFetch<Schedule[]>('/schedules').catch(() => []),
        apiFetch<Approval[]>('/approvals').catch(() => []),
        apiFetch<User[]>('/users').catch(() => []),
        apiFetch<Equipment[]>('/equipment').catch(() => []),
        apiFetch<MaintenanceOrder[]>('/maintenance').catch(() => []),
        apiFetch<InventoryItem[]>('/inventory').catch(() => []),
        apiFetch<Alert[]>('/env/alerts').catch(() => []),
      ])

      const roomsMap = new Map<string, Room>()
      const envRecords: EnvRecord[] = Array.isArray(envData)
        ? envData.map((item: any) => {
            if (item.room && item.room.id) {
              roomsMap.set(item.room.id, {
                id: item.room.id,
                name: item.room.name,
                floor: Number(item.room.floor || 0),
                capacity: item.room.capacity || 0,
              })
            }
            return {
              id: item.id || '',
              roomId: item.room?.id || item.roomId || '',
              temperature: item.temperature || 0,
              humidity: item.humidity || 0,
              pressureDiff: item.pressureDiff || 0,
              ammonia: item.ammonia || 0,
              timestamp: item.timestamp || '',
              room: item.room,
            }
          })
        : []

      const rooms = Array.from(roomsMap.values())

      set({
        rooms,
        envRecords,
        ivcStatuses: Array.isArray(ivcData) ? ivcData : [],
        thresholds: Array.isArray(thresholdsData) ? thresholdsData : [],
        cages: Array.isArray(cagesData) ? cagesData : [],
        animals: Array.isArray(animalsData) ? animalsData : [],
        schedules: Array.isArray(schedulesData) ? schedulesData : [],
        approvals: Array.isArray(approvalsData) ? approvalsData : [],
        users: Array.isArray(usersData) ? usersData : [],
        equipment: Array.isArray(equipmentData) ? equipmentData : [],
        maintenanceOrders: Array.isArray(maintData) ? maintData : [],
        inventoryItems: Array.isArray(invData) ? invData : [],
        alerts: Array.isArray(alertsData) ? alertsData : [],
        loading: false,
      })
    } catch (e) {
      set({ loading: false })
    }
  },

  fetchEnvCurrent: async () => {
    try {
      const envData = await apiFetch<any[]>('/env/current')
      const envRecords = Array.isArray(envData)
        ? envData.map((item: any) => ({
            id: item.id || '',
            roomId: item.room?.id || item.roomId || '',
            temperature: item.temperature || 0,
            humidity: item.humidity || 0,
            pressureDiff: item.pressureDiff || 0,
            ammonia: item.ammonia || 0,
            timestamp: item.timestamp || '',
          }))
        : []
      set({ envRecords })
    } catch {}
  },

  fetchThresholds: async () => {
    try {
      const data = await apiFetch<Thresholds[]>('/env/thresholds')
      set({ thresholds: Array.isArray(data) ? data : [] })
    } catch {}
  },

  fetchAlerts: async () => {
    try {
      const data = await apiFetch<Alert[]>('/env/alerts')
      set({ alerts: Array.isArray(data) ? data : [] })
    } catch {}
  },

  setAlertPanelOpen: (open) => set({ alertPanelOpen: open }),

  allocateCage: async (params) => {
    try {
      const data = await apiFetch<any>('/cages/allocate', {
        method: 'POST',
        body: JSON.stringify(params),
      })
      if (data) {
        const cages = get().cages.map(c => c.id === data.id ? data : c)
        set({ cages })
        return data as Cage
      }
      return null
    } catch {
      return null
    }
  },

  updateCageStatus: async (id, status) => {
    try {
      const data = await apiFetch<any>(`/cages/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      if (data) {
        const cages = get().cages.map(c => c.id === data.id ? data : c)
        set({ cages })
      }
    } catch {}
  },

  createSchedule: async (schedule) => {
    try {
      const data = await apiFetch<any>('/schedules', {
        method: 'POST',
        body: JSON.stringify(schedule),
      })
      if (data) {
        set(s => ({ schedules: [...s.schedules, data] }))
        return { success: true }
      }
      return { success: false, errors: ['Unknown error'] }
    } catch (e: any) {
      return { success: false, errors: [e.message || 'Network error'] }
    }
  },

  requestAdjustment: async (id, notes) => {
    try {
      await apiFetch<any>(`/schedules/${id}/request-adjustment`, {
        method: 'POST',
        body: JSON.stringify({ reason: notes }),
      })
      await get().fetchAll()
    } catch {}
  },

  approveSchedule: async (id, comments) => {
    try {
      await apiFetch<any>(`/approvals/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ approver: '刘主任', reason: comments || '' }),
      })
      await get().fetchAll()
    } catch {}
  },

  rejectSchedule: async (id, comments) => {
    try {
      await apiFetch<any>(`/approvals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ approver: '刘主任', reason: comments || '' }),
      })
      await get().fetchAll()
    } catch {}
  },

  updateAnimalStatus: async (id, status) => {
    try {
      await apiFetch<any>(`/animals/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      })
      const animals = get().animals.map(a => a.id === id ? { ...a, status: status as any } : a)
      set({ animals })
    } catch {}
  },

  assignMaintenance: async (id, team) => {
    try {
      await apiFetch<any>(`/maintenance/${id}/assign`, {
        method: 'PUT',
        body: JSON.stringify({ assignee: team }),
      })
      await get().fetchAll()
    } catch {}
  },

  startMaintenance: async (id) => {
    try {
      await apiFetch<any>(`/maintenance/${id}/start`, {
        method: 'PUT',
      })
      await get().fetchAll()
    } catch {}
  },

  completeMaintenance: async (id) => {
    try {
      await apiFetch<any>(`/maintenance/${id}/complete`, {
        method: 'PUT',
      })
      await get().fetchAll()
    } catch {}
  },

  autoGenerateMaintenance: async () => {
    try {
      await apiFetch<any>('/maintenance/auto-generate', { method: 'POST' })
      await get().fetchAll()
    } catch {}
  },

  stockIn: async (id, qty) => {
    try {
      await apiFetch<any>('/inventory/stock-in', {
        method: 'POST',
        body: JSON.stringify({ itemId: id, quantity: qty }),
      })
      await get().fetchAll()
    } catch {}
  },

  stockOut: async (id, qty) => {
    try {
      await apiFetch<any>('/inventory/stock-out', {
        method: 'POST',
        body: JSON.stringify({ itemId: id, quantity: qty }),
      })
      await get().fetchAll()
    } catch {}
  },

  acknowledgeAlert: async (id) => {
    try {
      await apiFetch<any>(`/env/alerts/${id}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify({ acknowledgedBy: '王管理员' }),
      })
      const alerts = get().alerts.map(a => a.id === id ? { ...a, acknowledged: true } : a)
      set({ alerts })
    } catch {}
  },

  updateThresholds: async (roomId, thresholds) => {
    try {
      await apiFetch<any>('/env/thresholds', {
        method: 'PUT',
        body: JSON.stringify({ roomId, ...thresholds }),
      })
    } catch {}
  },
}))
