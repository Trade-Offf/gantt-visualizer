'use client'

import { Calendar } from 'lucide-react'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 glass border-b border-apple-gray-200/50">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-apple-blue to-blue-600 flex items-center justify-center apple-shadow">
              <Calendar className="w-6 h-6 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-apple-gray-900 tracking-tight">
                Gantt Visualizer
              </h1>
              <p className="text-sm text-apple-gray-500 mt-0.5">
                优雅的项目排期可视化工具
              </p>
            </div>
          </div>
          
          <div className="hidden sm:block">
            <div className="text-right">
              <div className="text-sm font-medium text-apple-gray-700">
                {new Date().toLocaleDateString('zh-CN', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  weekday: 'long'
                })}
              </div>
              <div className="text-xs text-apple-gray-500 mt-0.5">
                本周 + 下周工作日排期
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
