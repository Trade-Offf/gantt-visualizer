'use client'

import React, { useState, useRef, useCallback, useEffect } from 'react'
import { Badge } from '@/components/ui'
import { useFilteredData, useDataStore } from '@/lib/hooks'
import { DateUtils, GanttUtils } from '@/lib/utils'
import { Bug, AlertTriangle, ChevronRight, ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import { ProcessedTask, Workday } from '@/types'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/* ─── 颜色配置（/80 透明度，同行重叠时可透见下方色条） ─── */
const STAGE: Record<string, { bg: string; text: string; label: string }> = {
  dev:        { bg: 'bg-blue-500/80',    text: 'text-white', label: '开发' },
  test:       { bg: 'bg-emerald-500/80', text: 'text-white', label: '测试' },
  acceptance: { bg: 'bg-violet-500/80',  text: 'text-white', label: '验收' },
  production: { bg: 'bg-slate-600/80',   text: 'text-white', label: '上线' },
}

/* ─── 工作日生成 ─── */
function buildWorkdays(start: Date, end: Date): Workday[] {
  const today = new Date()
  const days: Workday[] = []
  const cur = new Date(start); cur.setHours(0, 0, 0, 0)
  const endD = new Date(end);  endD.setHours(23, 59, 59, 999)
  while (cur <= endD) {
    const dow = cur.getDay()
    if (dow >= 1 && dow <= 5) {
      const d = new Date(cur)
      days.push({ date: d, dayOfWeek: dow, isToday: DateUtils.isSameDay(d, today), isWeekend: false, week: 'current', weekLabel: '' })
    }
    cur.setDate(cur.getDate() + 1)
  }
  return days
}

function inferWindow(tasks: ProcessedTask[]): { start: Date; end: Date } {
  const dates: Date[] = []
  tasks.forEach(t => {
    const tl = t.timeline
    ;[tl.devStart, tl.devEnd, tl.testStart, tl.testEnd, tl.testSubmit, tl.acceptance, tl.production]
      .forEach(d => { if (d) dates.push(d) })
  })
  if (!dates.length) {
    const today = new Date(); const dow = today.getDay()
    const mon = new Date(today); mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1))
    const fri = new Date(mon);  fri.setDate(mon.getDate() + 13)
    return { start: mon, end: fri }
  }
  const s = new Date(Math.min(...dates.map(d => d.getTime())))
  const e = new Date(Math.max(...dates.map(d => d.getTime())))
  s.setDate(s.getDate() - 3); e.setDate(e.getDate() + 3)
  return { start: s, end: e }
}

/* ─── 常量 ─── */
const COL_LEFT    = 260   // 左侧冻结列宽（px）
const MIN_COL_DAY = 52    // 每天最小列宽（px），不足时横向滚动
const BAR_H       = 22
const BAR_GAP     = 4
const ROW_PAD     = 8

/* ─── 基于当前可见任务实时计算健康度（分数 + 因子列表） ─── */
function computeProjectHealth(tasks: ProcessedTask[]): {
  score: number
  status: 'good' | 'warning' | 'critical'
  items: { label: string; value: string; status: 'good' | 'warning' | 'critical' }[]
} {
  const n        = tasks.length || 1
  const delayed  = tasks.filter(t => t.computed.isDelayed).length
  const blocked  = tasks.filter(t => t.computed.isBlocked).length
  const openBugs = tasks.reduce((s, t) => s + (t.quality.fromBugCSV ? (t.quality.openBugs ?? t.quality.bugCount) : t.quality.bugCount), 0)

  // 进度得分（权重 0.5）：每个延期任务 -15 分
  const scheduleScore = Math.max(0, 100 - delayed * 15)
  // 质量得分（权重 0.5）：每个 bug 按密度扣分
  const bugDensity    = openBugs / n
  const qualityScore  = Math.max(0, 100 - bugDensity * 20)

  const score  = Math.round(scheduleScore * 0.5 + qualityScore * 0.5)
  const status: 'good' | 'warning' | 'critical' =
    score >= 80 ? 'good' : score >= 60 ? 'warning' : 'critical'

  const items: { label: string; value: string; status: 'good' | 'warning' | 'critical' }[] = []

  items.push({
    label: '进度',
    value: delayed === 0 ? '按时' : `${delayed} 个延期`,
    status: delayed === 0 ? 'good' : delayed <= 1 ? 'warning' : 'critical',
  })

  if (blocked > 0) {
    items.push({ label: '阻塞', value: `${blocked} 个任务`, status: 'critical' })
  }

  items.push({
    label: '未解决 Bug',
    value: openBugs === 0 ? '无' : `${openBugs} 个`,
    status: openBugs === 0 ? 'good' : openBugs <= 5 ? 'warning' : 'critical',
  })

  return { score, status, items }
}

/* ─── 主组件 ─── */
export function EnhancedGantt() {
  const { tasks, projects } = useFilteredData()
  const data = useDataStore(state => state.data)
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  /* 容器宽度监听（用于动态计算列宽） */
  const outerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  useEffect(() => {
    const el = outerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      setContainerWidth(entries[0].contentRect.width)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /* 横向滚动同步：header ↔ body */
  const headerRef = useRef<HTMLDivElement>(null)
  const bodyRef   = useRef<HTMLDivElement>(null)
  const syncingRef = useRef(false)

  const onBodyScroll = useCallback(() => {
    if (syncingRef.current || !headerRef.current || !bodyRef.current) return
    syncingRef.current = true
    headerRef.current.scrollLeft = bodyRef.current.scrollLeft
    syncingRef.current = false
  }, [])
  const onHeaderScroll = useCallback(() => {
    if (syncingRef.current || !headerRef.current || !bodyRef.current) return
    syncingRef.current = true
    bodyRef.current.scrollLeft = headerRef.current.scrollLeft
    syncingRef.current = false
  }, [])

  const filters = useDataStore(state => state.filters)

  const workdays = React.useMemo(() => {
    if (!data) return []
    const today = new Date()

    // 本周：严格只显示本周一 ~ 周五
    if (filters.week === '本周') {
      const dow = today.getDay()
      const mon = new Date(today)
      mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1))
      mon.setHours(0, 0, 0, 0)
      const fri = new Date(mon)
      fri.setDate(mon.getDate() + 4)
      return buildWorkdays(mon, fri)
    }

    // 上下两周：今天 ±15 天
    if (filters.month === 'twoweeks') {
      const start = new Date(today)
      start.setDate(today.getDate() - 15)
      start.setHours(0, 0, 0, 0)
      const end = new Date(today)
      end.setDate(today.getDate() + 15)
      end.setHours(23, 59, 59, 999)
      return buildWorkdays(start, end)
    }
    // 月份：YYYY/MM
    if (filters.month) {
      const [year, month] = filters.month.split('/').map(Number)
      const start = new Date(year, month - 1, 1)
      const end   = new Date(year, month, 0)
      return buildWorkdays(start, end)
    }

    // 全部：从任务日期推断
    const { start, end } = inferWindow(tasks)
    return buildWorkdays(start, end)
  }, [tasks, data, filters.week, filters.month])

  /* 动态列宽：撑满容器，最小 MIN_COL_DAY */
  const colDay = React.useMemo(() => {
    if (!workdays.length || !containerWidth) return MIN_COL_DAY
    const available = containerWidth - COL_LEFT
    return Math.max(MIN_COL_DAY, available / workdays.length)
  }, [workdays.length, containerWidth])

  const projectGroups = React.useMemo(() =>
    projects.map(p => ({ project: p, tasks: tasks.filter(t => t.projectId === p.id) })),
    [projects, tasks]
  )

  const todayIdx = workdays.findIndex(d => d.isToday)
  const todayPct = todayIdx >= 0 ? ((todayIdx + 0.5) / workdays.length) * 100 : -1

  const allCollapsed = projectGroups.length > 0 && projectGroups.every(({ project }) => collapsed.has(project.id))

  const toggleCollapse = (id: string) =>
    setCollapsed(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })

  const toggleCollapseAll = () => {
    if (allCollapsed) {
      setCollapsed(new Set())
    } else {
      setCollapsed(new Set(projectGroups.map(({ project }) => project.id)))
    }
  }

  /* 用 CSS background-image 在整个内容区画连续竖线，解决行间 border-b 截断问题 */
  const gridBg = React.useMemo(() => {
    if (!workdays.length || !colDay) return 'none'
    const parts: string[] = []
    // 今日列高亮背景
    if (todayIdx >= 0) {
      const x = COL_LEFT + todayIdx * colDay
      parts.push(`linear-gradient(rgba(59,130,246,0.06) 0%,rgba(59,130,246,0.06) 100%) ${x}px 0/${colDay}px 100% no-repeat`)
    }
    // 列分隔竖线
    workdays.forEach((_, i) => {
      if (i < workdays.length - 1) {
        const x = COL_LEFT + (i + 1) * colDay - 0.5
        parts.push(`linear-gradient(rgba(0,0,0,0.18) 0%,rgba(0,0,0,0.18) 100%) ${x}px 0/1px 100% no-repeat`)
      }
    })
    // 今日竖线
    if (todayIdx >= 0) {
      const x = COL_LEFT + (todayIdx + 0.5) * colDay
      parts.push(`linear-gradient(rgba(59,130,246,0.5) 0%,rgba(59,130,246,0.5) 100%) ${x}px 0/1.5px 100% no-repeat`)
    }
    return parts.length ? parts.join(', ') : 'none'
  }, [workdays, colDay, todayIdx])

  if (!data) return <div className="py-16 text-center text-sm text-muted-foreground">请先上传 CSV 文件</div>
  if (!projectGroups.length) return <div className="py-16 text-center text-sm text-muted-foreground">当前筛选条件下暂无数据</div>

  const minW = COL_LEFT + workdays.length * colDay

  return (
    /*
     * 外层用 overflow: clip（非 hidden）避免创建新的 scroll container，
     * 保证内部 sticky 元素正确相对视口工作。
     */
    <div ref={outerRef} className="rounded-xl border border-border bg-white text-sm" style={{ overflow: 'clip' }}>

      {/* ── 表头（sticky 相对视口，overflow-x hidden 隐藏滚动条但通过 ref 同步） ── */}
      <div className="sticky z-20 border-b border-border bg-white" style={{ top: 56 }}>
        {/* overflow: hidden 隐藏滚动条，但 div 仍可通过 JS 横向滚动 */}
        <div ref={headerRef} onScroll={onHeaderScroll} style={{ overflowX: 'hidden' }}>
          <div className="flex" style={{ minWidth: minW }}>
            {/* 冻结左列 */}
            <div
              className="shrink-0 flex items-center justify-between px-3 py-2 border-r border-border bg-muted/40 sticky left-0 z-30"
              style={{ width: COL_LEFT }}
            >
              <span className="text-xs font-medium text-muted-foreground">任务 / 项目</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={toggleCollapseAll}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-border/60 hover:bg-black/5 hover:border-border transition-colors text-muted-foreground hover:text-foreground text-[10px] font-medium"
                  >
                    {allCollapsed
                      ? <ChevronsUpDown className="w-3 h-3" />
                      : <ChevronsDownUp className="w-3 h-3" />}
                    {allCollapsed ? '展开' : '收起'}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {allCollapsed ? '展开全部项目' : '折叠全部项目'}
                </TooltipContent>
              </Tooltip>
            </div>
            {/* 日期列 */}
            <div className="flex">
              {workdays.map((day, i) => (
                <div
                  key={i}
                  className={cn('flex-shrink-0 py-1.5 text-center border-r border-border last:border-r-0',
                    day.isToday ? 'bg-blue-50' : 'bg-muted/40')}
                  style={{ width: colDay }}
                >
                  <p className={cn('text-[11px] font-medium', day.isToday ? 'text-blue-600' : 'text-foreground')}>
                    {DateUtils.format(day.date, 'MM/DD')}
                  </p>
                  <p className={cn('text-[10px]', day.isToday ? 'text-blue-400' : 'text-muted-foreground')}>
                    {DateUtils.getChineseWeekday(day.date)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── 内容（横向可滚动，左列通过 sticky left-0 冻结） ── */}
      <div ref={bodyRef} onScroll={onBodyScroll} style={{ overflowX: 'auto' }}>
        {/* backgroundImage 画全高连续竖线，任务行透明背景可透出，项目行用自身 GridLines */}
        <div style={{ minWidth: minW, backgroundImage: gridBg }}>
          {projectGroups.map(({ project, tasks: pTasks }) => {
            const isCollapsed = collapsed.has(project.id)
            const health = computeProjectHealth(pTasks)
            return (
              <div key={project.id} className="border-b border-border last:border-b-0">

                {/* 项目头行 */}
                <div className="flex bg-zinc-200 border-b border-border/60">
                  {/* 冻结左列 */}
                  <button
                    onClick={() => toggleCollapse(project.id)}
                    className="shrink-0 flex items-center gap-2 px-3 py-2.5 border-r border-border/60 hover:bg-zinc-300 transition-colors text-left sticky left-0 z-10 bg-zinc-200"
                    style={{ width: COL_LEFT }}
                  >
                    <ChevronRight
                      className={cn('w-3.5 h-3.5 text-muted-foreground shrink-0 transition-transform duration-150',
                        !isCollapsed && 'rotate-90')}
                    />
                    <span className="w-1 h-4 rounded-full bg-foreground/60 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground truncate leading-tight">{project.name}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {pTasks.length} 个任务 ·{' '}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className={cn('font-medium cursor-default underline decoration-dotted underline-offset-2',
                              health.status === 'good'    ? 'text-emerald-600' :
                              health.status === 'warning' ? 'text-amber-600'   : 'text-red-600')}>
                              健康度 {health.score}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent
                            side="bottom"
                            align="start"
                            collisionPadding={8}
                            className="text-xs max-w-[200px] space-y-1.5 p-3 z-50"
                          >
                            <p className="font-semibold text-foreground mb-1">健康度（当前视图）</p>
                            {health.items.map((item, i) => (
                              <div key={i} className="flex items-center gap-1.5">
                                <span className={cn('w-1.5 h-1.5 rounded-full shrink-0',
                                  item.status === 'good'    ? 'bg-emerald-500' :
                                  item.status === 'warning' ? 'bg-amber-500'   : 'bg-red-500')} />
                                <span className="font-medium text-foreground">{item.label}</span>
                                <span className="text-muted-foreground">— {item.value}</span>
                              </div>
                            ))}
                          </TooltipContent>
                        </Tooltip>
                      </p>
                    </div>
                  </button>

                  {/* 项目汇总条 */}
                  <div className="flex-1 relative" style={{ minHeight: 44 }}>
                    <ProjectSummaryBar tasks={pTasks} workdays={workdays} colDay={colDay} />
                    <GridLines workdays={workdays} todayPct={todayPct} colDay={colDay} />
                  </div>
                </div>

                {/* 子任务 */}
                {!isCollapsed && pTasks.map(task => (
                  <GanttTaskRow
                    key={task.id}
                    task={task}
                    workdays={workdays}
                    colLeft={COL_LEFT}
                    colDay={colDay}
                    gridBg={gridBg}
                  />
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {/* 图例 */}
      <div className="flex flex-wrap items-center gap-4 px-4 py-2.5 border-t border-border bg-muted/20">
        {Object.entries(STAGE).map(([, { bg, label }]) => (
          <div key={label} className="flex items-center gap-1.5">
            <span className={cn('w-3 h-3 rounded-sm shrink-0', bg)} />
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <Bug className="w-3 h-3 text-red-500" />
          <span className="text-xs text-muted-foreground">存在 Bug</span>
        </div>
        <div className="flex items-center gap-1.5">
          <AlertTriangle className="w-3 h-3 text-amber-500" />
          <span className="text-xs text-muted-foreground">阻塞/延期</span>
        </div>
      </div>
    </div>
  )
}

/* ─── 网格线 + 今日线 ─── */
function GridLines({ workdays, todayPct, colDay }: { workdays: Workday[]; todayPct: number; colDay: number }) {
  return (
    <>
      <div className="absolute inset-0 flex pointer-events-none">
        {workdays.map((d, i) => (
          <div
            key={i}
            className={cn('shrink-0 border-r border-border/40 last:border-r-0 h-full',
              d.isToday && 'bg-blue-50/30')}
            style={{ width: colDay }}
          />
        ))}
      </div>
      {todayPct >= 0 && (
        <div
          className="absolute top-0 bottom-0 w-px bg-blue-400/60 z-10 pointer-events-none"
          style={{ left: `${todayPct}%` }}
        />
      )}
    </>
  )
}

/* ─── 项目汇总条 ─── */
function ProjectSummaryBar({ tasks, workdays, colDay }: { tasks: ProcessedTask[]; workdays: Workday[]; colDay: number }) {
  const span = React.useMemo(() => {
    const dates: Date[] = []
    tasks.forEach(t => {
      const tl = t.timeline
      ;[tl.devStart, tl.devEnd, tl.testEnd, tl.testSubmit, tl.acceptance, tl.production]
        .forEach(d => { if (d) dates.push(d) })
    })
    if (!dates.length || !workdays.length) return null
    const min = new Date(Math.min(...dates.map(d => d.getTime())))
    const max = new Date(Math.max(...dates.map(d => d.getTime())))
    let s = -1, e = -1
    workdays.forEach((w, i) => {
      if (s === -1 && w.date >= min) s = i
      if (w.date <= max) e = i
    })
    if (s === -1 || e === -1) return null
    if (s > e) e = s
    const totalW = workdays.length * colDay
    return {
      left:  (s / workdays.length) * totalW,
      width: ((e - s + 1) / workdays.length) * totalW,
    }
  }, [tasks, workdays, colDay])

  if (!span) return null
  return (
    <div className="absolute inset-0 flex items-center px-1 pointer-events-none">
      <div
        className="absolute h-1.5 bg-foreground/15 rounded-full"
        style={{ left: span.left, width: span.width }}
      />
    </div>
  )
}

/* ─── 任务行 ─── */
function GanttTaskRow({ task, workdays, colLeft, colDay, gridBg }: {
  task: ProcessedTask; workdays: Workday[]; colLeft: number; colDay: number; gridBg: string
}) {
  const ranges = GanttUtils.getTaskRanges(task, workdays)
  const sorted = [...ranges].sort((a, b) => a.start - b.start)
  // 单行固定高度，所有 bar 在同一行展示（允许视觉重叠）
  const rowH   = ROW_PAD * 2 + BAR_H
  const totalW = workdays.length * colDay

  return (
    <div
      className="flex border-b border-border/50 last:border-b-0"
      style={{ backgroundImage: gridBg }}
    >
      {/* 冻结左列 */}
      <div
        className="shrink-0 flex items-start gap-2 pl-8 pr-3 py-2 border-r border-border/50 sticky left-0 z-10 bg-white"
        style={{ width: colLeft, minHeight: rowH }}
      >
        <div className="flex flex-col items-center shrink-0 mt-1.5 opacity-30">
          <div className="w-px h-2 bg-foreground" />
          <div className="w-2 h-px bg-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-medium text-foreground truncate leading-snug">{task.name}</p>
            {task.quality.bugCount > 0 && <Bug className="w-3 h-3 text-red-500 shrink-0" />}
            {(task.computed.isBlocked || task.computed.isDelayed) && (
              <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1 mt-1">
            <Badge size="sm" variant="secondary">{task.status}</Badge>
            {task.devPeople.length > 0 && (
              <span className="text-[10px] text-muted-foreground">{task.devPeople.join(' · ')}</span>
            )}
          </div>
        </div>
      </div>

      {/* 时间轴（固定宽度，绝对定位的条；所有阶段 bar 同行展示，允许重叠） */}
      <div className="relative overflow-hidden" style={{ width: totalW, height: rowH }}>
        {sorted.map((range, i) => {
          const left  = range.start * colDay
          const width = Math.max(range.span * colDay, colDay * 0.4)
          const color = STAGE[range.type] ?? STAGE.dev
          const top   = ROW_PAD   // 所有 bar 同一垂直位置

          return (
            <Tooltip key={i}>
              <TooltipTrigger asChild>
                <div
                  className={cn(
                    'absolute flex items-center px-1.5 rounded cursor-default select-none',
                    color.bg, color.text, 'hover:brightness-95 transition-[filter]'
                  )}
                  style={{ left, width, top, height: BAR_H, zIndex: 10 + i }}
                >
                  {range.span * colDay > 24 && (
                    <span className="text-[10px] font-medium truncate leading-none">{color.label}</span>
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs max-w-[240px]">
                <p className="font-medium">{task.name}</p>
                <p className="text-muted-foreground mt-0.5">
                  {color.label} · {DateUtils.format(range.startDate)} — {DateUtils.format(range.endDate)}
                </p>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}
