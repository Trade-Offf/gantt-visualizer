'use client'

import { useCallback, useState } from 'react'
import { Upload, FileSpreadsheet, Loader2 } from 'lucide-react'

interface FileUploadProps {
  onFileUpload: (file: File) => void
  isLoading: boolean
}

export default function FileUpload({ onFileUpload, isLoading }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true)
    }
  }, [])

  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      if (file.name.endsWith('.csv')) {
        onFileUpload(file)
      } else {
        alert('请上传 CSV 文件')
      }
    }
  }, [onFileUpload])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      onFileUpload(files[0])
    }
  }, [onFileUpload])

  return (
    <div className="flex items-center justify-center">
      <div className="w-full max-w-2xl">
        <div
          className={`
            relative rounded-3xl border-2 border-dashed transition-all duration-300 ease-out
            ${isDragging 
              ? 'border-apple-blue bg-apple-blue/5 scale-105' 
              : 'border-apple-gray-300 hover:border-apple-gray-400 hover:bg-apple-gray-50/50'
            }
            ${isLoading ? 'pointer-events-none opacity-60' : ''}
          `}
          onDragEnter={handleDragIn}
          onDragLeave={handleDragOut}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept=".csv"
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isLoading}
          />
          
          <div className="py-20 px-8 text-center">
            {isLoading ? (
              <div className="animate-scale-in">
                <Loader2 className="w-16 h-16 mx-auto text-apple-blue animate-spin" strokeWidth={2} />
                <p className="mt-6 text-lg font-medium text-apple-gray-700">
                  正在解析数据...
                </p>
              </div>
            ) : (
              <>
                <div className={`transition-all duration-300 ${isDragging ? 'scale-110' : 'scale-100'}`}>
                  <div className="relative w-20 h-20 mx-auto mb-6">
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-apple-blue/20 to-blue-600/20 blur-xl"></div>
                    <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-apple-blue to-blue-600 flex items-center justify-center apple-shadow-lg">
                      {isDragging ? (
                        <Upload className="w-10 h-10 text-white animate-bounce" strokeWidth={2} />
                      ) : (
                        <FileSpreadsheet className="w-10 h-10 text-white" strokeWidth={2} />
                      )}
                    </div>
                  </div>
                </div>

                <h2 className="text-2xl font-semibold text-apple-gray-900 mb-3">
                  {isDragging ? '放开以上传' : '拖拽 CSV 文件到这里'}
                </h2>
                
                <p className="text-base text-apple-gray-600 mb-8">
                  或点击选择文件
                </p>

                <div className="inline-flex items-center space-x-2 px-6 py-3 bg-apple-blue text-white rounded-full font-medium hover:bg-blue-600 transition-colors apple-shadow">
                  <Upload className="w-5 h-5" strokeWidth={2} />
                  <span>选择文件</span>
                </div>

                <div className="mt-10 pt-8 border-t border-apple-gray-200">
                  <p className="text-sm text-apple-gray-500">
                    支持包含任务排期信息的 CSV 文件
                  </p>
                  <p className="text-xs text-apple-gray-400 mt-2">
                    需要包含：需求、开发负责人、开发开始/完成、测试时间等字段
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
