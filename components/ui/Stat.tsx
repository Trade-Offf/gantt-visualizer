import React from 'react'
import { cn } from '@/lib/utils'

interface StatProps {
  label: string
  value: string | number
  icon?: React.ReactNode
  change?: {
    value: number
    label: string
  }
  className?: string
}

export function Stat({ label, value, icon, change, className }: StatProps) {
  return (
    <div className={cn('', className)}>
      <div className="flex items-center gap-2 mb-1">
        {icon && <span className="text-apple-gray-400">{icon}</span>}
        <p className="text-sm text-apple-gray-600">{label}</p>
      </div>
      <p className="text-2xl font-semibold text-apple-gray-900">{value}</p>
      {change && (
        <p className={cn(
          'text-xs mt-1',
          change.value > 0 ? 'text-green-600' : 
          change.value < 0 ? 'text-red-600' : 
          'text-apple-gray-500'
        )}>
          {change.value > 0 && '+'}
          {change.value}% {change.label}
        </p>
      )}
    </div>
  )
}
