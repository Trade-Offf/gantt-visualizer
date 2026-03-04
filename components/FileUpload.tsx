'use client'

import { useCallback, useState } from 'react'
import { Upload, Loader2, CheckCircle2, Bug } from 'lucide-react'
import { useDataStore } from '@/lib/hooks'
import { cn } from '@/lib/utils'

/* ─── 单个上传区 ─── */
interface DropZoneProps {
  label: string
  hint: string
  required?: boolean
  uploaded?: boolean
  isLoading?: boolean
  onFileSelect: (file: File) => void
}

function DropZone({ label, hint, required, uploaded, isLoading, onFileSelect }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDrag = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation() }, [])
  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    if (e.dataTransfer.items?.length > 0) setIsDragging(true)
  }, [])
  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIsDragging(false)
  }, [])
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file?.name.endsWith('.csv')) onFileSelect(file)
    else if (file) alert('请上传 CSV 文件')
  }, [onFileSelect])
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFileSelect(file)
    e.target.value = ''   // 允许重复选同一文件
  }, [onFileSelect])

  return (
    <div
      className={cn(
        'relative rounded-xl border-2 border-dashed transition-colors flex-1',
        uploaded ? 'border-emerald-300 bg-emerald-50/50' :
        isDragging ? 'border-foreground bg-muted/40' : 'border-border hover:border-muted-foreground/50',
        isLoading && 'pointer-events-none opacity-60'
      )}
      onDragEnter={handleDragIn}
      onDragLeave={handleDragOut}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept=".csv"
        onChange={handleChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        disabled={isLoading}
      />
      <div className="py-10 px-6 flex flex-col items-center text-center gap-3">
        {isLoading ? (
          <>
            <Loader2 className="w-7 h-7 text-muted-foreground animate-spin" strokeWidth={1.5} />
            <p className="text-sm text-muted-foreground">解析中…</p>
          </>
        ) : uploaded ? (
          <>
            <CheckCircle2 className="w-7 h-7 text-emerald-500" strokeWidth={1.5} />
            <p className="text-sm font-medium text-emerald-700">已上传</p>
            <p className="text-xs text-muted-foreground">点击或拖入重新上传</p>
          </>
        ) : (
          <>
            <div className={cn(
              'w-9 h-9 rounded-lg border border-border flex items-center justify-center transition-colors',
              isDragging ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground'
            )}>
              <Upload className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                {label}
                {required && <span className="text-destructive ml-1">*</span>}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ─── 主组件（落地页使用） ─── */
interface FileUploadProps {
  onMainSelect: (file: File) => void
  onBugSelect: (file: File) => void
}

export function FileUpload({ onMainSelect, onBugSelect }: FileUploadProps) {
  const isLoading    = useDataStore(state => state.isLoading)
  const isBugLoading = useDataStore(state => state.isBugLoading)
  const hasBugData   = useDataStore(state => state.hasBugData)
  const data         = useDataStore(state => state.data)

  return (
    <div className="space-y-3">
      <div className="flex gap-4">
        <DropZone
          label="研发进度表"
          hint="拖入或点击选择 CSV"
          required
          uploaded={!!data}
          isLoading={isLoading}
          onFileSelect={onMainSelect}
        />
        <DropZone
          label="Bug 列表"
          hint="需求bug列表 CSV（选填）"
          uploaded={hasBugData}
          isLoading={isBugLoading}
          onFileSelect={onBugSelect}
        />
      </div>
      <p className="text-xs text-muted-foreground text-center">
        先上传研发进度表，Bug 列表可选填以获得更准确的 Bug 统计
      </p>
    </div>
  )
}

/* ─── 数据页内嵌的紧凑 Bug 上传区（已有数据后使用） ─── */
interface BugUploadBadgeProps {
  onBugSelect: (file: File) => void
}

export function BugUploadBadge({ onBugSelect }: BugUploadBadgeProps) {
  const isBugLoading = useDataStore(state => state.isBugLoading)
  const hasBugData   = useDataStore(state => state.hasBugData)
  const [isDragging, setIsDragging] = useState(false)

  const handleDrag = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation() }, [])
  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIsDragging(true)
  }, [])
  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIsDragging(false)
  }, [])
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file?.name.endsWith('.csv')) onBugSelect(file)
    else if (file) alert('请上传 CSV 文件')
  }, [onBugSelect])
  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onBugSelect(file)
    e.target.value = ''
  }, [onBugSelect])

  return (
    <div
      className={cn(
        'relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs transition-colors cursor-pointer',
        hasBugData
          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          : isDragging
          ? 'border-foreground bg-muted'
          : 'border-border bg-background text-muted-foreground hover:text-foreground hover:border-muted-foreground/50',
        isBugLoading && 'pointer-events-none opacity-60'
      )}
      onDragEnter={handleDragIn}
      onDragLeave={handleDragOut}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept=".csv"
        onChange={handleChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        disabled={isBugLoading}
      />
      {isBugLoading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : hasBugData ? (
        <CheckCircle2 className="w-3.5 h-3.5" />
      ) : (
        <Bug className="w-3.5 h-3.5" />
      )}
      <span>{hasBugData ? 'Bug 表已加载' : '上传 Bug 表'}</span>
    </div>
  )
}
