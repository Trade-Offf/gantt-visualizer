'use client'

import { useMemo } from 'react'
import { Search, Users, RotateCcw, Bug, AlertTriangle, Clock } from 'lucide-react'
import { useDataStore } from '@/lib/hooks'
import {
  Input, Button, Badge,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Separator,
} from '@/components/ui'
import { cn } from '@/lib/utils'

interface FilterBarProps {
  onReset: () => void
}

type TimeRange = '全部' | '本周' | '上下两周'

export function FilterBar({ onReset }: FilterBarProps) {
  const data       = useDataStore(state => state.data)
  const filters    = useDataStore(state => state.filters)
  const setFilters = useDataStore(state => state.setFilters)
  const resetFilters = useDataStore(state => state.resetFilters)

  /* 下拉选项 */
  const options = useMemo(() => {
    if (!data) return { people: [], teams: [], statuses: [] }

    const peopleSet = new Set<string>()
    const teamSet   = new Set<string>()
    const statusSet = new Set<string>()

    data.tasks.forEach(task => {
      task.allPeople.forEach(p => peopleSet.add(p))
      if (task.team)   task.team.split(/[,，]/).map(t => t.trim()).filter(Boolean).forEach(t => teamSet.add(t))
      if (task.status) statusSet.add(task.status)
    })

    return {
      people:   Array.from(peopleSet).sort(),
      teams:    Array.from(teamSet).sort(),
      statuses: Array.from(statusSet),
    }
  }, [data])

  /* 当前时间段状态（上下两周 = 今天±15天） */
  const currentTimeRange: TimeRange =
    filters.week  === '本周'         ? '本周' :
    filters.month === 'twoweeks'     ? '上下两周' : '全部'

  const setTimeRange = (range: TimeRange) => {
    if (range === '本周')      setFilters({ week: '本周', month: '' })
    else if (range === '上下两周') setFilters({ week: '', month: 'twoweeks' })
    else                       setFilters({ week: '', month: '' })
  }

  /* 活跃筛选数 */
  const activeCount = [
    filters.search, filters.person, filters.team, filters.status,
    filters.week, filters.month,
    filters.hasBugs, filters.isBlocked, filters.isDelayed,
  ].filter(Boolean).length

  const handleReset = () => { resetFilters(); onReset() }

  const toggleChips = [
    { key: 'hasBugs'    as const, icon: Bug,           label: '有 Bug',  activeClass: 'bg-red-500 text-white' },
    { key: 'isBlocked'  as const, icon: AlertTriangle, label: '阻塞中',  activeClass: 'bg-orange-500 text-white' },
    { key: 'isDelayed'  as const, icon: Clock,         label: '已延期',  activeClass: 'bg-amber-500 text-white' },
  ]

  return (
    <div className="bg-white/80 backdrop-blur-xl border border-border rounded-xl p-3 shadow-sm space-y-2.5">

      {/* 行 1：搜索 + 维度下拉 */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="搜索任务、人员、项目…"
            value={filters.search}
            onChange={e => setFilters({ search: e.target.value })}
            className="pl-9 h-9 bg-muted/40 border-transparent focus-visible:border-ring focus-visible:bg-background"
          />
        </div>

        <Select value={filters.person || '__all__'} onValueChange={v => setFilters({ person: v === '__all__' ? '' : v })}>
          <SelectTrigger className="w-[130px] h-9 bg-muted/40 border-transparent">
            <Users className="w-3.5 h-3.5 text-muted-foreground mr-1 shrink-0" />
            <SelectValue placeholder="全部人员" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部人员</SelectItem>
            {options.people.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filters.team || '__all__'} onValueChange={v => setFilters({ team: v === '__all__' ? '' : v })}>
          <SelectTrigger className="w-[110px] h-9 bg-muted/40 border-transparent">
            <SelectValue placeholder="全部团队" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部团队</SelectItem>
            {options.teams.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filters.status || '__all__'} onValueChange={v => setFilters({ status: v === '__all__' ? '' : v })}>
          <SelectTrigger className="w-[110px] h-9 bg-muted/40 border-transparent">
            <SelectValue placeholder="全部状态" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">全部状态</SelectItem>
            {options.statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* 行 2：时间段 + 快捷标签 + 重置 */}
      <div className="flex flex-wrap gap-2 items-center">

        {/* 时间段三段按钮 */}
        <div className="inline-flex items-center bg-muted/60 rounded-lg p-0.5 gap-0.5">
          {(['全部', '本周', '上下两周'] as TimeRange[]).map(opt => (
            <button
              key={opt}
              onClick={() => setTimeRange(opt)}
              className={cn(
                'px-3 h-7 rounded-md text-xs font-medium transition-all',
                currentTimeRange === opt
                  ? 'bg-white text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {opt}
            </button>
          ))}
        </div>

        <Separator orientation="vertical" className="h-5" />

        {/* 快捷 toggle */}
        {toggleChips.map(({ key, icon: Icon, label, activeClass }) => (
          <button
            key={key}
            onClick={() => setFilters({ [key]: !filters[key] })}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium transition-all',
              filters[key]
                ? activeClass
                : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}

        <div className="flex-1" />

        {activeCount > 0 && (
          <Badge variant="secondary" className="text-xs text-blue-600 bg-blue-50">
            {activeCount} 个筛选条件
          </Badge>
        )}

        <Button variant="outline" size="sm" onClick={handleReset} className="h-8 text-xs gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          重新上传
        </Button>
      </div>
    </div>
  )
}
