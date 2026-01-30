'use client'

import { useMemo } from 'react'
import { Search, Users, Briefcase, RotateCcw, Calendar } from 'lucide-react'
import { TaskData, FilterState } from '@/types'

interface FilterBarProps {
  data: TaskData[]
  filters: FilterState
  onFilterChange: (filters: FilterState) => void
  onReset: () => void
}

export default function FilterBar({ data, filters, onFilterChange, onReset }: FilterBarProps) {
  const people = useMemo(() => {
    const peopleSet = new Set<string>()
    data.forEach(task => {
      if (task['开发负责人']) {
        task['开发负责人'].split(',').forEach(p => peopleSet.add(p.trim()))
      }
      if (task['测试负责人']) {
        task['测试负责人'].split(',').forEach(p => peopleSet.add(p.trim()))
      }
    })
    return Array.from(peopleSet).sort()
  }, [data])

  const stats = useMemo(() => {
    let totalTasks = 0
    let totalHours = 0
    let devCount = 0
    let testCount = 0

    data.forEach(task => {
      const week = task['周'] || ''
      if (!week.includes('本周') && !week.includes('下周')) return

      totalTasks++
      const roles = ['前端', 'APP', '后端', '风控', '大数据', 'UI', '测试', 'APP测试']
      roles.forEach(role => {
        totalHours += parseFloat(task[role]) || 0
      })

      const status = task['状态'] || ''
      if (status.includes('测试') || status.includes('提测')) {
        testCount++
      } else if (!status.includes('完成') && !status.includes('主网')) {
        devCount++
      }
    })

    return { totalTasks, totalHours, devCount, testCount }
  }, [data])

  return (
    <div className="space-y-4">
      {/* 统计卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass rounded-2xl p-3.5 apple-shadow hover:apple-shadow-lg transition-shadow">
          <div className="text-xs text-apple-gray-600 mb-0.5">总任务</div>
          <div className="text-2xl sm:text-3xl font-semibold text-apple-gray-900">{stats.totalTasks}</div>
        </div>
        <div className="glass rounded-2xl p-3.5 apple-shadow hover:apple-shadow-lg transition-shadow">
          <div className="text-xs text-apple-gray-600 mb-0.5">总工时</div>
          <div className="text-2xl sm:text-3xl font-semibold text-apple-gray-900">{stats.totalHours.toFixed(1)}</div>
          <div className="text-xs text-apple-gray-500 mt-0.5">天</div>
        </div>
        <div className="glass rounded-2xl p-3.5 apple-shadow hover:apple-shadow-lg transition-shadow">
          <div className="text-xs text-apple-gray-600 mb-0.5">开发中</div>
          <div className="text-2xl sm:text-3xl font-semibold text-apple-blue">{stats.devCount}</div>
        </div>
        <div className="glass rounded-2xl p-3.5 apple-shadow hover:apple-shadow-lg transition-shadow">
          <div className="text-xs text-apple-gray-600 mb-0.5">测试中</div>
          <div className="text-2xl sm:text-3xl font-semibold text-green-500">{stats.testCount}</div>
        </div>
      </div>

      {/* 筛选栏 */}
      <div className="glass rounded-2xl p-5 apple-shadow">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* 搜索 */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-apple-gray-400" strokeWidth={2} />
              <input
                type="text"
                placeholder="搜索任务、人员、项目..."
                value={filters.search}
                onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
                className="w-full pl-12 pr-4 py-3 bg-apple-gray-50 border border-apple-gray-200 rounded-xl text-apple-gray-900 placeholder-apple-gray-400 focus:outline-none focus:ring-2 focus:ring-apple-blue focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* 人员筛选 */}
          <div className="w-full lg:w-64">
            <div className="relative">
              <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-apple-gray-400 pointer-events-none" strokeWidth={2} />
              <select
                value={filters.person}
                onChange={(e) => onFilterChange({ ...filters, person: e.target.value })}
                className="w-full pl-12 pr-10 py-3 bg-apple-gray-50 border border-apple-gray-200 rounded-xl text-apple-gray-900 focus:outline-none focus:ring-2 focus:ring-apple-blue focus:border-transparent transition-all appearance-none cursor-pointer truncate"
                title={filters.person || "全部人员"}
              >
                <option value="">全部人员</option>
                {people.map(person => (
                  <option key={person} value={person} title={person}>
                    {person.length > 20 ? person.substring(0, 20) + '...' : person}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-apple-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 角色筛选 */}
          <div className="w-full lg:w-48">
            <div className="relative">
              <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-apple-gray-400 pointer-events-none" strokeWidth={2} />
              <select
                value={filters.role}
                onChange={(e) => onFilterChange({ ...filters, role: e.target.value as FilterState['role'] })}
                className="w-full pl-12 pr-10 py-3 bg-apple-gray-50 border border-apple-gray-200 rounded-xl text-apple-gray-900 focus:outline-none focus:ring-2 focus:ring-apple-blue focus:border-transparent transition-all appearance-none cursor-pointer"
              >
                <option value="all">全部角色</option>
                <option value="开发负责人">开发负责人</option>
                <option value="测试负责人">测试负责人</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-apple-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 时间范围筛选 */}
          <div className="w-full lg:w-44">
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-apple-gray-400 pointer-events-none" strokeWidth={2} />
              <select
                value={filters.timeRange}
                onChange={(e) => onFilterChange({ ...filters, timeRange: e.target.value as FilterState['timeRange'] })}
                className="w-full pl-12 pr-10 py-3 bg-apple-gray-50 border border-apple-gray-200 rounded-xl text-apple-gray-900 focus:outline-none focus:ring-2 focus:ring-apple-blue focus:border-transparent transition-all appearance-none cursor-pointer"
              >
                <option value="7days">本周（7天）</option>
                <option value="21days">21天</option>
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-apple-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* 周末过滤开关 */}
          <div className="w-full lg:w-auto">
            <button
              onClick={() => onFilterChange({ ...filters, filterWeekend: !filters.filterWeekend })}
              className={`
                w-full lg:w-auto px-5 py-3 rounded-xl font-medium transition-all flex items-center justify-center space-x-2
                ${filters.filterWeekend 
                  ? 'bg-apple-blue text-white shadow-md hover:shadow-lg' 
                  : 'bg-apple-gray-100 text-apple-gray-700 hover:bg-apple-gray-200'
                }
              `}
            >
              <Calendar className="w-5 h-5" strokeWidth={2} />
              <span className="whitespace-nowrap">
                {filters.filterWeekend ? '仅工作日' : '含周末'}
              </span>
            </button>
          </div>

          {/* 重置按钮 */}
          <button
            onClick={onReset}
            className="px-6 py-3 bg-apple-gray-100 hover:bg-apple-gray-200 text-apple-gray-700 rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
          >
            <RotateCcw className="w-5 h-5" strokeWidth={2} />
            <span className="hidden sm:inline">重新上传</span>
          </button>
        </div>
      </div>
    </div>
  )
}
