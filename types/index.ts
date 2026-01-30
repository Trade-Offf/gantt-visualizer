export interface TaskData {
  '需求': string
  '所属业务需求'?: string
  '开发负责人'?: string
  '测试负责人'?: string
  '状态'?: string
  '周'?: string
  '开发开始'?: string
  '开发完成'?: string
  '提测时间'?: string
  '测试开始'?: string
  '测试完成'?: string
  '前端'?: string
  'APP'?: string
  '后端'?: string
  '风控'?: string
  '大数据'?: string
  'UI'?: string
  '测试'?: string
  'APP测试'?: string
  [key: string]: any
}

export interface TaskGroup {
  name: string
  tasks: TaskData[]
  isExpanded: boolean
  totalHours: number
  earliestStart?: Date
  latestEnd?: Date
}

export interface FilterState {
  search: string
  person: string
  role: 'all' | '开发负责人' | '测试负责人'
  timeRange: '7days' | '21days'
  filterWeekend: boolean
}

export interface WorkDay {
  date: Date
  isNextWeek: boolean
}

export interface TaskRange {
  start: number
  span: number
  type: 'dev' | 'test' | 'complete'
  label: string
  color?: string
}
