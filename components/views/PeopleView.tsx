'use client'

import React, { useState, useMemo } from 'react'
import { useFilteredData, useDataStore, useExport } from '@/lib/hooks'
import {
  User, Bug, AlertTriangle, ChevronDown, ChevronUp, Info,
  LayoutGrid, List, CheckCircle2, Clock, Layers, Image,
} from 'lucide-react'
import { Badge } from '@/components/ui'
import { Person, ProcessedTask } from '@/types'

/** DiceBear Adventurer 卡通头像 URL */
const getAvatarUrl = (name: string, size = 96) =>
  `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(name)}&size=${size}`

/** 按 task.id 去重，保留首次出现（避免同一业务需求编号多行导致重复） */
function dedupeById<T extends { id: string }>(tasks: T[]): T[] {
  const seen = new Set<string>()
  return tasks.filter(t => {
    if (seen.has(t.id)) return false
    seen.add(t.id)
    return true
  })
}

type SortKey = 'bugs' | 'tasks'
type RoleGroup = 'all' | 'dev' | 'test'
type ViewMode = 'grid' | 'list'

export function PeopleView() {
  const { people } = useFilteredData()
  const filters = useDataStore(state => state.filters)
  const { exportPNG } = useExport()

  const handleExportCard = (cardId: string, fileName: string) => {
    exportPNG(cardId, fileName, true)
  }

  const [sortKey, setSortKey] = useState<SortKey>('tasks')
  const [sortAsc, setSortAsc] = useState(false)
  const [roleGroup, setRoleGroup] = useState<RoleGroup>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [expandedPersons, setExpandedPersons] = useState<Set<string>>(new Set())
  const [expandedPendingPersons, setExpandedPendingPersons] = useState<Set<string>>(new Set())

  const timeLabel =
    filters.month === 'twoweeks' ? '上下两周'
    : filters.month ? `${filters.month} 月`
    : filters.week ? filters.week
    : '全量'

  /** 负载强度：进行中+待开始（按 id 去重），按中位数划分 超负荷/轻松/正常 */
  const loadStatusMap = useMemo(() => {
    const loads = people.map(p => {
      const active = dedupeById(p.tasks.filter(t => t.status === '研发中' || t.status === '测试中')).length
      const pending = dedupeById(p.tasks.filter(t => t.status === '已排期' || t.status === '待排期' || t.status === '待测试')).length
      return active + pending
    })
    const sorted = [...loads].sort((a, b) => a - b)
    const n = sorted.length
    const median = n === 0 ? 0 : n % 2 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2
    const high = median * 1.5
    const low = median * 0.5
    const map = new Map<string, 'overload' | 'normal' | 'low'>()
    people.forEach((p, i) => {
      const v = loads[i]!
      map.set(p.name, v > high ? 'overload' : v < low ? 'low' : 'normal')
    })
    return map
  }, [people])

  /** 任务数 = 进行中 + 待开始（按 id 去重，与负载强度口径一致） */
  const getTaskLoad = (p: Person) => {
    const active = dedupeById(p.tasks.filter(t => t.status === '研发中' || t.status === '测试中')).length
    const pending = dedupeById(p.tasks.filter(t => t.status === '已排期' || t.status === '待排期' || t.status === '待测试')).length
    return active + pending
  }

  const sortedPeople = useMemo(() => {
    return [...people].sort((a, b) => {
      let diff = 0
      if (sortKey === 'bugs') diff = a.stats.totalBugs - b.stats.totalBugs
      else if (sortKey === 'tasks') diff = getTaskLoad(a) - getTaskLoad(b)
      return sortAsc ? diff : -diff
    })
  }, [people, sortKey, sortAsc])

  /** 按职能分组：全部 / 开发 / 测试（开发优先：dev+test 归开发组） */
  const grouped = useMemo(() => {
    let filtered = sortedPeople
    if (roleGroup === 'dev') filtered = sortedPeople.filter(p => p.roles.has('dev'))
    else if (roleGroup === 'test') filtered = sortedPeople.filter(p => p.roles.has('test') && !p.roles.has('dev'))
    const label = roleGroup === 'all' ? '' : roleGroup === 'dev' ? '开发' : '测试'
    return { [label]: filtered }
  }, [sortedPeople, roleGroup])

  const displayPeople = Object.values(grouped)[0] ?? []

  const summary = useMemo(() => ({
    total: displayPeople.length,
  }), [grouped])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(v => !v)
    else { setSortKey(key); setSortAsc(false) }
  }

  const SORT_OPTIONS: { key: SortKey; label: string }[] = [
    { key: 'tasks', label: '任务数' },
    { key: 'bugs', label: 'Bug 数' },
  ]

  return (
    <div className="space-y-5">
      {/* ── 摘要栏 ── */}
      <div className="glass apple-shadow rounded-2xl px-6 py-4">
        <div className="flex flex-wrap items-center gap-5">
          {/* 时间范围 */}
          <div>
            <p className="text-xs text-apple-gray-500 mb-0.5">时间范围</p>
            <p className="text-base font-semibold text-apple-blue">{timeLabel}</p>
          </div>
          <div className="h-8 w-px bg-apple-gray-200" />

          <div>
            <p className="text-xs text-apple-gray-500 mb-0.5">总成员</p>
            <p className="text-base font-bold text-apple-gray-900">{summary.total} 人</p>
          </div>
        </div>
      </div>

      {/* ── 控制栏 ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* 排序按钮组 */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-apple-gray-400 mr-1">排序：</span>
          {SORT_OPTIONS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => handleSort(key)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-all duration-150 ${
                sortKey === key
                  ? 'bg-apple-blue text-white border-apple-blue shadow-sm'
                  : 'bg-white text-apple-gray-600 border-apple-gray-200 hover:border-apple-blue/50'
              }`}
            >
              {label}{sortKey === key ? (sortAsc ? ' ↑' : ' ↓') : ''}
            </button>
          ))}
        </div>

        {/* 右侧：职能分组 Pill Tab + 视图切换 */}
        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-apple-gray-200 p-0.5 bg-apple-gray-50/50" role="tablist">
            {(['all', 'dev', 'test'] as const).map(key => (
              <button
                key={key}
                role="tab"
                onClick={() => setRoleGroup(key)}
                className={`text-xs px-3 py-1 rounded-full transition-all ${
                  roleGroup === key
                    ? 'bg-white text-apple-gray-900 font-medium shadow-sm border border-apple-gray-200'
                    : 'text-apple-gray-500 hover:text-apple-gray-700'
                }`}
              >
                {key === 'all' ? '全部' : key === 'dev' ? '开发' : '测试'}
              </button>
            ))}
          </div>

          <div className="flex rounded-lg border border-apple-gray-200 overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              title="网格视图"
              className={`p-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-apple-blue text-white' : 'text-apple-gray-500 hover:bg-apple-gray-50'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              title="列表视图"
              className={`p-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-apple-blue text-white' : 'text-apple-gray-500 hover:bg-apple-gray-50'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="group relative">
            <Info className="w-4 h-4 text-apple-gray-400 hover:text-apple-blue cursor-help" title="负载强度规则" />
            <div className="absolute right-0 top-full mt-1 z-10 hidden group-hover:block w-56 p-3 text-xs bg-white rounded-lg shadow-lg border border-apple-gray-200 text-apple-gray-700">
              <p className="font-medium text-apple-gray-900 mb-2">负载强度规则</p>
              <p className="mb-1">按 <strong>进行中 + 待开始</strong> 的数值求中位数：</p>
              <ul className="space-y-0.5 text-[11px]">
                <li>· 超负荷：&gt; 中位数 × 1.5</li>
                <li>· 轻松：&lt; 中位数 × 0.5</li>
                <li>· 正常：其余</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* ── 列表视图 ── */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-2xl apple-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-apple-gray-100 bg-apple-gray-50/80">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-apple-gray-500">成员</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-apple-gray-500">角色 / 团队</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-apple-gray-500 cursor-pointer hover:text-apple-blue" onClick={() => handleSort('tasks')}>
                    任务{sortKey === 'tasks' ? (sortAsc ? ' ↑' : ' ↓') : ''}
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-apple-gray-500">进行中</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-apple-gray-500 cursor-pointer hover:text-apple-blue" onClick={() => handleSort('bugs')}>
                    Bug{sortKey === 'bugs' ? (sortAsc ? ' ↑' : ' ↓') : ''}
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-apple-gray-500">负载</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-apple-gray-50">
                {displayPeople.map((person) => {
                  const activeTasks = dedupeById(person.tasks.filter(t =>
                    t.status === '研发中' || t.status === '测试中'
                  ))
                  const ls = loadStatusMap.get(person.name) ?? 'normal'
                  const loadLabel = ls === 'overload' ? '超负荷' : ls === 'low' ? '轻松' : '正常'
                  const badgeVariant = ls === 'overload' ? 'danger' : ls === 'low' ? 'info' : 'success'
                  return (
                    <tr key={person.name} className="hover:bg-apple-gray-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getAvatarUrl(person.name, 64)}
                            alt={person.name}
                            className="w-8 h-8 rounded-lg object-cover flex-shrink-0 bg-slate-100"
                          />
                          <span className="font-medium text-apple-gray-900 whitespace-nowrap">{person.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {person.roles.has('dev') && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">开发</span>
                          )}
                          {person.roles.has('test') && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-teal-100 text-teal-700 font-medium">测试</span>
                          )}
                          {person.teams[0] && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-apple-gray-100 text-apple-gray-600">{person.teams[0]}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-apple-gray-700 font-medium">
                        {person.stats.totalTasks}
                      </td>
                      <td className="px-4 py-3 text-right text-blue-600 font-medium">
                        {activeTasks.length}
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold ${person.stats.totalBugs > 0 ? 'text-red-500' : 'text-apple-gray-300'}`}>
                        {person.stats.totalBugs > 0 ? person.stats.totalBugs : '—'}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge size="sm" variant={badgeVariant as 'danger' | 'info' | 'success'}>{loadLabel}</Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {displayPeople.length === 0 && (
            <div className="text-center py-16 text-apple-gray-400">
              <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>暂无匹配人员数据</p>
            </div>
          )}
        </div>
      )}

      {/* ── 网格视图 ── */}
      {viewMode === 'grid' && (
        <div className="space-y-6">
          {Object.entries(grouped).map(([label, groupPeople]) => (
            <div key={label || '_all'}>
              {label && (
                <div className="flex items-center gap-2 mb-3">
                  <Layers className="w-3.5 h-3.5 text-apple-gray-400" />
                  <h3 className="text-sm font-semibold text-apple-gray-700">{label}</h3>
                  <span className="text-xs text-apple-gray-400">{groupPeople.length} 人</span>
                  <div className="flex-1 h-px bg-apple-gray-100" />
                </div>
              )}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {groupPeople.map((person) => (
                  <PersonCard
                    key={person.name}
                    person={person}
                    loadStatus={loadStatusMap.get(person.name) ?? 'normal'}
                    expanded={expandedPersons.has(person.name)}
                    onToggle={() =>
                      setExpandedPersons(prev => {
                        const next = new Set(prev)
                        if (next.has(person.name)) next.delete(person.name)
                        else next.add(person.name)
                        return next
                      })
                    }
                    expandedPending={expandedPendingPersons.has(person.name)}
                    onTogglePending={() =>
                      setExpandedPendingPersons(prev => {
                        const next = new Set(prev)
                        if (next.has(person.name)) next.delete(person.name)
                        else next.add(person.name)
                        return next
                      })
                    }
                    onExportCard={handleExportCard}
                  />
                ))}
              </div>
            </div>
          ))}

          {sortedPeople.length === 0 && (
            <div className="text-center py-16 text-apple-gray-400">
              <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>暂无匹配人员数据</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── PersonCard ───────────────────────────────────────────────────────────────

interface PersonCardProps {
  person: Person
  loadStatus: 'overload' | 'normal' | 'low'
  expanded: boolean
  onToggle: () => void
  expandedPending: boolean
  onTogglePending: () => void
  onExportCard?: (cardId: string, fileName: string) => void
}

function PersonCard({ person, loadStatus, expanded, onToggle, expandedPending, onTogglePending, onExportCard }: PersonCardProps) {
  const activeTasks = dedupeById(person.tasks.filter(t =>
    t.status === '研发中' || t.status === '测试中'
  ))
  const pendingTasks = dedupeById(person.tasks.filter(t =>
    t.status === '已排期' || t.status === '待排期' || t.status === '待测试'
  ))
  const projects = Array.from(new Set(person.tasks.map(t => t.project))).filter(Boolean).slice(0, 3)
  const displayedTasks = expanded ? activeTasks : activeTasks.slice(0, 2)
  const hasMore = !expanded && activeTasks.length > 2
  const displayedPendingTasks = expandedPending ? pendingTasks : pendingTasks.slice(0, 2)
  const hasMorePending = !expandedPending && pendingTasks.length > 2

  const cardId = `person-card-${person.name.replace(/[^a-zA-Z0-9-]/g, '-')}`

  return (
    <div id={cardId} className="rounded-xl overflow-hidden flex flex-col bg-slate-800/90 border border-slate-600/50 hover:shadow-lg transition-all duration-300 backdrop-blur relative">
      <div className="p-4 flex flex-col gap-3.5 flex-1">
        {/* ── 头部：头像 + 姓名 + 角色 + 团队 ── */}
        <div className="flex items-start gap-3">
          <img
            src={getAvatarUrl(person.name, 88)}
            alt={person.name}
            className="w-11 h-11 rounded-lg object-cover flex-shrink-0 ring-2 ring-slate-600/50 ring-offset-2 ring-offset-slate-800 bg-slate-700"
          />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm text-slate-100 break-words">
              {person.name}
            </p>
            <div className="flex flex-wrap gap-1 mt-1">
              {person.roles.has('dev') && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-medium border border-cyan-500/30">
                  开发
                </span>
              )}
              {person.roles.has('test') && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 font-medium border border-violet-500/30">
                  测试
                </span>
              )}
              {person.teams[0] && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-600/50 text-slate-300 break-words">
                  {person.teams[0]}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onExportCard && (
              <button
                type="button"
                onClick={() => onExportCard(cardId, `${person.name}-卡片.png`)}
                className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-600/50 transition-colors"
                title="导出图片"
              >
                <Image className="w-3.5 h-3.5" />
              </button>
            )}
            <Badge
            size="sm"
            variant={
              loadStatus === 'overload' ? 'danger' :
              loadStatus === 'low' ? 'info' : 'success'
            }
            className="shrink-0"
          >
            {loadStatus === 'overload' ? '超负荷' : loadStatus === 'low' ? '轻松' : '正常'}
          </Badge>
          </div>
        </div>

        {/* ── 进行中 / 待开始 / Bug ── */}
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center py-2.5 rounded-lg bg-slate-800/60 border border-slate-600/50">
            <p className="text-lg font-bold text-cyan-400 tabular-nums">{activeTasks.length}</p>
            <p className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5 mt-0.5">
              <CheckCircle2 className="w-2.5 h-2.5" />
              进行中
            </p>
          </div>
          <div className="text-center py-2.5 rounded-lg bg-slate-800/60 border border-slate-600/50">
            <p className="text-lg font-bold text-amber-400 tabular-nums">{pendingTasks.length}</p>
            <p className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5 mt-0.5">
              <Clock className="w-2.5 h-2.5" />
              待开始
            </p>
          </div>
          <div className="text-center py-2.5 rounded-lg bg-slate-800/60 border border-slate-600/50">
            <p className={`text-lg font-bold tabular-nums ${person.stats.totalBugs > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
              {person.stats.totalBugs > 0 ? person.stats.totalBugs : '—'}
            </p>
            <p className="text-[10px] text-slate-400 flex items-center justify-center gap-0.5 mt-0.5">
              <Bug className="w-2.5 h-2.5" />
              Bug
            </p>
          </div>
        </div>

        {/* ── 参与项目标签 ── */}
        {projects.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {projects.map(proj => (
              <span
                key={proj}
                className="text-[10px] px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30 break-words"
              >
                {proj}
              </span>
            ))}
          </div>
        )}

        {/* ── 进行中任务列表（可展开） ── */}
        <div className="flex-1">
          <button
            onClick={onToggle}
            className="w-full flex items-center justify-between text-[10px] text-slate-500 uppercase tracking-wide hover:text-slate-300 transition-colors mb-1.5 group"
          >
            <span>进行中任务（{activeTasks.length}）</span>
            {activeTasks.length > 0 && (
              expanded
                ? <ChevronUp className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                : <ChevronDown className="w-3 h-3 opacity-60 group-hover:opacity-100" />
            )}
          </button>

          {activeTasks.length === 0 ? (
            <p className="text-xs text-slate-500 italic">暂无进行中任务</p>
          ) : (
            <div className="space-y-1.5">
              {displayedTasks.map(task => (
                <TaskRow key={task.id} task={task} />
              ))}
              {hasMore && (
                <button
                  onClick={onToggle}
                  className="text-[10px] text-cyan-400 hover:text-cyan-300 hover:underline pl-3.5"
                >
                  +{activeTasks.length - 2} 个更多…
                </button>
              )}
            </div>
          )}
        </div>

        {/* ── 待开始任务列表（可展开） ── */}
        <div>
          <button
            onClick={onTogglePending}
            className="w-full flex items-center justify-between text-[10px] text-slate-500 uppercase tracking-wide hover:text-slate-300 transition-colors mb-1.5 group"
          >
            <span>待开始任务（{pendingTasks.length}）</span>
            {pendingTasks.length > 0 && (
              expandedPending
                ? <ChevronUp className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                : <ChevronDown className="w-3 h-3 opacity-60 group-hover:opacity-100" />
            )}
          </button>

          {pendingTasks.length === 0 ? (
            <p className="text-xs text-slate-500 italic">暂无待开始任务</p>
          ) : (
            <div className="space-y-1.5">
              {displayedPendingTasks.map(task => (
                <PendingTaskRow key={task.id} task={task} />
              ))}
              {hasMorePending && (
                <button
                  onClick={onTogglePending}
                  className="text-[10px] text-amber-400 hover:text-amber-300 hover:underline pl-3.5"
                >
                  +{pendingTasks.length - 2} 个更多…
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── PendingTaskRow ───────────────────────────────────────────────────────────

function PendingTaskRow({ task }: { task: ProcessedTask }) {
  const statusColor =
    task.status === '待测试' ? 'bg-amber-500' :
    task.status === '已排期' ? 'bg-slate-500' : 'bg-slate-500'
  const statusLabel = task.status === '待测试' ? '待测' : task.status === '已排期' ? '已排期' : '待排期'

  return (
    <div className="flex items-center gap-2 group" title={task.name}>
      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-0.5 self-start ${statusColor}`} />
      <p className="text-xs text-slate-200 break-words flex-1 min-w-0 group-hover:text-amber-300 transition-colors">
        {task.name}
      </p>
      <span className={`text-[9px] px-1 py-0.5 rounded bg-slate-600/50 text-slate-400 shrink-0`}>
        {statusLabel}
      </span>
    </div>
  )
}

// ─── TaskRow ──────────────────────────────────────────────────────────────────

function TaskRow({ task }: { task: ProcessedTask }) {
  const statusColor =
    task.status === '研发中' ? 'bg-cyan-500' :
    task.status === '测试中' ? 'bg-emerald-500' :
    'bg-amber-500'

  const statusLabel =
    task.status === '研发中' ? '开发' :
    task.status === '测试中' ? '测试' : '待测'

  return (
    <div className="flex items-center gap-2 group" title={task.name}>
      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-0.5 self-start ${statusColor}`} />
      <p className="text-xs text-slate-200 break-words flex-1 min-w-0 group-hover:text-cyan-300 transition-colors">
        {task.name}
      </p>
      <div className="flex items-center gap-1 flex-shrink-0">
        <span className={`text-[9px] px-1 py-0.5 rounded ${
          task.status === '研发中' ? 'bg-cyan-500/20 text-cyan-300' :
          task.status === '测试中' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
        }`}>
          {statusLabel}
        </span>
        {task.computed.isBlocked && (
          <AlertTriangle className="w-3 h-3 text-amber-400" />
        )}
        {(task.quality.fromBugCSV ? task.quality.openBugs : task.quality.bugCount) > 0 && (
          <span className="text-[10px] text-rose-400 font-semibold">
            {task.quality.fromBugCSV ? task.quality.openBugs : task.quality.bugCount}
          </span>
        )}
      </div>
    </div>
  )
}
