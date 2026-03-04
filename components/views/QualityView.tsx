'use client'

import React from 'react'
import { Card, CardContent, Stat, Badge, Progress } from '@/components/ui'
import { useFilteredData, useChartData } from '@/lib/hooks'
import { FormatUtils, SortUtils } from '@/lib/utils'
import { Bug, AlertTriangle, CheckCircle2, TrendingUp, TrendingDown } from 'lucide-react'
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer
} from 'recharts'

export function QualityView() {
  const { tasks } = useFilteredData()
  
  // 质量统计
  const qualityStats = React.useMemo(() => {
    const totalBugs = tasks.reduce((sum, t) => sum + t.quality.bugCount, 0)
    const tasksWithBugs = tasks.filter(t => t.quality.bugCount > 0).length
    const remainingBugs = tasks.reduce((sum, t) => sum + t.quality.remainingBugs, 0)
    const highBugTasks = tasks.filter(t => t.quality.bugCount > 5).length
    const avgBugDensity = totalBugs / (tasks.length || 1)
    
    return {
      totalBugs,
      tasksWithBugs,
      remainingBugs,
      highBugTasks,
      avgBugDensity,
      bugFixRate: totalBugs > 0 ? ((totalBugs - remainingBugs) / totalBugs) * 100 : 0
    }
  }, [tasks])
  
  // Bug分布数据
  const bugDistribution = React.useMemo(() => {
    const ranges = [
      { name: '0 Bug', count: 0 },
      { name: '1-2 Bug', count: 0 },
      { name: '3-5 Bug', count: 0 },
      { name: '5-10 Bug', count: 0 },
      { name: '>10 Bug', count: 0 }
    ]
    
    tasks.forEach(task => {
      const bugs = task.quality.bugCount
      if (bugs === 0) ranges[0].count++
      else if (bugs <= 2) ranges[1].count++
      else if (bugs <= 5) ranges[2].count++
      else if (bugs <= 10) ranges[3].count++
      else ranges[4].count++
    })
    
    return ranges
  }, [tasks])
  
  // Bug密度排名
  const topBugDensityTasks = React.useMemo(() => {
    return SortUtils.byNumber(
      tasks.filter(t => t.quality.bugDensity > 0),
      'quality.bugDensity',
      true
    ).slice(0, 10)
  }, [tasks])
  
  // 团队Bug统计
  const teamBugData = React.useMemo(() => {
    const teamMap = new Map<string, { total: number; remaining: number; tasks: number }>()
    
    tasks.forEach(task => {
      if (!task.team) return
      
      if (!teamMap.has(task.team)) {
        teamMap.set(task.team, { total: 0, remaining: 0, tasks: 0 })
      }
      
      const data = teamMap.get(task.team)!
      data.total += task.quality.bugCount
      data.remaining += task.quality.remainingBugs
      data.tasks++
    })
    
    return Array.from(teamMap.entries()).map(([name, data]) => ({
      name,
      total: data.total,
      remaining: data.remaining,
      fixed: data.total - data.remaining,
      avgDensity: data.total / data.tasks
    }))
  }, [tasks])
  
  const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#DC2626']
  
  return (
    <div className="space-y-6">
      {/* 关键质量指标 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent>
            <Stat
              label="Bug总数"
              value={qualityStats.totalBugs}
              icon={<Bug className="w-5 h-5" />}
            />
            <div className="mt-3">
              <Badge variant={qualityStats.totalBugs > 50 ? 'danger' : qualityStats.totalBugs > 20 ? 'warning' : 'success'}>
                {qualityStats.totalBugs > 50 ? '需要关注' : qualityStats.totalBugs > 20 ? '正常范围' : '状态良好'}
              </Badge>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent>
            <Stat
              label="留存Bug"
              value={qualityStats.remainingBugs}
              icon={<AlertTriangle className="w-5 h-5" />}
            />
            <Progress 
              value={(qualityStats.remainingBugs / (qualityStats.totalBugs || 1)) * 100}
              className="mt-3"
              color="bg-red-500"
            />
          </CardContent>
        </Card>
        
        <Card>
          <CardContent>
            <Stat
              label="Bug修复率"
              value={FormatUtils.percent(qualityStats.bugFixRate)}
              icon={<CheckCircle2 className="w-5 h-5" />}
            />
            <div className="mt-3 flex items-center gap-1 text-sm">
              {qualityStats.bugFixRate >= 80 ? (
                <><TrendingUp className="w-4 h-4 text-green-600" /><span className="text-green-600">优秀</span></>
              ) : qualityStats.bugFixRate >= 60 ? (
                <><TrendingDown className="w-4 h-4 text-yellow-600" /><span className="text-yellow-600">良好</span></>
              ) : (
                <><TrendingDown className="w-4 h-4 text-red-600" /><span className="text-red-600">需改进</span></>
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent>
            <Stat
              label="平均Bug密度"
              value={FormatUtils.number(qualityStats.avgBugDensity, 2)}
              icon={<AlertTriangle className="w-5 h-5" />}
            />
            <p className="text-xs text-apple-gray-600 mt-2">
              Bug数/任务
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* Bug分布图表 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bug分布饼图 */}
        <Card>
          <CardContent>
            <h3 className="font-semibold text-apple-gray-900 mb-4">Bug分布</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={bugDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, count, percent }) => 
                    `${name}: ${count} (${(percent * 100).toFixed(0)}%)`
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {bugDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
        {/* 团队Bug对比 */}
        <Card>
          <CardContent>
            <h3 className="font-semibold text-apple-gray-900 mb-4">团队Bug统计</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={teamBugData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <RechartsTooltip />
                <Legend />
                <Bar dataKey="fixed" stackId="a" fill="#10B981" name="已修复" />
                <Bar dataKey="remaining" stackId="a" fill="#EF4444" name="留存" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      
      {/* Bug密度Top 10 */}
      <Card>
        <CardContent>
          <h3 className="font-semibold text-apple-gray-900 mb-4">Bug密度 Top 10</h3>
          <div className="space-y-3">
            {topBugDensityTasks.map((task, index) => (
              <div 
                key={task.id}
                className="flex items-center gap-4 p-3 rounded-lg bg-apple-gray-50 hover:bg-apple-gray-100 transition-colors cursor-pointer"
              >
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm ${
                  index < 3 ? 'bg-red-500 text-white' : 'bg-apple-gray-300 text-apple-gray-700'
                }`}>
                  {index + 1}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm text-apple-gray-900 truncate">
                    {task.name}
                  </p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-apple-gray-600">{task.project}</span>
                    <span className="text-xs text-apple-gray-600">{task.team}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-right">
                    <p className="text-xs text-apple-gray-600">Bug数</p>
                    <p className="text-lg font-semibold text-red-600">
                      {task.quality.bugCount}
                    </p>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-xs text-apple-gray-600">密度</p>
                    <p className="text-lg font-semibold text-apple-gray-900">
                      {FormatUtils.number(task.quality.bugDensity, 2)}
                    </p>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-xs text-apple-gray-600">留存</p>
                    <p className="text-lg font-semibold text-orange-600">
                      {task.quality.remainingBugs}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      {/* 质量分析洞察 */}
      <Card className="glass">
        <CardContent>
          <h3 className="font-semibold text-apple-gray-900 mb-4">质量分析洞察</h3>
          <div className="space-y-3">
            {qualityStats.highBugTasks > 0 && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-100">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-red-900">
                      发现 {qualityStats.highBugTasks} 个高Bug任务
                    </p>
                    <p className="text-sm text-red-700 mt-1">
                      建议优先处理Bug数量超过5的任务，进行代码审查和质量改进。
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {qualityStats.bugFixRate < 70 && (
              <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-100">
                <div className="flex items-start gap-3">
                  <TrendingDown className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-yellow-900">
                      Bug修复率偏低 ({FormatUtils.percent(qualityStats.bugFixRate)})
                    </p>
                    <p className="text-sm text-yellow-700 mt-1">
                      当前还有 {qualityStats.remainingBugs} 个未修复的Bug，建议加快修复进度。
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {qualityStats.totalBugs === 0 && (
              <div className="p-4 rounded-lg bg-green-50 border border-green-100">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-green-900">
                      质量状态良好
                    </p>
                    <p className="text-sm text-green-700 mt-1">
                      当前任务中暂未发现Bug，请继续保持高质量开发标准。
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
