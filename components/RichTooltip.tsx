'use client'

import { ReactNode, useState } from 'react'
import { Clock } from 'lucide-react'

interface RichTooltipProps {
  taskName: string
  persons: string[]
  hours: number
  children: ReactNode
  position?: 'top' | 'bottom'
}

// 为人员生成颜色（基于名字的 hash）
function getPersonColor(name: string): string {
  if (!name) return 'bg-gray-500'
  
  const colors = [
    'bg-blue-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-teal-500',
    'bg-cyan-500',
    'bg-indigo-500',
  ]
  
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  return colors[Math.abs(hash) % colors.length]
}

// 获取人员首字母
function getPersonInitial(name: string): string {
  if (!name) return '?'
  return name.charAt(0).toUpperCase()
}

export default function RichTooltip({ taskName, persons, hours, children, position = 'top' }: RichTooltipProps) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div 
      className="relative inline-block w-full"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div 
          className={`absolute z-[999] left-0 ${position === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2'} pointer-events-none`}
          style={{ minWidth: '200px', maxWidth: '350px' }}
        >
          <div className="bg-gray-900/95 backdrop-blur-md rounded-lg shadow-xl p-3 text-white">
            {/* 任务名称 */}
            <div className="font-semibold text-sm mb-2 break-words">
              {taskName}
            </div>
            
            {/* 人员列表 - 用彩色头像 */}
            <div className="flex flex-wrap gap-1.5 mb-2">
              {persons.filter(Boolean).map((person, idx) => {
                const personName = person.split(',')[0].trim()
                return (
                  <div key={idx} className="flex items-center gap-1.5 bg-white/10 rounded-full pl-0.5 pr-2 py-0.5">
                    <div className={`w-5 h-5 rounded-full ${getPersonColor(personName)} flex items-center justify-center text-white text-[9px] font-bold shadow-sm`}>
                      {getPersonInitial(personName)}
                    </div>
                    <span className="text-xs">{personName}</span>
                  </div>
                )
              })}
            </div>
            
            {/* 工时 */}
            <div className="flex items-center gap-1 text-xs opacity-90">
              <Clock className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{hours.toFixed(1)} 天</span>
            </div>
          </div>
          {/* 箭头 */}
          <div className={`absolute left-4 ${position === 'bottom' ? '-top-1' : '-bottom-1'} w-2 h-2 bg-gray-900/95 transform rotate-45`}></div>
        </div>
      )}
    </div>
  )
}
