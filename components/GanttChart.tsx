'use client'

import { useMemo, useState } from 'react'
import { TaskData, WorkDay, TaskRange, TaskGroup } from '@/types'
import { Clock, User, ChevronDown, ChevronRight, FolderOpen, FileText } from 'lucide-react'
import RichTooltip from './RichTooltip'

interface GanttChartProps {
  data: TaskData[]
  timeRange?: '7days' | '21days'
  filterWeekend?: boolean
}

const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

// 统一配色方案 - 简洁明了
const taskColors = {
  dev: 'from-blue-500 to-indigo-600',      // 开发阶段 - 蓝色
  test: 'from-yellow-400 to-amber-500',    // 测试阶段 - 黄色
  complete: 'from-green-500 to-emerald-600', // 已完成 - 绿色
  info: 'from-apple-gray-700 to-apple-gray-800' // 任务信息 - 深灰
}

// 为人员生成颜色（基于名字的 hash）
function getPersonColor(name: string): string {
  if (!name) return 'bg-gray-500'
  
  const colors = [
    'bg-blue-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-teal-500',
    'bg-cyan-500',
    'bg-indigo-500',
  ]
  
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  return colors[Math.abs(hash) % colors.length]
}

// 获取人员首字母
function getPersonInitial(name: string): string {
  if (!name) return '?'
  const names = name.split(',')[0].trim().split('.')
  return names[0].charAt(0).toUpperCase()
}

function getWorkdays(range: '7days' | '21days', filterWeekend: boolean): WorkDay[] {
  const today = new Date()
  const workdays: WorkDay[] = []
  
  const days = range === '7days' ? 7 : 21
  
  if (range === '7days') {
    // 本周7天（从周一开始）
    const day = today.getDay()
    const diff = today.getDate() - day + (day === 0 ? -6 : 1)
    const monday = new Date(today.setDate(diff))
    
    for (let i = 0; i < days; i++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      const dayOfWeek = date.getDay()
      
      // 如果过滤周末，跳过周六周日
      if (filterWeekend && (dayOfWeek === 0 || dayOfWeek === 6)) {
        continue
      }
      
      workdays.push({
        date: date,
        isNextWeek: i >= 7
      })
    }
  } else {
    // 21天（从今天开始）
    const startDate = new Date(today)
    
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate)
      date.setDate(startDate.getDate() + i)
      const dayOfWeek = date.getDay()
      
      // 如果过滤周末，跳过周六周日
      if (filterWeekend && (dayOfWeek === 0 || dayOfWeek === 6)) {
        continue
      }
      
      workdays.push({
        date: date,
        isNextWeek: i >= 7
      })
    }
  }
  
  return workdays
}

function parseDate(dateStr?: string): Date | null {
  if (!dateStr) return null
  try {
    const parts = dateStr.split('/')
    if (parts.length === 3) {
      return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]))
    }
  } catch (e) {
    return null
  }
  return null
}

function isSameDay(date1: Date | null, date2: Date | null): boolean {
  if (!date1 || !date2) return false
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate()
}

function calculateTaskHours(task: TaskData): number {
  const roles = ['前端', 'APP', '后端', '风控', '大数据', 'UI', '测试', 'APP测试']
  return roles.reduce((total, role) => total + (parseFloat(task[role]) || 0), 0)
}

function calculateDateRange(
  startDate: Date,
  endDate: Date,
  workdays: WorkDay[],
  type: 'dev' | 'test' | 'complete',
  label: string
): TaskRange | null {
  let startIndex = -1
  let endIndex = -1
  
  // 只比较年月日，忽略时分秒
  const startOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
  const endOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
  
  for (let i = 0; i < workdays.length; i++) {
    const date = workdays[i].date
    const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    
    // 找到第一个 >= 开始日期的索引
    if (startIndex === -1 && dateOnly >= startOnly) {
      startIndex = i
    }
    
    // 找到最后一个 <= 结束日期的索引（包含结束日期）
    if (dateOnly <= endOnly) {
      endIndex = i
    }
  }
  
  if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) {
    return null
  }
  
  return {
    start: startIndex,
    span: endIndex - startIndex + 1,
    type,
    label
  }
}

function getTaskTimeRange(task: TaskData, workdays: WorkDay[], taskName: string): TaskRange[] {
  const devStart = parseDate(task['开发开始'])
  const devEnd = parseDate(task['开发完成'])
  const testStart = parseDate(task['提测时间']) || parseDate(task['测试开始'])
  const testEnd = parseDate(task['测试完成'])
  
  const ranges: TaskRange[] = []
  
  if (devStart && devEnd) {
    const range = calculateDateRange(devStart, devEnd, workdays, 'dev', `${taskName} - 开发`)
    if (range) ranges.push(range)
  }
  
  if (testStart && testEnd) {
    const range = calculateDateRange(testStart, testEnd, workdays, 'test', `${taskName} - 测试`)
    if (range) ranges.push(range)
  }
  
  if (testEnd) {
    for (let i = 0; i < workdays.length; i++) {
      if (isSameDay(workdays[i].date, testEnd)) {
        ranges.push({
          start: i,
          span: 1,
          type: 'complete',
          label: `${taskName} ✓`
        })
        break
      }
    }
  }
  
  return ranges
}

export default function GanttChart({ data, timeRange = '7days', filterWeekend = false }: GanttChartProps) {
  const workdays = useMemo(() => getWorkdays(timeRange, filterWeekend), [timeRange, filterWeekend])
  const today = new Date()
  
  // 按所属业务需求分组
  const taskGroups = useMemo(() => {
    const groupMap = new Map<string, TaskData[]>()
    const ungrouped: TaskData[] = []
    
    data.forEach(task => {
      const groupName = task['所属业务需求']
      if (groupName && groupName.trim()) {
        if (!groupMap.has(groupName)) {
          groupMap.set(groupName, [])
        }
        groupMap.get(groupName)!.push(task)
      } else {
        ungrouped.push(task)
      }
    })
    
    const groups: TaskGroup[] = Array.from(groupMap.entries()).map(([name, tasks]) => {
      const totalHours = tasks.reduce((sum, task) => sum + calculateTaskHours(task), 0)
      
      // 计算最早开始和最晚结束时间
      let earliestStart: Date | undefined
      let latestEnd: Date | undefined
      
      tasks.forEach(task => {
        const devStart = parseDate(task['开发开始'])
        const testEnd = parseDate(task['测试完成'])
        
        if (devStart && (!earliestStart || devStart < earliestStart)) {
          earliestStart = devStart
        }
        if (testEnd && (!latestEnd || testEnd > latestEnd)) {
          latestEnd = testEnd
        }
      })
      
      return {
        name,
        tasks,
        isExpanded: true,
        totalHours,
        earliestStart,
        latestEnd
      }
    })
    
    // 如果有未分组的任务，添加到独立的组
    if (ungrouped.length > 0) {
      groups.push({
        name: '其他任务',
        tasks: ungrouped,
        isExpanded: true,
        totalHours: ungrouped.reduce((sum, task) => sum + calculateTaskHours(task), 0),
        earliestStart: undefined,
        latestEnd: undefined
      })
    }
    
    return groups
  }, [data])
  
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(
    new Set(taskGroups.map(g => g.name))
  )
  
  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      if (next.has(groupName)) {
        next.delete(groupName)
      } else {
        next.add(groupName)
      }
      return next
    })
  }

  const tasksWithRanges = useMemo(() => {
    return data.map((task) => ({
      task,
      ranges: getTaskTimeRange(task, workdays, task['需求'] || '未命名任务')
    }))
  }, [data, workdays])

  if (data.length === 0) {
    return (
      <div className="glass rounded-3xl p-12 text-center apple-shadow">
        <div className="text-apple-gray-400 text-lg">
          暂无符合条件的任务数据
        </div>
      </div>
    )
  }

  return (
    <div className="glass rounded-3xl p-6 apple-shadow">
      <div className="overflow-x-auto scrollbar-hide">
        <div style={{ minWidth: timeRange === '21days' ? '1600px' : '1200px', maxWidth: '100%' }}>
          {/* 头部 - 简洁紧凑 */}
          <div className="grid gap-0.5 mb-2 relative z-0" style={{ gridTemplateColumns: `240px repeat(${workdays.length}, 1fr)` }}>
            <div className="bg-gradient-to-br from-apple-gray-800 to-apple-gray-900 text-white rounded-lg p-2.5 flex items-center justify-center font-semibold text-sm">
              任务信息
            </div>
            {workdays.map((item, index) => {
              const date = item.date
              const isToday = isSameDay(date, today)
              
              const dayOfWeek = date.getDay()
              const isReleaseDay = dayOfWeek === 2 || dayOfWeek === 4 // 周二或周四
              
              return (
                <div
                  key={index}
                  className={`
                    rounded-lg p-1.5 text-center transition-all relative
                    ${isToday 
                      ? 'bg-gradient-to-br from-apple-blue to-blue-600 text-white apple-shadow' 
                      : item.isNextWeek
                      ? 'bg-gradient-to-br from-apple-gray-400 to-apple-gray-500 text-white'
                      : 'bg-gradient-to-br from-apple-gray-700 to-apple-gray-800 text-white'
                    }
                  `}
                >
                  {/* 发布日红点标记 */}
                  {isReleaseDay && !isToday && (
                    <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full shadow-sm"></div>
                  )}
                  <div className="text-[10px] opacity-80">{dayNames[date.getDay()]}</div>
                  <div className="text-lg font-bold leading-tight">{date.getDate()}</div>
                  <div className="text-[9px] opacity-70">{date.getMonth() + 1}月</div>
                </div>
              )
            })}
          </div>

          {/* 任务行 - 两级结构 */}
          <div className="space-y-0.5 relative z-10">
            {taskGroups.map((group, groupIndex) => {
              const isExpanded = expandedGroups.has(group.name)
              
              return (
                <div key={groupIndex} className="space-y-0.5">
                  {/* 任务组行 */}
                  <div
                    className="grid gap-0.5"
                    style={{ gridTemplateColumns: `240px repeat(${workdays.length}, 1fr)` }}
                  >
                    {/* 任务组信息 */}
                    <div 
                      className="bg-gradient-to-br from-indigo-600 to-blue-700 text-white rounded-lg p-2.5 flex items-center apple-shadow cursor-pointer hover:scale-[1.01] hover:shadow-lg transition-all group custom-tooltip tooltip-group"
                      onClick={() => toggleGroup(group.name)}
                      data-tooltip={`📁 ${group.name}\n📊 ${group.tasks.length} 个子任务 · ⏱️ ${group.totalHours.toFixed(1)}天\n👥 参与人员: ${Array.from(new Set(group.tasks.map(t => [t['开发负责人'], t['测试负责人']]).flat().filter(Boolean).map(p => p?.split(',')[0].trim()))).join(' · ')}`}
                    >
                      <div className="flex-1 flex items-center space-x-2 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 flex-shrink-0 opacity-90" strokeWidth={2.5} />
                        ) : (
                          <ChevronRight className="w-4 h-4 flex-shrink-0 opacity-90" strokeWidth={2.5} />
                        )}
                        <FolderOpen className="w-4 h-4 flex-shrink-0 opacity-90" strokeWidth={2} />
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm mb-0.5 truncate">
                            {group.name}
                          </div>
                          <div className="flex items-center text-[11px] opacity-90 space-x-2">
                            <span className="whitespace-nowrap">{group.tasks.length}项</span>
                            <div className="flex items-center space-x-0.5">
                              <Clock className="w-3 h-3" strokeWidth={2} />
                              <span className="whitespace-nowrap">{group.totalHours.toFixed(1)}天</span>
                            </div>
                          </div>
                        </div>
                        {/* 任务组相关人员头像 */}
                        <div className="flex -space-x-1 flex-shrink-0">
                          {Array.from(new Set(
                            group.tasks
                              .map(t => [t['开发负责人'], t['测试负责人']])
                              .flat()
                              .filter(Boolean)
                              .map(p => p?.split(',')[0].trim())
                          )).slice(0, 3).map((person, idx) => (
                            <div
                              key={idx}
                              className={`w-5 h-5 rounded-full ${getPersonColor(person || '')} flex items-center justify-center text-white text-[9px] font-bold shadow-sm border border-white/20`}
                              title={person}
                            >
                              {getPersonInitial(person || '')}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 任务组时间线 - 显示整体时间范围 */}
                    {(() => {
                      // 计算任务组的整体时间范围
                      let groupStartIndex = -1
                      let groupEndIndex = -1
                      
                      if (group.earliestStart && group.latestEnd) {
                        for (let i = 0; i < workdays.length; i++) {
                          const date = workdays[i].date
                          const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
                          const startOnly = new Date(group.earliestStart.getFullYear(), group.earliestStart.getMonth(), group.earliestStart.getDate())
                          const endOnly = new Date(group.latestEnd.getFullYear(), group.latestEnd.getMonth(), group.latestEnd.getDate())
                          
                          if (groupStartIndex === -1 && dateOnly >= startOnly) {
                            groupStartIndex = i
                          }
                          
                          if (dateOnly <= endOnly) {
                            groupEndIndex = i
                          }
                        }
                      }
                      
                      const groupSpan = groupEndIndex >= 0 && groupStartIndex >= 0 ? groupEndIndex - groupStartIndex + 1 : 0
                      
                      return Array.from({ length: workdays.length }).map((_, cellIndex) => (
                        <div key={cellIndex} className="bg-gray-100/80 rounded-lg relative min-h-[50px]">
                          {groupStartIndex !== -1 && cellIndex === groupStartIndex && (
                            <div
                              className="absolute inset-y-2 left-0 flex items-center z-10"
                              style={{ width: `${groupSpan * 100 + (groupSpan - 1) * 0.05}%` }}
                            >
                              <div
                                className="w-full h-full bg-gradient-to-r from-indigo-400/40 to-blue-500/40 rounded-lg border-2 border-indigo-400/60 backdrop-blur-sm flex items-center justify-center"
                                title={`${group.name}\n时间跨度: ${group.earliestStart?.toLocaleDateString('zh-CN')} - ${group.latestEnd?.toLocaleDateString('zh-CN')}`}
                              >
                                <span className="text-indigo-700 text-xs font-semibold opacity-80">
                                  {group.tasks.length}个任务
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    })()}
                  </div>

                  {/* 子任务行 - 只在展开时显示 */}
                  {isExpanded && group.tasks.map((task, taskIndex) => {
                    const taskName = task['需求'] || '未命名任务'
                    const person = task['开发负责人'] || task['测试负责人'] || '未分配'
                    const hours = calculateTaskHours(task)
                    const ranges = getTaskTimeRange(task, workdays, taskName)

                    return (
                      <div
                        key={taskIndex}
                        className="grid gap-0.5"
                        style={{ gridTemplateColumns: `240px repeat(${workdays.length}, 1fr)` }}
                      >
                        {/* 子任务信息 - 带富文本 tooltip */}
                        <RichTooltip
                          taskName={taskName}
                          persons={[task['开发负责人'], task['测试负责人']].filter(Boolean)}
                          hours={hours}
                          position="top"
                        >
                          <div className={`bg-gradient-to-br ${taskColors.info} text-white rounded-lg p-2 flex items-center apple-shadow ml-3 group relative`}>
                            <div className="flex-1 flex items-center space-x-2 min-w-0">
                              <div className="w-5 flex-shrink-0 flex items-center justify-center">
                                <div className="w-0.5 h-5 bg-white/30 rounded-full"></div>
                              </div>
                              <FileText className="w-3 h-3 flex-shrink-0 opacity-60" strokeWidth={2} />
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-xs truncate">
                                  {taskName}
                                </div>
                              </div>
                              <div className="flex items-center space-x-0.5 text-[10px] opacity-80 flex-shrink-0">
                                <Clock className="w-2.5 h-2.5" strokeWidth={2} />
                                <span className="whitespace-nowrap">{hours.toFixed(1)}天</span>
                              </div>
                            </div>
                          </div>
                        </RichTooltip>

                        {/* 甘特图单元格 - 子任务更矮 */}
                        {Array.from({ length: workdays.length }).map((_, cellIndex) => (
                          <div key={cellIndex} className="bg-gray-50 rounded-lg relative min-h-[40px]">
                            {ranges.map((range, rangeIndex) => {
                              if (range.start !== cellIndex) return null

                              // 根据阶段类型使用统一配色
                              const barColor = 
                                range.type === 'complete' ? taskColors.complete :
                                range.type === 'test' ? taskColors.test :
                                taskColors.dev

                              const width = range.span * 100 + (range.span - 1) * 0.05
                              
                              return (
                                <div
                                  key={rangeIndex}
                                  className="absolute inset-y-2 left-0 flex items-center z-20"
                                  style={{ width: `${width}%` }}
                                >
                                  <div
                                    className={`
                                      w-full h-full bg-gradient-to-r ${barColor} 
                                      rounded-md apple-shadow
                                      flex items-center px-2
                                      text-white text-[11px] font-medium
                                      hover:scale-105 transition-transform cursor-pointer
                                      overflow-hidden
                                      custom-tooltip tooltip-bar
                                    `}
                                    data-tooltip={range.label}
                                  >
                                    <span className="truncate">{range.label}</span>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        ))}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 图例 */}
      <div className="mt-6 pt-6 border-t border-apple-gray-200 flex items-center justify-center space-x-8">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-4 rounded bg-gradient-to-r from-blue-500 to-indigo-600"></div>
          <span className="text-sm text-apple-gray-700">开发阶段</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-8 h-4 rounded bg-gradient-to-r from-yellow-400 to-amber-500"></div>
          <span className="text-sm text-apple-gray-700">测试阶段</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-8 h-4 rounded bg-gradient-to-r from-green-500 to-emerald-600"></div>
          <span className="text-sm text-apple-gray-700">已完成</span>
        </div>
      </div>
    </div>
  )
}
