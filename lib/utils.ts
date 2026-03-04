import { ProcessedTask, Workday, TaskTimeRange } from '@/types'

/**
 * 日期工具类
 */
export class DateUtils {
  /**
   * 格式化日期
   */
  static format(date: Date, format: string = 'YYYY/MM/DD'): string {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    
    return format
      .replace('YYYY', String(year))
      .replace('MM', month)
      .replace('DD', day)
  }
  
  /**
   * 计算两个日期之间的天数
   */
  static daysBetween(start: Date, end: Date): number {
    const diff = end.getTime() - start.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }
  
  /**
   * 判断是否同一天
   */
  static isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate()
  }
  
  /**
   * 获取中文星期
   */
  static getChineseWeekday(date: Date): string {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    return days[date.getDay()]
  }
}

/**
 * 甘特图计算工具
 */
export class GanttUtils {
  /**
   * 计算任务在甘特图中的时间段
   */
  static getTaskRanges(task: ProcessedTask, workdays: Workday[]): TaskTimeRange[] {
    const ranges: TaskTimeRange[] = []
    
    // 开发阶段
    if (task.timeline.devStart && task.timeline.devEnd) {
      const range = this.calculateRange(
        task.timeline.devStart,
        task.timeline.devEnd,
        workdays,
        'dev',
        `${task.name} - 开发`
      )
      if (range) ranges.push(range)
    }
    
    // 测试阶段
    if (task.timeline.testStart && task.timeline.testEnd) {
      const range = this.calculateRange(
        task.timeline.testStart,
        task.timeline.testEnd,
        workdays,
        'test',
        `${task.name} - 测试`
      )
      if (range) ranges.push(range)
    }
    
    // 验收阶段
    if (task.timeline.acceptance) {
      const range = this.calculateRange(
        task.timeline.acceptance,
        task.timeline.acceptance,
        workdays,
        'acceptance',
        `${task.name} ✓`
      )
      if (range) ranges.push(range)
    }
    
    // 主网阶段
    if (task.timeline.production) {
      const range = this.calculateRange(
        task.timeline.production,
        task.timeline.production,
        workdays,
        'production',
        `${task.name} 🚀`
      )
      if (range) ranges.push(range)
    }
    
    return ranges
  }
  
  /**
   * 计算日期范围在工作日中的位置
   */
  private static calculateRange(
    startDate: Date,
    endDate: Date,
    workdays: Workday[],
    type: TaskTimeRange['type'],
    label: string
  ): TaskTimeRange | null {
    if (!workdays.length) return null

    let startIndex = -1
    let endIndex = -1

    for (let i = 0; i < workdays.length; i++) {
      const date = workdays[i].date
      if (startIndex === -1 && date >= startDate) startIndex = i
      if (date <= endDate) endIndex = i
    }

    // 完全在窗口之外
    if (startIndex === -1 && endIndex === -1) return null

    // startDate 比窗口最晚日期还晚 → 超出右侧
    if (startIndex === -1) return null

    // endDate 比窗口最早日期还早 → 超出左侧
    if (endIndex === -1) return null

    // 日期落在周末时 startIndex > endIndex（跨周末区间）
    // → 退回：把 endIndex 对齐到 startIndex，显示为单格标记
    if (startIndex > endIndex) {
      if (startDate <= endDate) {
        endIndex = startIndex
      } else {
        return null
      }
    }

    return {
      start: startIndex,
      span: endIndex - startIndex + 1,
      type,
      label,
      startDate,
      endDate,
    }
  }
}

/**
 * 颜色工具类
 */
export class ColorUtils {
  private static readonly colorSchemes = [
    'from-blue-500 to-indigo-600',
    'from-purple-500 to-pink-600',
    'from-cyan-500 to-blue-600',
    'from-emerald-500 to-teal-600',
    'from-orange-500 to-red-600',
    'from-violet-500 to-purple-600',
    'from-rose-500 to-pink-600',
    'from-amber-500 to-orange-600',
    'from-sky-500 to-blue-600',
    'from-fuchsia-500 to-pink-600',
  ]
  
  /**
   * 获取任务颜色
   */
  static getTaskColor(index: number): string {
    return this.colorSchemes[index % this.colorSchemes.length]
  }
  
  /**
   * 获取状态颜色
   */
  static getStatusColor(status: string): string {
    const colorMap: Record<string, string> = {
      '待排期': 'text-gray-500 bg-gray-100',
      '已排期': 'text-blue-500 bg-blue-100',
      '研发中': 'text-blue-600 bg-blue-100',
      '待测试': 'text-cyan-600 bg-cyan-100',
      '测试中': 'text-green-600 bg-green-100',
      '待验收': 'text-purple-600 bg-purple-100',
      '已验收': 'text-purple-700 bg-purple-100',
      '待主网': 'text-indigo-600 bg-indigo-100',
      '已主网': 'text-indigo-700 bg-indigo-100'
    }
    
    return colorMap[status] || 'text-gray-600 bg-gray-100'
  }
  
  /**
   * 获取风险颜色
   */
  static getRiskColor(severity: string): string {
    const colorMap: Record<string, string> = {
      'critical': 'text-red-600 bg-red-100',
      'high': 'text-orange-600 bg-orange-100',
      'medium': 'text-yellow-600 bg-yellow-100',
      'low': 'text-green-600 bg-green-100'
    }
    
    return colorMap[severity] || 'text-gray-600 bg-gray-100'
  }
  
  /**
   * 获取负载颜色
   */
  static getLoadColor(utilization: number): string {
    if (utilization >= 1.0) return 'text-red-600 bg-red-100'
    if (utilization >= 0.85) return 'text-orange-600 bg-orange-100'
    if (utilization >= 0.6) return 'text-green-600 bg-green-100'
    return 'text-blue-600 bg-blue-100'
  }
}

/**
 * 格式化工具
 */
export class FormatUtils {
  /**
   * 格式化数字
   */
  static number(num: number, decimals: number = 1): string {
    return num.toFixed(decimals)
  }
  
  /**
   * 格式化百分比
   */
  static percent(num: number, decimals: number = 1): string {
    return `${num.toFixed(decimals)}%`
  }
  
  /**
   * 格式化工时
   */
  static effort(days: number): string {
    if (days === 0) return '0天'
    if (days < 0.1) return '<0.1天'
    if (days < 1) return `${days.toFixed(1)}天`
    return `${days.toFixed(1)}天`
  }
  
  /**
   * 截断文本
   */
  static truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength) + '...'
  }
}

/**
 * 搜索工具
 */
export class SearchUtils {
  /**
   * 模糊搜索匹配
   */
  static fuzzyMatch(text: string, query: string): boolean {
    if (!query) return true
    return text.toLowerCase().includes(query.toLowerCase())
  }
  
  /**
   * 多字段搜索
   */
  static searchTask(task: ProcessedTask, query: string): boolean {
    if (!query) return true
    
    const searchFields = [
      task.name,
      task.project,
      ...task.devPeople,
      ...task.testPeople,
      task.team,
      task.status,
      task.obstacles,
      task.notes
    ]
    
    return searchFields.some(field => 
      field && this.fuzzyMatch(field, query)
    )
  }
  
  /**
   * 高亮搜索关键词
   */
  static highlight(text: string, query: string): string {
    if (!query) return text
    
    const regex = new RegExp(`(${query})`, 'gi')
    return text.replace(regex, '<mark class="bg-yellow-200">$1</mark>')
  }
}

/**
 * 排序工具
 */
export class SortUtils {
  /**
   * 按日期排序
   */
  static byDate(tasks: ProcessedTask[], key: keyof ProcessedTask['timeline'], desc: boolean = false): ProcessedTask[] {
    return [...tasks].sort((a, b) => {
      const dateA = a.timeline[key]
      const dateB = b.timeline[key]
      
      if (!dateA && !dateB) return 0
      if (!dateA) return 1
      if (!dateB) return -1
      
      const diff = dateA.getTime() - dateB.getTime()
      return desc ? -diff : diff
    })
  }
  
  /**
   * 按数值排序
   */
  static byNumber(items: any[], key: string, desc: boolean = true): any[] {
    return [...items].sort((a, b) => {
      const valA = a[key] || 0
      const valB = b[key] || 0
      return desc ? valB - valA : valA - valB
    })
  }
  
  /**
   * 按字符串排序
   */
  static byString(items: any[], key: string): any[] {
    return [...items].sort((a, b) => {
      const strA = (a[key] || '').toString()
      const strB = (b[key] || '').toString()
      return strA.localeCompare(strB, 'zh-CN')
    })
  }
}

/**
 * 验证工具
 */
export class ValidationUtils {
  /**
   * 验证CSV数据
   */
  static validateCSVData(data: any[]): { valid: boolean; errors: string[] } {
    const errors: string[] = []
    
    if (data.length === 0) {
      errors.push('CSV文件为空')
      return { valid: false, errors }
    }
    
    const requiredFields = ['需求', '开发负责人']
    const firstRow = data[0]
    
    requiredFields.forEach(field => {
      if (!(field in firstRow)) {
        errors.push(`缺少必需字段: ${field}`)
      }
    })
    
    return {
      valid: errors.length === 0,
      errors
    }
  }
}

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * shadcn/ui 标准 cn 工具 —— 支持条件类名 + Tailwind 类名合并去重
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
