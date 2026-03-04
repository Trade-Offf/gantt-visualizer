'use client'

import React from 'react'
import { Card, CardContent, Badge, Progress } from '@/components/ui'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useFilteredData } from '@/lib/hooks'
import { ListTodo, Clock, Bug, AlertTriangle, CheckCircle2, Info } from 'lucide-react'

export function Dashboard() {
  const { tasks } = useFilteredData()

  /**
   * 有效 Bug 数：Bug 表已加载时只计待修复（openBugs），否则用主表总数
   * 已修复 / 已验证的 Bug 不计入风险
   */
  const effectiveBugs = (t: typeof tasks[0]) =>
    t.quality.fromBugCSV ? t.quality.openBugs : t.quality.bugCount

  // 等级：有效 Bug > 10 或（延期 + 阻塞同时）→ 严重；其余 → 高
  const getRiskLevel = (t: typeof tasks[0]): 'critical' | 'high' =>
    (effectiveBugs(t) > 10 || (t.computed.isDelayed && t.computed.isBlocked))
      ? 'critical'
      : 'high'

  // 所有统计 + 风险列表合并到单一 useMemo，保证数字绝对同源
  const { stats, riskTasks } = React.useMemo(() => {
    const totalTasks      = tasks.length
    const completedTasks  = tasks.filter(t => t.status === '已主网' || t.status === '已验收').length
    const inProgressTasks = tasks.filter(t => t.status === '研发中' || t.status === '测试中').length
    // Bug总数：只统计待修复（有效Bug），已解决的不计
    const totalBugs       = tasks.reduce((sum, t) => sum + effectiveBugs(t), 0)
    const totalEffort     = tasks.reduce((sum, t) => sum + t.effort.total, 0)

    // 风险任务：延期 OR 阻塞 OR 有效Bug > 5
    const riskList = tasks
      .filter(t => t.computed.isDelayed || t.computed.isBlocked || effectiveBugs(t) > 5)
      .sort((a, b) => {
        const la = getRiskLevel(a) === 'critical' ? 1 : 0
        const lb = getRiskLevel(b) === 'critical' ? 1 : 0
        if (lb !== la) return lb - la
        return effectiveBugs(b) - effectiveBugs(a)
      })
      .slice(0, 8)

    return {
      stats: {
        totalTasks, completedTasks, inProgressTasks,
        totalBugs, totalEffort,
        completionRate: (completedTasks / (totalTasks || 1)) * 100,
      },
      riskTasks: riskList,
    }
  }, [tasks]) // eslint-disable-line react-hooks/exhaustive-deps

  const thisWeekTasks = React.useMemo(() =>
    tasks
      .filter(t => t.week === '本周' && t.status !== '已主网' && t.status !== '已验收')
      .slice(0, 5),
    [tasks]
  )

  return (
    <div className="space-y-5">
      {/* 关键指标 */}
      <div className="grid grid-cols-3 gap-4">
        {[
          {
            label: '总任务',
            value: stats.totalTasks,
            icon: ListTodo,
            sub: `已完成 ${stats.completedTasks}（${stats.completionRate.toFixed(0)}%）`,
            progress: stats.completionRate,
          },
          {
            label: '进行中',
            value: stats.inProgressTasks,
            icon: Clock,
            sub: `研发中 · 测试中`,
          },
          {
            label: 'Bug 总数',
            value: stats.totalBugs,
            icon: Bug,
            sub: `总工时 ${stats.totalEffort.toFixed(1)} 天`,
          },
        ].map(({ label, value, icon: Icon, sub, progress }) => (
          <Card key={label}>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted-foreground">{label}</span>
                <Icon className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <p className="text-2xl font-semibold tracking-tight text-foreground">
                {value}
              </p>
              {progress !== undefined && (
                <Progress value={progress} className="mt-3 h-1" />
              )}
              <p className="text-xs text-muted-foreground mt-2">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 风险 & 本周任务 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 风险预警 */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <h3 className="text-sm font-medium">风险预警</h3>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3.5 h-3.5 text-muted-foreground/60 cursor-help hover:text-muted-foreground transition-colors" strokeWidth={1.5} />
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-[260px] text-xs space-y-2 p-3">
                    <p className="font-medium text-foreground">风险预警入选规则</p>
                    <p className="text-muted-foreground">满足以下任一条件即进入列表：</p>
                    <div className="space-y-1 text-muted-foreground">
                      <p>· 已延期（今天超过计划测试完成日）</p>
                      <p>· 「阻碍」字段非空</p>
                      <p>· 待修复 Bug &gt; 5 个（已解决不计）</p>
                    </div>
                    <div className="border-t border-border pt-2 space-y-0.5 text-muted-foreground">
                      <p className="font-medium text-foreground/80">等级说明</p>
                      <p><span className="text-red-600 font-medium">严重</span>：待修复 Bug &gt; 10，或延期 + 阻塞同时存在</p>
                      <p><span className="text-amber-600 font-medium">高</span>：其余入选任务</p>
                      <p className="text-muted-foreground/60 text-[11px] mt-1">严重任务优先展示，同级按待修复 Bug 数降序</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </div>
              {riskTasks.length > 0 && (
                <Badge variant="danger" size="sm">{riskTasks.length}</Badge>
              )}
            </div>

            {riskTasks.length === 0 && (
              <div className="py-6 flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" strokeWidth={1.75} />
                <p className="text-sm">暂无高风险任务</p>
              </div>
            )}
            {riskTasks.length > 0 && (
              <div className="divide-y divide-border">
                {riskTasks.map(task => (
                  <div key={task.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-foreground line-clamp-1">{task.name}</p>
                      <Badge
                        variant={getRiskLevel(task) === 'critical' ? 'danger' : 'warning'}
                        size="sm"
                        className="shrink-0"
                      >
                        {getRiskLevel(task) === 'critical' ? '严重' : '高'}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      {effectiveBugs(task) > 0 && (
                        <span>
                          {effectiveBugs(task)} Bug
                          {task.quality.fromBugCSV && ' 待修复'}
                        </span>
                      )}
                      {task.computed.isBlocked && <span className="text-destructive">阻塞</span>}
                      {task.computed.isDelayed && <span className="text-amber-600">延期</span>}
                    </div>
                    {(task.devPeople.length > 0 || task.testPeople.length > 0) && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1.5 text-xs text-muted-foreground">
                        {task.devPeople.length > 0 && (
                          <span>开发 · {task.devPeople.join(' / ')}</span>
                        )}
                        {task.testPeople.length > 0 && (
                          <span>测试 · {task.testPeople.join(' / ')}</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 本周关键任务 */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
                <h3 className="text-sm font-medium">本周关键任务</h3>
              </div>
              {thisWeekTasks.length > 0 && (
                <Badge variant="secondary" size="sm">{thisWeekTasks.length}</Badge>
              )}
            </div>

            {thisWeekTasks.length === 0 ? (
              <div className="py-6 flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" strokeWidth={1.75} />
                <p className="text-sm">暂无本周任务</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {thisWeekTasks.map(task => (
                  <div key={task.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-foreground line-clamp-1">{task.name}</p>
                      <Badge variant="secondary" size="sm" className="shrink-0">{task.status}</Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Progress value={task.computed.progress} className="h-1 flex-1" />
                      <span className="text-xs text-muted-foreground w-8 text-right">
                        {task.computed.progress}%
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {task.devPeople.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

    </div>
  )
}
