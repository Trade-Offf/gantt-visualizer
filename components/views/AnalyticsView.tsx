'use client'

import React from 'react'
import { Card, CardContent, Stat, Badge } from '@/components/ui'
import { useFilteredData } from '@/lib/hooks'
import { FormatUtils } from '@/lib/utils'
import { Clock, TrendingDown, Calendar, AlertCircle } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, ScatterChart, Scatter
} from 'recharts'

export function AnalyticsView() {
  const { tasks } = useFilteredData()
  
  const timeStats = React.useMemo(() => {
    const validDelivery = tasks.filter(t => t.metrics.deliveryTime > 0)
    const avgDeliveryTime = validDelivery.length > 0
      ? validDelivery.reduce((sum, t) => sum + t.metrics.deliveryTime, 0) / validDelivery.length
      : 0
    const delayedTasks = tasks.filter(t => t.computed.isDelayed).length
    const totalEffort = tasks.reduce((sum, t) => sum + t.effort.total, 0)
    return {
      avgDeliveryTime,
      delayedTasks,
      totalEffort,
      validDeliveryCount: validDelivery.length,
      delayRate: (delayedTasks / (tasks.length || 1)) * 100
    }
  }, [tasks])
  
  const weeklyEffortData = React.useMemo(() => {
    const weekMap = new Map<string, number>()
    tasks.forEach(task => {
      if (task.week) {
        weekMap.set(task.week, (weekMap.get(task.week) || 0) + task.effort.total)
      }
    })
    return Array.from(weekMap.entries())
      .map(([week, effort]) => ({ week, effort }))
      .sort((a, b) => {
        if (a.week === '本周') return -1
        if (b.week === '本周') return 1
        return a.week.localeCompare(b.week, 'zh-CN')
      })
  }, [tasks])
  
  const scatterData = React.useMemo(() => {
    return tasks
      .filter(t => t.metrics.deliveryTime > 0 && t.effort.total > 0)
      .map(t => ({
        x: t.effort.total,
        y: t.metrics.deliveryTime,
        name: t.name,
      }))
  }, [tasks])
  
  return (
    <div className="space-y-6">
      {/* 关键时间指标 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent>
            <Stat
              label="平均交付时间"
              value={FormatUtils.effort(timeStats.avgDeliveryTime)}
              icon={<Clock className="w-5 h-5" />}
            />
            <div className="mt-3">
              <Badge variant={
                timeStats.avgDeliveryTime < 10 ? 'success' :
                timeStats.avgDeliveryTime < 20 ? 'warning' :
                'danger'
              }>
                {timeStats.avgDeliveryTime < 10 ? '优秀' :
                 timeStats.avgDeliveryTime < 20 ? '良好' :
                 '需改进'}
              </Badge>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent>
            <Stat
              label="延期任务"
              value={timeStats.delayedTasks}
              icon={<AlertCircle className="w-5 h-5" />}
            />
            <p className="text-xs text-muted-foreground mt-2">
              延期率 {FormatUtils.percent(timeStats.delayRate)}
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent>
            <Stat
              label="总工时"
              value={FormatUtils.effort(timeStats.totalEffort)}
              icon={<Calendar className="w-5 h-5" />}
            />
            <p className="text-xs text-muted-foreground mt-2">
              平均 {FormatUtils.effort(timeStats.totalEffort / (tasks.length || 1))}/任务
            </p>
          </CardContent>
        </Card>
      </div>
      
      {/* 图表区 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent>
            <h3 className="font-semibold text-foreground mb-4">周工时分布</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={weeklyEffortData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="week" />
                <YAxis />
                <RechartsTooltip />
                <Bar dataKey="effort" fill="#3B82F6" name="工时(天)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {scatterData.length > 0 && (
          <Card>
            <CardContent>
              <h3 className="font-semibold text-foreground mb-4">工时 vs 交付时间</h3>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="x" name="工时" unit="天" />
                  <YAxis dataKey="y" name="交付时间" unit="天" />
                  <RechartsTooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="任务" data={scatterData} fill="#3B82F6" />
                </ScatterChart>
              </ResponsiveContainer>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                横轴：预估工时 | 纵轴：实际交付时间
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
