import React from 'react'
import { cn } from '@/lib/utils'

interface DividerProps {
  label?: string
  className?: string
}

export function Divider({ label, className }: DividerProps) {
  if (label) {
    return (
      <div className={cn('flex items-center gap-4 my-6', className)}>
        <div className="flex-1 h-px bg-apple-gray-200" />
        <span className="text-sm text-apple-gray-500">{label}</span>
        <div className="flex-1 h-px bg-apple-gray-200" />
      </div>
    )
  }
  
  return <div className={cn('h-px bg-apple-gray-200 my-6', className)} />
}
