'use client'

import React from 'react'
import { useDataStore } from '@/lib/hooks'
import { STAT_EXCLUDE_PEOPLE } from '@/lib/constants'
import { LayoutDashboard, GanttChart, Users, Bug, TrendingUp } from 'lucide-react'
import { ViewType } from '@/types'
import { cn } from '@/lib/utils'

const views: Array<{ id: ViewType; label: string; icon: React.ElementType }> = [
  { id: 'dashboard', label: '仪表盘',  icon: LayoutDashboard },
  { id: 'gantt',     label: '甘特图',  icon: GanttChart },
  { id: 'people',    label: '人员',    icon: Users },
  // { id: 'quality',   label: '质量',    icon: Bug },      // 暂隐
  // { id: 'analytics', label: '时间分析', icon: TrendingUp }, // 暂隐
]

export function Navigation() {
  const currentView = useDataStore(state => state.currentView)
  const setCurrentView = useDataStore(state => state.setCurrentView)
  const data = useDataStore(state => state.data)

  return (
    <div className="flex items-center justify-between">
      {/* Tab 导航 */}
      <nav className="flex items-center gap-0 -mb-px">
        {views.map(({ id, label, icon: Icon }) => {
          const active = currentView === id
          return (
            <button
              key={id}
              onClick={() => setCurrentView(id)}
              className={cn(
                'flex items-center gap-1.5 px-3 h-14 text-sm border-b-2 transition-colors whitespace-nowrap',
                active
                  ? 'border-foreground text-foreground font-medium'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-4 h-4" strokeWidth={1.75} />
              {label}
            </button>
          )
        })}
      </nav>

      {/* 数据摘要 */}
      {data && (
        <div className="hidden md:flex items-center gap-3 text-xs text-muted-foreground">
          <span>{data.tasks.length} 任务</span>
          <span className="text-border">·</span>
          <span>{data.projects.length} 项目</span>
          <span className="text-border">·</span>
          <span>{data.people.filter(p => !STAT_EXCLUDE_PEOPLE.has(p.name)).length} 人员</span>
          {data.risks.length > 0 && (
            <>
              <span className="text-border">·</span>
              <span className="text-destructive font-medium">{data.risks.length} 风险</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}
