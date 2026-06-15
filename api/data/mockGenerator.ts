import { rooms, thresholds, alerts, getLatestEnvRecord, addEnvRecord, addAlert, checkThreshold } from './store.js'

function fluctuate(current: number, range: number, min: number, max: number): number {
  const delta = (Math.random() - 0.5) * 2 * range
  const next = current + delta
  return Math.round(Math.min(max, Math.max(min, next)) * 10) / 10
}

function shouldSpike(): boolean {
  return Math.random() < 0.05
}

const lastAlertTime: Record<string, number> = {}

function generateRecord(roomId: string): void {
  const latest = getLatestEnvRecord(roomId)
  if (!latest) return

  let temperature = fluctuate(latest.temperature, 0.3, 20, 28)
  let humidity = fluctuate(latest.humidity, 1, 40, 75)
  let pressureDiff = fluctuate(latest.pressureDiff, 0.8, 8, 50)
  let ammonia = fluctuate(latest.ammonia, 0.5, 2, 18)

  if (shouldSpike()) {
    const metric = Math.floor(Math.random() * 4)
    switch (metric) {
      case 0: temperature = Math.min(32, temperature + 3); break
      case 1: humidity = Math.min(85, humidity + 10); break
      case 2: pressureDiff = Math.max(2, pressureDiff - 5); break
      case 3: ammonia = Math.min(30, ammonia + 8); break
    }
  }

  addEnvRecord({
    roomId,
    timestamp: new Date().toISOString(),
    temperature,
    humidity,
    pressureDiff,
    ammonia,
  })

  const metrics: { key: 'temperature' | 'humidity' | 'pressureDiff' | 'ammonia'; value: number; label: string; unit: string }[] = [
    { key: 'temperature', value: temperature, label: '温度', unit: '°C' },
    { key: 'humidity', value: humidity, label: '湿度', unit: '%' },
    { key: 'pressureDiff', value: pressureDiff, label: '压差', unit: 'Pa' },
    { key: 'ammonia', value: ammonia, label: '氨气浓度', unit: 'ppm' },
  ]

  const room = rooms.find(r => r.id === roomId)
  const roomName = room?.name || roomId

  const now = Date.now()
  const DEBOUNCE_MS = 3 * 60 * 1000

  for (const m of metrics) {
    const level = checkThreshold(roomId, m.key, m.value)
    if (!level) continue

    const alertKey = `${roomId}-${m.key}`
    if (lastAlertTime[alertKey] && now - lastAlertTime[alertKey] < DEBOUNCE_MS) continue

    const tConfig = thresholds.find(t => t.roomId === roomId)
    if (!tConfig) continue
    const mc = tConfig[m.key]
    if (!mc) continue

    const thresholdVal = mc[level]
    const isHigh = m.key !== 'pressureDiff'
    const direction = isHigh ? (m.value > thresholdVal ? '偏高' : '正常') : (m.value < thresholdVal ? '偏低' : '正常')

    addAlert({
      roomId,
      type: m.key,
      level,
      message: `${roomName}${m.label}${direction} (${m.value}${m.unit})`,
      value: m.value,
      threshold: thresholdVal,
      createdAt: new Date().toISOString(),
    })
    lastAlertTime[alertKey] = now
  }
}

let intervalId: ReturnType<typeof setInterval> | null = null

export function startMockGenerator(): void {
  if (intervalId) return
  console.log('[MockGenerator] Starting environment data simulation...')
  intervalId = setInterval(() => {
    for (const room of rooms) {
      generateRecord(room.id)
    }
  }, 5000)
}

export function stopMockGenerator(): void {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
    console.log('[MockGenerator] Stopped.')
  }
}
