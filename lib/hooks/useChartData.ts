import { useMemo } from 'react'
import { ProcessedTask, ChartData } from '@/types'

/**
 * 图表数据Hook
 */
export function useChartData(tasks: ProcessedTask[]) {
  // 状态分布
  const statusChartData = useMemo((): ChartData => {
    const statusCount: Record<string, number> = {}
    
    tasks.forEach(task => {
      statusCount[task.status] = (statusCount[task.status] || 0) + 1
    })
    
    return {
      labels: Object.keys(statusCount),
      datasets: [{
        label: '任务数',
        data: Object.values(statusCount),
        backgroundColor: [
          '#93C5FD', '#A5B4FC', '#C4B5FD', 
          '#F9A8D4', '#FCA5A5', '#FCD34D'
        ]
      }]
    }
  }, [tasks])
  
  // 工时分布
  const effortChartData = useMemo((): ChartData => {
    const effortByRole: Record<string, number> = {}
    
    tasks.forEach(task => {
      if (task.effort.frontend > 0) effortByRole['前端'] = (effortByRole['前端'] || 0) + task.effort.frontend
      if (task.effort.backend > 0) effortByRole['后端'] = (effortByRole['后端'] || 0) + task.effort.backend
      if (task.effort.app > 0) effortByRole['APP'] = (effortByRole['APP'] || 0) + task.effort.app
      if (task.effort.test > 0) effortByRole['测试'] = (effortByRole['测试'] || 0) + task.effort.test
      if (task.effort.ui > 0) effortByRole['UI'] = (effortByRole['UI'] || 0) + task.effort.ui
    })
    
    return {
      labels: Object.keys(effortByRole),
      datasets: [{
        label: '工时（天）',
        data: Object.values(effortByRole),
        backgroundColor: [
          '#3B82F6', '#8B5CF6', '#EC4899', 
          '#10B981', '#F59E0B'
        ]
      }]
    }
  }, [tasks])
  
  // Bug趋势
  const bugTrendData = useMemo((): ChartData => {
    const bugsByWeek: Record<string, number> = {}
    
    tasks.forEach(task => {
      if (task.week) {
        bugsByWeek[task.week] = (bugsByWeek[task.week] || 0) + task.quality.bugCount
      }
    })
    
    const weeks = Object.keys(bugsByWeek).sort()
    
    return {
      labels: weeks,
      datasets: [{
        label: 'Bug数',
        data: weeks.map(w => bugsByWeek[w]),
        borderColor: '#EF4444',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        fill: true
      }]
    }
  }, [tasks])
  
  // 团队对比
  const teamComparisonData = useMemo((): ChartData => {
    const teamData: Record<string, { tasks: number; effort: number; bugs: number }> = {}
    
    tasks.forEach(task => {
      if (!task.team) return
      
      if (!teamData[task.team]) {
        teamData[task.team] = { tasks: 0, effort: 0, bugs: 0 }
      }
      
      teamData[task.team].tasks++
      teamData[task.team].effort += task.effort.total
      teamData[task.team].bugs += task.quality.bugCount
    })
    
    const teams = Object.keys(teamData)
    
    return {
      labels: teams,
      datasets: [
        {
          label: '任务数',
          data: teams.map(t => teamData[t].tasks),
          backgroundColor: '#3B82F6'
        },
        {
          label: '工时',
          data: teams.map(t => teamData[t].effort),
          backgroundColor: '#8B5CF6'
        },
        {
          label: 'Bug数',
          data: teams.map(t => teamData[t].bugs),
          backgroundColor: '#EF4444'
        }
      ]
    }
  }, [tasks])
  
  return {
    statusChartData,
    effortChartData,
    bugTrendData,
    teamComparisonData
  }
}
