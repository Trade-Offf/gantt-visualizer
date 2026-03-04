// ============================================
// 核心数据类型定义 - 基于真实CSV字段
// ============================================

/**
 * Bug 表原始数据（需求bug列表CSV）
 */
export interface BugRawData {
  'BUG名称': string
  '所属需求': string        // 关联主表「需求」字段
  '所属业务需求': string
  '状态': string            // 已验证 / 待修复 / 已修复
  '优先级': string          // 高 / 中 / 低
  'Bug Reopen': string
  '开发': string
  '测试': string
  '组别': string
  '发现时间': string
  '修复开始时间': string
  '修复结束时间': string
  [key: string]: any
}

/**
 * 单任务的 Bug 汇总（来自 Bug 表合并后）
 */
export interface TaskBugStats {
  total: number       // 总 Bug 数
  open: number        // 待修复
  fixed: number       // 已修复
  verified: number    // 已验证
  reopen: number      // Reopen 次数
  high: number        // 高优先级
  medium: number      // 中优先级
  low: number         // 低优先级
  names: string[]     // Bug 名称列表
}

/**
 * CSV原始数据接口（48个字段）
 */
export interface CSVRawData {
  '需求': string
  '所属业务需求': string
  '开发负责人': string
  '测试负责人': string
  '需求bug列表': string
  'bug数': string
  '状态': string
  '迭代': string
  '开发迭代': string
  '备注': string
  '前端': string
  'APP': string
  '后端': string
  '风控': string
  '大数据': string
  'UI': string
  '测试': string
  'APP测试': string
  '评审时间': string
  '技术方案评审': string
  '开发开始': string
  '开发完成': string
  '提测时间': string
  '测试开始': string
  '测试完成': string
  '验收完成': string
  '主网': string
  '主网验收完成': string
  'MRD': string
  'PRD': string
  'UED': string
  'TRD': string
  '测试用例': string
  '业务需求编号': string
  '研发交付时间（至验收）': string
  '研发工时': string
  '需求研发耗时': string
  '版本': string
  '进展状态': string
  '留存BUG数': string
  '周': string
  '实际完成迭代': string
  '实际主网迭代': string
  '阻碍': string
  '版本 2': string
  '组别': string
  '业务意向表': string
  [key: string]: any
}

/**
 * 任务时间线
 */
export interface TaskTimeline {
  review?: Date              // 评审时间
  techReview?: Date          // 技术方案评审
  devStart?: Date            // 开发开始
  devEnd?: Date              // 开发完成
  testSubmit?: Date          // 提测时间
  testStart?: Date           // 测试开始
  testEnd?: Date             // 测试完成
  acceptance?: Date          // 验收完成
  production?: Date          // 主网
  productionAcceptance?: Date // 主网验收完成
}

/**
 * 任务工时分解
 */
export interface TaskEffort {
  frontend: number           // 前端
  app: number               // APP
  backend: number           // 后端
  riskControl: number       // 风控
  bigData: number           // 大数据
  ui: number                // UI
  test: number              // 测试
  appTest: number           // APP测试
  total: number             // 总工时
}

/**
 * 任务质量数据
 */
export interface TaskQuality {
  bugs: string[]            // Bug列表（名称）
  bugCount: number          // Bug总数
  openBugs: number          // 未修复（待修复）
  fixedBugs: number         // 已修复 + 已验证
  reopenCount: number       // Reopen 次数
  highPriorityBugs: number  // 高优先级 Bug 数
  remainingBugs: number     // 留存Bug数（来自主表，无Bug表时使用）
  bugDensity: number        // Bug密度 (bugs/工时)
  fromBugCSV: boolean       // 数据来源：true=Bug表，false=主表bug数字段
}

/**
 * 任务效率指标
 */
export interface TaskMetrics {
  deliveryTime: number      // 研发交付时间（天）
  actualTime: number        // 实际研发耗时（天）
  cycleTime: number         // 周期时间（天）
}

/**
 * 风险类型
 */
export type RiskType = 'delay' | 'quality' | 'blocked' | 'resource'
export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical'

/**
 * 风险对象
 */
export interface Risk {
  id: string
  type: RiskType
  severity: RiskSeverity
  message: string
  description?: string
  source: string
  affectedTasks?: string[]
}

/**
 * 任务状态
 */
export type TaskStatus = 
  | '待排期' | '已排期' 
  | '研发中' | '待测试' | '测试中' 
  | '待验收' | '已验收'
  | '待主网' | '已主网'
  | '需求评审' | '待需求评审'

/**
 * 计算字段
 */
export interface ComputedFields {
  progress: number          // 进度百分比 (0-100)
  isDelayed: boolean        // 是否延期
  isBlocked: boolean        // 是否阻塞
  hasHighBugs: boolean      // 是否高Bug
  riskLevel: RiskSeverity   // 风险等级
  healthScore: number       // 健康度分数 (0-100)
  daysInPhase: {           // 各阶段天数
    review: number
    development: number
    testing: number
    acceptance: number
  }
}

/**
 * 处理后的任务数据
 */
export interface ProcessedTask {
  // 基础信息
  id: string
  name: string
  project: string
  projectId: string
  
  // 人员
  devPeople: string[]
  testPeople: string[]
  allPeople: string[]
  
  // 状态与进度
  status: TaskStatus
  statusRaw: string
  week: string
  team: string
  
  // 版本信息
  iteration: string
  devIteration: string
  version: string
  version2: string
  actualIteration: string
  actualProductionIteration: string
  
  // 时间线
  timeline: TaskTimeline
  
  // 工时
  effort: TaskEffort
  
  // 质量
  quality: TaskQuality
  
  // 效率指标
  metrics: TaskMetrics
  
  // 文档
  docs: {
    mrd?: string
    prd?: string
    ued?: string
    trd?: string
    testCase?: string
  }
  
  // 其他
  obstacles: string
  notes: string
  businessCode: string
  progressStatus: string
  businessIntent: string
  
  // 计算字段
  computed: ComputedFields
  
  // 原始数据（备用）
  _raw: CSVRawData
}

/**
 * 项目数据
 */
export interface Project {
  id: string
  name: string
  tasks: ProcessedTask[]
  
  // 统计
  stats: {
    totalTasks: number
    completedTasks: number
    inProgressTasks: number
    totalEffort: number
    totalBugs: number
  }
  
  // 人员
  people: {
    dev: string[]
    test: string[]
    all: string[]
  }
  
  // 团队
  teams: string[]
  
  // 时间范围
  dateRange: {
    earliest?: Date
    latest?: Date
  }
  
  // 健康度
  health: {
    score: number
    status: 'good' | 'warning' | 'critical'
    factors: HealthFactor[]
  }
  
  // 风险
  risks: Risk[]
}

/**
 * 健康度因子
 */
export interface HealthFactor {
  name: string
  score: number
  weight: number
  description: string
  status: 'good' | 'warning' | 'critical'
}

/**
 * 人员数据
 */
export interface Person {
  name: string
  
  // 任务
  tasks: ProcessedTask[]
  
  // 角色
  roles: Set<'dev' | 'test'>
  
  // 工时
  workload: {
    total: number
    byRole: Record<string, number>
    byWeek: Record<string, number>
    utilization: number
    /** 本周系数（总利用率） */
    weekUtilization?: number
    /** 本周工时（天） */
    weekEffort?: number
    /** 本月系数 */
    monthUtilization?: number
    /** 本月工时（天） */
    monthEffort?: number
    /** 兼容：当前筛选周期 */
    periodEffort?: number
    periodUtilization?: number
    periodLabel?: string
  }
  
  // 统计
  stats: {
    totalTasks: number
    completedTasks: number
    inProgressTasks: number
    totalBugs: number
    averageEfficiency: number
    averageDeliveryTime: number
  }
  
  // 技能分布（基于工时）
  skills: Record<string, number>
  
  // 团队
  teams: string[]
  
  // 负载状态
  loadStatus: 'low' | 'normal' | 'high' | 'overload'

  /** 排期/工时不完整（研发中/测试中但缺日期或工时） */
  hasDataWarning?: boolean

  /** 利用率由哪些任务贡献（用于展开明细） */
  utilizationBreakdown?: Array<{ taskName: string; dailyLoad: number; warning?: boolean }>
}

/**
 * 团队数据
 */
export interface Team {
  name: string
  tasks: ProcessedTask[]
  people: string[]
  
  stats: {
    totalTasks: number
    totalEffort: number
    totalBugs: number
    averageEfficiency: number
    averageDeliveryTime: number
  }
}

/**
 * 工作日数据
 */
export interface Workday {
  date: Date
  dayOfWeek: number
  isToday: boolean
  isWeekend: boolean
  week: 'current' | 'next'
  weekLabel: string
}

/**
 * 任务时间段（用于甘特图）
 */
export interface TaskTimeRange {
  start: number          // 开始列索引
  span: number           // 跨越列数
  type: 'dev' | 'test' | 'acceptance' | 'production'
  label: string          // 显示标签
  startDate: Date
  endDate: Date
}

/**
 * 筛选状态
 */
export interface FilterState {
  search: string
  person: string
  team: string
  project: string
  status: string
  week: string
  month: string        // 按月筛选 (如 "2026/01")
  hasBugs: boolean
  isBlocked: boolean
  isDelayed: boolean
}

/**
 * 视图类型
 */
export type ViewType = 
  | 'dashboard'      // 仪表盘
  | 'gantt'         // 甘特图
  | 'people'        // 人员视图
  | 'projects'      // 项目视图
  | 'quality'       // 质量分析
  | 'analytics'     // 时间分析

/**
 * 全局统计数据
 */
export interface GlobalStatistics {
  // 任务统计
  tasks: {
    total: number
    byStatus: Record<string, number>
    byWeek: Record<string, number>
    completed: number
    inProgress: number
    delayed: number
    blocked: number
  }
  
  // 工时统计
  effort: {
    total: number
    byRole: Record<string, number>
    byTeam: Record<string, number>
    byWeek: Record<string, number>
  }
  
  // 质量统计
  quality: {
    totalBugs: number
    tasksWithBugs: number
    bugDensity: number
    highBugTasks: ProcessedTask[]
  }
  
  // 效率统计
  efficiency: {
    averageDeliveryTime: number
    averageCycleTime: number
  }
  
  // 人员统计
  people: {
    total: number
    byTeam: Record<string, number>
    topWorkload: Array<{ name: string; workload: number }>
  }
  
  // 风险统计
  risks: {
    total: number
    high: number
    medium: number
    low: number
    byType: Record<string, number>
  }
}

/**
 * 处理后的完整数据
 */
export interface ProcessedData {
  tasks: ProcessedTask[]
  projects: Project[]
  people: Person[]
  teams: Team[]
  workdays: Workday[]
  statistics: GlobalStatistics
  risks: Risk[]
  
  // 元数据
  metadata: {
    totalRows: number
    validRows: number
    invalidRows: number
    dateRange: {
      earliest?: Date
      latest?: Date
    }
    processedAt: Date
  }
}

/**
 * 图表数据类型
 */
export interface ChartData {
  labels: string[]
  datasets: Array<{
    label: string
    data: number[]
    backgroundColor?: string | string[]
    borderColor?: string | string[]
    fill?: boolean
  }>
}

/**
 * 导出选项
 */
export interface ExportOptions {
  format: 'png' | 'pdf' | 'excel' | 'json'
  fileName?: string
  includeCharts?: boolean
  includeDetails?: boolean
  filterState?: FilterState
}

/**
 * 洞察建议
 */
export interface Insight {
  id: string
  type: 'warning' | 'info' | 'success' | 'suggestion'
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  affectedItems: string[]
  actionable: boolean
  suggestedAction?: string
}

/**
 * 趋势数据
 */
export interface TrendData {
  period: string
  value: number
  change?: number
  changePercent?: number
}

/**
 * 对比数据
 */
export interface ComparisonData {
  current: {
    label: string
    value: number
  }
  previous: {
    label: string
    value: number
  }
  change: number
  changePercent: number
  trend: 'up' | 'down' | 'stable'
}
