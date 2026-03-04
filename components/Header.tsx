'use client'

import { BarChart3 } from 'lucide-react'

export function Header() {
  return (
    <header className="border-b border-border bg-white/95 backdrop-blur-sm sticky top-0 z-40">
      <div className="max-w-screen-xl mx-auto px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-foreground" strokeWidth={1.75} />
          <span className="font-semibold text-sm tracking-tight text-foreground">
            研发进度可视化
          </span>
        </div>

        <time className="hidden sm:block text-xs text-muted-foreground">
          {new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}
        </time>
      </div>
    </header>
  )
}
