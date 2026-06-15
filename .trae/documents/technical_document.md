## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        "React 18 SPA" --> "路由管理"
        "React 18 SPA" --> "状态管理(Zustand)"
        "React 18 SPA" --> "UI组件库"
    end

    subgraph "后端层"
        "Express.js API" --> "路由控制器"
        "路由控制器" --> "业务服务层"
        "业务服务层" --> "数据访问层"
    end

    subgraph "数据层"
        "SQLite数据库" --> "环境参数表"
        "SQLite数据库" --> "笼位管理表"
        "SQLite数据库" --> "实验排程表"
        "SQLite数据库" --> "审批流程表"
        "SQLite数据库" --> "动物状态表"
        "SQLite数据库" --> "设备维保表"
        "SQLite数据库" --> "库存管理表"
    end

    subgraph "模拟服务"
        "环境数据模拟器" --> "定时生成传感器数据"
        "告警引擎" --> "阈值检测与联动"
    end

    "React 18 SPA" -->|"HTTP/REST"| "Express.js API"
    "业务服务层" --> "告警引擎"
    "业务服务层" --> "环境数据模拟器"
    "数据访问层" --> "SQLite数据库"
```

## 2. 技术说明

- **前端**：React@18 + TypeScript + Tailwind CSS@3 + Vite
- **初始化工具**：vite-init (react-express-ts 模板)
- **后端**：Express@4 + TypeScript (ESM格式)
- **数据库**：SQLite (better-sqlite3)，使用模拟数据填充
- **图表库**：ECharts (echarts + echarts-for-react)
- **PDF生成**：jspdf
- **状态管理**：Zustand
- **路由**：react-router-dom@6
- **图标**：lucide-react
- **日期处理**：date-fns

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 实时监控仪表盘（默认首页） |
| `/monitor` | 环境监控详情页 |
| `/cages` | 笼位管理页 |
| `/schedule` | 实验排程页 |
| `/approval` | 审批中心页 |
| `/animals` | 动物状态页 |
| `/maintenance` | 设备维保页 |
| `/inventory` | 库存管理页 |
| `/statistics` | 统计分析页 |

## 4. API定义

### 4.1 环境监控API

```typescript
interface EnvParameter {
  id: number;
  roomId: string;
  temperature: number;
  humidity: number;
  pressureDiff: number;
  ammonia: number;
  timestamp: string;
}

interface IVCStatus {
  cageId: string;
  fanSpeed: number;
  supplyTemp: number;
  filterStatus: string;
  runningHours: number;
}

// GET /api/env/current - 获取当前环境参数
// GET /api/env/history?roomId=X&from=X&to=X - 获取历史趋势数据
// GET /api/env/ivc - 获取IVC笼架运行状态
// GET /api/env/alerts - 获取当前告警列表
// PUT /api/env/thresholds - 更新告警阈值配置
// POST /api/env/alerts/:id/acknowledge - 确认告警
```

### 4.2 笼位管理API

```typescript
interface Cage {
  id: string;
  roomId: string;
  position: { row: number; col: number };
  status: 'available' | 'occupied' | 'disinfecting' | 'maintenance';
  animalStrain: string | null;
  animalCount: number;
  disinfectionDate: string | null;
  nextAvailableDate: string | null;
  experimentType: string | null;
  isolationLevel: string | null;
}

// GET /api/cages - 获取所有笼位列表
// POST /api/cages/allocate - 自动分配笼位
// PUT /api/cages/:id/status - 更新笼位状态
// GET /api/cages/disinfection-schedule - 获取消毒排程
```

### 4.3 实验排程API

```typescript
interface ExperimentSchedule {
  id: string;
  animalId: string;
  experimentType: 'drug_admin' | 'blood_collection' | 'behavioral_test';
  scheduledDate: string;
  scheduledTime: string;
  cageId: string;
  operatorId: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'confirmed' | 'adjustment_requested' | 'completed' | 'overdue';
  consecutiveOps: number;
}

interface ScheduleConstraint {
  disinfectionCycleOk: boolean;
  restTimeOk: boolean;
  cageAvailable: boolean;
  consecutiveOpsOk: boolean;
}

// GET /api/schedules - 获取排程列表
// POST /api/schedules - 创建排程（含约束校验）
// PUT /api/schedules/:id - 更新排程
// POST /api/schedules/:id/request-adjustment - 申请调整
// GET /api/schedules/constraints-check - 前置约束检查
```

### 4.4 审批流程API

```typescript
interface Approval {
  id: string;
  scheduleId: string;
  type: 'schedule_approval' | 'adjustment_approval';
  requestedBy: string;
  status: 'pending' | 'approved' | 'rejected';
  approvedBy: string | null;
  comments: string | null;
  createdAt: string;
}

// GET /api/approvals - 获取待审批列表
// POST /api/approvals/:id/approve - 审批通过
// POST /api/approvals/:id/reject - 审批驳回
```

### 4.5 动物状态API

```typescript
interface Animal {
  id: string;
  strain: string;
  status: 'quarantine' | 'feeding' | 'experiment' | 'pending_disposal';
  cageId: string;
  entryDate: string;
  group: string;
  experimentCount: number;
  consecutiveOps: number;
  lastOperationDate: string | null;
  overdueExperiment: boolean;
}

// GET /api/animals - 获取动物列表
// PUT /api/animals/:id/status - 更新动物状态
// GET /api/animals/overdue - 获取超期预警动物列表
```

### 4.6 设备维保API

```typescript
interface MaintenanceOrder {
  id: string;
  equipmentId: string;
  equipmentName: string;
  runningHours: number;
  maintenanceType: string;
  status: 'pending' | 'assigned' | 'in_progress' | 'completed';
  assignedTeam: string | null;
  partsUsed: PartUsage[];
  createdAt: string;
  completedAt: string | null;
}

interface PartUsage {
  partId: string;
  partName: string;
  quantity: number;
}

// GET /api/maintenance - 获取维保工单列表
// POST /api/maintenance/auto-generate - 自动生成维保工单
// PUT /api/maintenance/:id/assign - 分配维修班组
// PUT /api/maintenance/:id/complete - 完成维保
```

### 4.7 库存管理API

```typescript
interface InventoryItem {
  id: string;
  name: string;
  category: 'filter' | 'bedding' | 'feed' | 'other';
  currentStock: number;
  safetyStock: number;
  unit: string;
  lowStock: boolean;
}

// GET /api/inventory - 获取库存列表
// POST /api/inventory/stock-in - 入库
// POST /api/inventory/stock-out - 出库
// GET /api/inventory/low-stock - 获取低库存预警列表
```

### 4.8 统计分析API

```typescript
interface Statistics {
  animalUsageByStrain: Record<string, number>;
  animalUsageByGroup: Record<string, number>;
  experimentCompletionRate: { total: number; completed: number; rate: number };
  monthlyTrend: { month: string; usage: number; completion: number }[];
}

// GET /api/statistics/animal-usage - 动物使用量统计
// GET /api/statistics/completion-rate - 实验完成率统计
// GET /api/statistics/monthly-report - 月度运营报告数据
// POST /api/statistics/export-pdf - 导出PDF报告
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    "Room" ||--o{ "EnvRecord" : "has"
    "Room" ||--o{ "Cage" : "contains"
    "Cage" ||--o{ "Animal" : "houses"
    "Animal" ||--o{ "Schedule" : "in"
    "Schedule" ||--o| "Approval" : "requires"
    "Schedule" }o--|| "User" : "operator"
    "Equipment" ||--o{ "MaintenanceOrder" : "needs"
    "MaintenanceOrder" ||--o{ "PartUsage" : "consumes"
    "PartUsage" }o--|| "InventoryItem" : "uses"
    "Room" {
        string id PK
        string name
        string floor
        integer capacity
    }
    "EnvRecord" {
        integer id PK
        string roomId FK
        real temperature
        real humidity
        real pressureDiff
        real ammonia
        string timestamp
    }
    "Cage" {
        string id PK
        string roomId FK
        integer row
        integer col
        string status
        string animalStrain
        string disinfectionDate
        string nextAvailableDate
    }
    "Animal" {
        string id PK
        string strain
        string status
        string cageId FK
        string entryDate
        string groupName
        integer consecutiveOps
    }
    "Schedule" {
        string id PK
        string animalId FK
        string experimentType
        string scheduledDate
        string scheduledTime
        string cageId FK
        string operatorId FK
        string status
    }
    "Approval" {
        string id PK
        string scheduleId FK
        string type
        string status
        string approvedBy
    }
    "Equipment" {
        string id PK
        string name
        string roomId FK
        real runningHours
        string maintenanceCycle
    }
    "MaintenanceOrder" {
        string id PK
        string equipmentId FK
        string status
        string assignedTeam
    }
    "InventoryItem" {
        string id PK
        string name
        string category
        integer currentStock
        integer safetyStock
    }
    "PartUsage" {
        integer id PK
        string orderId FK
        string partId FK
        integer quantity
    }
    "User" {
        string id PK
        string name
        string role
    }
```

## 6. 模拟数据策略

由于本项目为桌面展示系统，采用模拟数据驱动：

- **环境数据模拟器**：每5秒生成一组新的环境参数数据，模拟传感器采集，含正常波动与随机异常
- **笼位数据**：预设3个饲养间，每个8个笼架，各笼架6个笼位
- **动物数据**：预设50只动物，涵盖SD大鼠、C57BL/6小鼠、比格犬等品系
- **排程数据**：预设近7天实验排程，含不同状态
- **告警数据**：模拟温度超标、氨浓度预警等告警事件
- **设备维保**：模拟3台设备即将到达维保周期
- **库存数据**：预设过滤器、垫料、饲料等备件库存，部分接近安全库存线
