import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Gantt Visualizer - 甘特图可视化',
  description: '优雅的项目排期可视化工具',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
