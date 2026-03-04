'use client'

import React from 'react'
import { Button } from '@/components/ui'
import { useExport, useFilteredData } from '@/lib/hooks'
import { FileJson, FileSpreadsheet } from 'lucide-react'

export function ExportPanel() {
  const { exportJSON, exportCSV, exportExcel } = useExport()
  const { tasks } = useFilteredData()
  
  const handleExportJSON = () => {
    exportJSON(tasks, 'tasks-data.json')
  }
  
  const handleExportCSV = () => {
    exportCSV(tasks, 'tasks-export.csv')
  }
  
  const handleExportExcel = () => {
    exportExcel(tasks, 'tasks-export.xls')
  }
  
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={handleExportJSON}>
        <FileJson className="w-4 h-4" /> 导出 JSON
      </Button>
      <Button variant="outline" size="sm" onClick={handleExportCSV}>
        <FileSpreadsheet className="w-4 h-4" /> 导出 CSV
      </Button>
      <Button variant="outline" size="sm" onClick={handleExportExcel}>
        <FileSpreadsheet className="w-4 h-4" /> 导出 Excel
      </Button>
    </div>
  )
}
