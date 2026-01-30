'use client'

import { useState, useCallback } from 'react'
import { Upload } from 'lucide-react'
import Papa from 'papaparse'
import FileUpload from '@/components/FileUpload'
import GanttChart from '@/components/GanttChart'
import FilterBar from '@/components/FilterBar'
import Header from '@/components/Header'
import { TaskData, FilterState } from '@/types'

export default function Home() {
  const [data, setData] = useState<TaskData[]>([])
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    person: '',
    role: 'all',
    timeRange: '7days',
    filterWeekend: false,
  })
  const [isLoading, setIsLoading] = useState(false)

  const handleFileUpload = useCallback((file: File) => {
    setIsLoading(true)
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete: (results) => {
        setData(results.data as TaskData[])
        setIsLoading(false)
      },
      error: (error) => {
        console.error('解析 CSV 失败:', error)
        setIsLoading(false)
      }
    })
  }, [])

  const filteredData = data.filter(task => {
    // 搜索过滤（模糊搜索）
    if (filters.search) {
      const searchLower = filters.search.toLowerCase()
      const taskName = (task['需求'] || '').toLowerCase()
      const devPerson = (task['开发负责人'] || '').toLowerCase()
      const testPerson = (task['测试负责人'] || '').toLowerCase()
      const project = (task['所属业务需求'] || '').toLowerCase()
      
      if (!taskName.includes(searchLower) && 
          !devPerson.includes(searchLower) && 
          !testPerson.includes(searchLower) &&
          !project.includes(searchLower)) {
        return false
      }
    }

    // 人员过滤
    if (filters.person) {
      const hasPerson = 
        (task['开发负责人'] && task['开发负责人'].includes(filters.person)) ||
        (task['测试负责人'] && task['测试负责人'].includes(filters.person))
      if (!hasPerson) return false
    }

    // 角色过滤
    if (filters.role !== 'all') {
      if (filters.role === '开发负责人' && !task['开发负责人']) return false
      if (filters.role === '测试负责人' && !task['测试负责人']) return false
    }

    // 周过滤
    const week = task['周'] || ''
    return week.includes('本周') || week.includes('下周')
  })

  return (
    <main className="min-h-screen bg-gradient-to-br from-apple-gray-50 via-white to-apple-gray-50">
      <Header />
      
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {data.length === 0 ? (
          <div className="mt-20">
            <FileUpload onFileUpload={handleFileUpload} isLoading={isLoading} />
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            <FilterBar 
              data={data} 
              filters={filters} 
              onFilterChange={setFilters}
              onReset={() => {
                setData([])
                setFilters({ search: '', person: '', role: 'all', timeRange: '7days', filterWeekend: false })
              }}
            />
            
            <GanttChart data={filteredData} timeRange={filters.timeRange} filterWeekend={filters.filterWeekend} />
          </div>
        )}
      </div>
    </main>
  )
}
