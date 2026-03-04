import { useMemo } from 'react'
import { useDataStore } from './useDataStore'
import { ProcessedTask, Person, Project } from '@/types'
import { SearchUtils } from '../utils'
import { STAT_EXCLUDE_PEOPLE } from '../constants'

/** 未上线：需要关注、分散精力的任务（排除已主网） */
function isNotReleased(status: string): boolean {
  return status !== '已主网'
}

/** 日期是否有效（非空、可解析、合理范围） */
function isValidDate(d: Date | undefined): d is Date {
  return !!d && !isNaN(d.getTime()) && d.getFullYear() >= 2020 && d.getFullYear() <= 2030
}

/** 开发工时 = 前端+APP+后端+风控+大数据+UI */
function getDevEffort(task: ProcessedTask): number {
  const e = task.effort
  return (e.frontend || 0) + (e.app || 0) + (e.backend || 0) + (e.riskControl || 0) + (e.bigData || 0) + (e.ui || 0)
}

/** 测试工时 = 测试+APP测试 */
function getTestEffort(task: ProcessedTask): number {
  return (task.effort.test || 0) + (task.effort.appTest || 0)
}

/** 本周日期范围（周一 00:00 - 周日 23:59） */
function getThisWeekRange(): { start: Date; end: Date } {
  const now = new Date()
  const day = now.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + mondayOffset)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

/** 上周日期范围 */
function getLastWeekRange(): { start: Date; end: Date } {
  const { start, end } = getThisWeekRange()
  const lastStart = new Date(start)
  lastStart.setDate(start.getDate() - 7)
  const lastEnd = new Date(end)
  lastEnd.setDate(end.getDate() - 7)
  return { start: lastStart, end: lastEnd }
}

function isDateInRange(d: Date, range: { start: Date; end: Date }): boolean {
  const t = d.getTime()
  return t >= range.start.getTime() && t <= range.end.getTime()
}

/** 上下两周：今天 ±15 天 */
function getTwoWeeksRange(): { start: Date; end: Date } {
  const now = new Date()
  const start = new Date(now)
  start.setDate(now.getDate() - 15)
  start.setHours(0, 0, 0, 0)
  const end = new Date(now)
  end.setDate(now.getDate() + 15)
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

/** 日期是否在指定月份 YYYY/MM */
function isDateInMonth(d: Date, monthStr: string): boolean {
  const [y, m] = monthStr.split('/').map(Number)
  return d.getFullYear() === y && d.getMonth() + 1 === m
}

/** 数据为空或填写错误则不计入：开发需有 开发开始/完成 且 开发工时>0 */
function hasValidDevData(task: ProcessedTask): boolean {
  const hasDevDate = isValidDate(task.timeline.devStart) || isValidDate(task.timeline.devEnd)
  const devEffort = getDevEffort(task)
  const hasEffort = (devEffort > 0) || (task.effort.total > 0)
  return !!(hasDevDate && hasEffort)
}

/** 数据为空或填写错误则不计入：测试需有 测试开始/完成 且 测试工时>0 */
function hasValidTestData(task: ProcessedTask): boolean {
  const hasTestDate = isValidDate(task.timeline.testStart) || isValidDate(task.timeline.testEnd)
  const testEffort = getTestEffort(task)
  return !!(hasTestDate && testEffort > 0)
}

/** 某人从某任务获得的工时（按角色、按人数平分，数据无效则 0） */
function getEffortForPerson(task: ProcessedTask, personName: string): number {
  let effort = 0
  const isDev = task.devPeople.includes(personName)
  const isTest = task.testPeople.includes(personName)

  if (isDev && hasValidDevData(task)) {
    const devEffort = getDevEffort(task) > 0 ? getDevEffort(task) : task.effort.total
    const cnt = Math.max(task.devPeople.length, 1)
    effort += devEffort / cnt
  }
  if (isTest && hasValidTestData(task)) {
    const testEffort = getTestEffort(task)
    const cnt = Math.max(task.testPeople.length, 1)
    effort += testEffort / cnt
  }
  return effort
}

/** 任务是否在 本周 内（任一角色时间线落在本周，且数据有效） */
function isTaskInThisWeek(task: ProcessedTask): boolean {
  const range = getThisWeekRange()
  if (hasValidDevData(task)) {
    const d = task.timeline.devStart || task.timeline.devEnd
    if (d && isDateInRange(d, range)) return true
  }
  if (hasValidTestData(task)) {
    const d = task.timeline.testStart || task.timeline.testEnd
    if (d && isDateInRange(d, range)) return true
  }
  return false
}

/** 任务是否在 上周 内 */
function isTaskInLastWeek(task: ProcessedTask): boolean {
  const range = getLastWeekRange()
  if (hasValidDevData(task)) {
    const d = task.timeline.devStart || task.timeline.devEnd
    if (d && isDateInRange(d, range)) return true
  }
  if (hasValidTestData(task)) {
    const d = task.timeline.testStart || task.timeline.testEnd
    if (d && isDateInRange(d, range)) return true
  }
  return false
}

/** 任务是否在指定月份内 */
function isTaskInMonthForFilter(task: ProcessedTask, monthStr: string): boolean {
  if (hasValidDevData(task)) {
    const d = task.timeline.devStart || task.timeline.devEnd
    if (d && isDateInMonth(d, monthStr)) return true
  }
  if (hasValidTestData(task)) {
    const d = task.timeline.testStart || task.timeline.testEnd
    if (d && isDateInMonth(d, monthStr)) return true
  }
  return false
}

/** 任务是否在上下两周内（今天±15天） */
function isTaskInTwoWeeksRange(task: ProcessedTask): boolean {
  const range = getTwoWeeksRange()
  if (hasValidDevData(task)) {
    const d = task.timeline.devStart || task.timeline.devEnd
    if (d && isDateInRange(d, range)) return true
  }
  if (hasValidTestData(task)) {
    const d = task.timeline.testStart || task.timeline.testEnd
    if (d && isDateInRange(d, range)) return true
  }
  return false
}

/** 任务对某人是否在周期内：开发看开发开始/完成，测试看测试开始/完成 */
function isTaskInPeriodForPerson(
  task: ProcessedTask,
  personName: string,
  filter: FilterContext
): boolean {
  if (!isNotReleased(task.status)) return false

  const isDev = task.devPeople.includes(personName)
  const isTest = task.testPeople.includes(personName)

  if (filter.month) {
    if (isDev && hasValidDevData(task)) {
      const d = task.timeline.devStart || task.timeline.devEnd!
      if (isDateInMonth(d, filter.month)) return true
    }
    if (isTest && hasValidTestData(task)) {
      const d = task.timeline.testStart || task.timeline.testEnd!
      if (isDateInMonth(d, filter.month)) return true
    }
  } else if (filter.week) {
    const range =
      filter.week === '上周' ? getLastWeekRange() :
      filter.week === 'twoweeks' ? getTwoWeeksRange() :
      getThisWeekRange()
    if (isDev && hasValidDevData(task)) {
      const d = task.timeline.devStart || task.timeline.devEnd!
      if (isDateInRange(d, range)) return true
    }
    if (isTest && hasValidTestData(task)) {
      const d = task.timeline.testStart || task.timeline.testEnd!
      if (isDateInRange(d, range)) return true
    }
  } else {
    return (isDev && hasValidDevData(task)) || (isTest && hasValidTestData(task))
  }
  return false
}

/** 有效 Bug 数：Bug 表已加载时只计未解决（openBugs），否则用主表 bugCount */
function getEffectiveBugs(task: ProcessedTask, hasBugData: boolean): number {
  return hasBugData && task.quality.fromBugCSV ? task.quality.openBugs : task.quality.bugCount
}

interface FilterContext {
  week?: string
  month?: string
}

/**
 * 重新计算人员统计（不含系数）
 * Bug 表加载时：totalBugs 优先用 personOpenBugs（按 Bug 表 测试/开发 归属的未解决数）
 */
function recomputePersonFromTasks(
  name: string,
  personTasks: ProcessedTask[],
  _filter: FilterContext | undefined,
  hasBugData: boolean,
  personOpenBugs: Record<string, number>
): Person {
  const roles = new Set<'dev' | 'test'>()
  const skills: Record<string, number> = {}
  const teams = new Set<string>()
  let totalEffort = 0
  const byRole: Record<string, number> = {}
  const byWeek: Record<string, number> = {}

  personTasks.forEach(task => {
    if (task.devPeople.includes(name)) roles.add('dev')
    if (task.testPeople.includes(name)) roles.add('test')
    const personEffort = getEffortForPerson(task, name)
    if (personEffort > 0) {
      totalEffort += personEffort
      Object.entries(task.effort).forEach(([role, hours]) => {
        if (hours > 0 && role !== 'total') {
          skills[role] = (skills[role] || 0) + hours
          byRole[role] = (byRole[role] || 0) + personEffort
        }
      })
      if (task.week) byWeek[task.week] = (byWeek[task.week] || 0) + personEffort
    }
    if (task.team) teams.add(task.team)
  })

  const validDelivery = personTasks.filter(t => t.metrics.deliveryTime > 0)
  return {
    name,
    tasks: personTasks,
    roles,
    workload: {
      total: totalEffort,
      byRole,
      byWeek,
      utilization: 0,
    },
    stats: {
      totalTasks: personTasks.length,
      completedTasks: personTasks.filter(t => t.status === '已主网' || t.status === '已验收').length,
      inProgressTasks: personTasks.filter(t => t.status === '研发中' || t.status === '测试中').length,
      totalBugs: hasBugData && personOpenBugs[name] !== undefined
        ? personOpenBugs[name] ?? 0
        : personTasks.reduce((sum, t) => sum + getEffectiveBugs(t, hasBugData), 0),
      averageDeliveryTime: validDelivery.length > 0
        ? validDelivery.reduce((s, t) => s + t.metrics.deliveryTime, 0) / validDelivery.length
        : 0,
      averageEfficiency: 0,
    },
    skills,
    teams: Array.from(teams),
    loadStatus: 'normal',
  }
}

/**
 * 筛选数据的Hook
 */
export function useFilteredData() {
  const data = useDataStore(state => state.data)
  const filters = useDataStore(state => state.filters)
  
  const filteredTasks = useMemo(() => {
    if (!data) return []
    
    return data.tasks.filter(task => {
      // 数据清洗：过滤已上线、已取消
      if (task.status === '已主网' || task.statusRaw === '已上线' || task.statusRaw === '已取消') {
        return false
      }
      // 搜索
      if (filters.search && !SearchUtils.searchTask(task, filters.search)) {
        return false
      }
      
      // 人员筛选
      if (filters.person) {
        if (!task.allPeople.includes(filters.person)) {
          return false
        }
      }
      
      // 团队筛选
      if (filters.team && !task.team.split(/[,，]/).map(t => t.trim()).includes(filters.team)) {
        return false
      }
      
      // 项目筛选
      if (filters.project && task.projectId !== filters.project) {
        return false
      }
      
      // 状态筛选
      if (filters.status && task.status !== filters.status) {
        return false
      }
      
      // 周筛选：按 开发开始/完成、测试开始/完成 判断
      if (filters.week) {
        if (filters.week === '本周') {
          if (!isTaskInThisWeek(task)) return false
        } else if (filters.week === '上周') {
          if (!isTaskInLastWeek(task)) return false
        } else {
          if (task.week !== filters.week) return false
        }
      }
      
      // 月份/上下两周筛选
      if (filters.month) {
        if (filters.month === 'twoweeks') {
          if (!isTaskInTwoWeeksRange(task)) return false
        } else if (!isTaskInMonthForFilter(task, filters.month)) {
          return false
        }
      }
      
      // Bug筛选
      if (filters.hasBugs && task.quality.bugCount === 0) {
        return false
      }
      
      // 阻塞筛选
      if (filters.isBlocked && !task.computed.isBlocked) {
        return false
      }
      
      // 延期筛选
      if (filters.isDelayed && !task.computed.isDelayed) {
        return false
      }
      
      return true
    })
  }, [data, filters])
  
  const filteredProjects = useMemo(() => {
    if (!data) return []
    
    // 返回包含筛选任务的项目
    return data.projects
      .map(project => ({
        ...project,
        tasks: filteredTasks.filter(t => t.projectId === project.id)
      }))
      .filter(project => project.tasks.length > 0)
  }, [data, filteredTasks])
  
  const hasBugData = useDataStore(state => state.hasBugData)
  const personOpenBugs = useDataStore(state => state.personOpenBugs)

  const filteredPeople = useMemo(() => {
    if (!data) return []
    
    const taskIds = new Set(filteredTasks.map(t => t.id))
    const filterCtx: FilterContext =
      filters.month === 'twoweeks'
        ? { week: 'twoweeks' }  // 上下两周用 week 传参，方便 isTaskInPeriodForPerson 复用
        : filters.month
        ? { month: filters.month }
        : filters.week
        ? { week: filters.week }
        : {}
    
    return data.people
      .filter(person => !STAT_EXCLUDE_PEOPLE.has(person.name))
      .map(person => {
        const filteredPersonTasks = person.tasks.filter(t => taskIds.has(t.id))
        if (filteredPersonTasks.length === 0) return null
        return recomputePersonFromTasks(person.name, filteredPersonTasks, filterCtx, hasBugData, personOpenBugs)
      })
      .filter((p): p is Person => p !== null)
  }, [data, filteredTasks, filters.week, filters.month, hasBugData, personOpenBugs])
  
  return {
    tasks: filteredTasks,
    projects: filteredProjects,
    people: filteredPeople
  }
}
