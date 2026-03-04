import { useCallback } from 'react'
import { ProcessedTask, ExportOptions } from '@/types'

/**
 * 导出功能Hook
 */
export function useExport() {
  /**
   * 导出为JSON
   */
  const exportJSON = useCallback((data: any, fileName: string = 'data.json') => {
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    downloadBlob(blob, fileName)
  }, [])
  
  /**
   * 导出为CSV
   */
  const exportCSV = useCallback((tasks: ProcessedTask[], fileName: string = 'tasks.csv') => {
    const headers = [
      '需求', '所属项目', '开发负责人', '测试负责人', '状态',
      '总工时', 'Bug数', '留存Bug', '周', '组别'
    ]
    
    const rows = tasks.map(task => [
      task.name,
      task.project,
      task.devPeople.join(', '),
      task.testPeople.join(', '),
      task.status,
      task.effort.total,
      task.quality.bugCount,
      task.quality.remainingBugs,
      task.week,
      task.team
    ])
    
    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')
    
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    downloadBlob(blob, fileName)
  }, [])
  
  /**
   * 导出为Excel (HTML table)
   */
  const exportExcel = useCallback((tasks: ProcessedTask[], fileName: string = 'tasks.xls') => {
    const headers = [
      '需求', '所属项目', '开发负责人', '测试负责人', '状态',
      '总工时', 'Bug数', '留存Bug', '周', '组别'
    ]
    
    let html = '<table border="1">'
    html += '<thead><tr>' + headers.map(h => `<th>${h}</th>`).join('') + '</tr></thead>'
    html += '<tbody>'
    
    tasks.forEach(task => {
      html += '<tr>'
      html += `<td>${task.name}</td>`
      html += `<td>${task.project}</td>`
      html += `<td>${task.devPeople.join(', ')}</td>`
      html += `<td>${task.testPeople.join(', ')}</td>`
      html += `<td>${task.status}</td>`
      html += `<td>${task.effort.total}</td>`
      html += `<td>${task.quality.bugCount}</td>`
      html += `<td>${task.quality.remainingBugs}</td>`
      html += `<td>${task.week}</td>`
      html += `<td>${task.team}</td>`
      html += '</tr>'
    })
    
    html += '</tbody></table>'
    
    const blob = new Blob([html], { type: 'application/vnd.ms-excel' })
    downloadBlob(blob, fileName)
  }, [])
  
  /**
   * 导出为PNG（需要html2canvas库）
   * @param isCard - 是否为人员卡片导出，卡片用深色背景和 useCORS 保证与页面一致
   */
  const exportPNG = useCallback(async (
    elementId: string,
    fileName: string = 'chart.png',
    isCard?: boolean
  ) => {
    const element = document.getElementById(elementId)
    if (!element) {
      console.error('Element not found:', elementId)
      return
    }
    
    try {
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(element, {
        backgroundColor: isCard ? '#1e293b' : '#ffffff',
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
      })
      
      canvas.toBlob(blob => {
        if (blob) {
          downloadBlob(blob, fileName)
        }
      })
    } catch (error) {
      console.error('导出PNG失败:', error)
    }
  }, [])
  
  /**
   * 下载Blob
   */
  const downloadBlob = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }
  
  return {
    exportJSON,
    exportCSV,
    exportExcel,
    exportPNG
  }
}
