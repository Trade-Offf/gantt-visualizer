'use client'

import React from 'react'
import Papa from 'papaparse'
import { useDataStore } from '@/lib/hooks'
import { dataProcessor } from '@/lib/dataProcessor'
import { CSVRawData, BugRawData } from '@/types'
import { FileUpload, BugUploadBadge } from '@/components/FileUpload'
import { Header } from '@/components/Header'
import { FilterBar } from '@/components/FilterBar'
import { Navigation } from '@/components/Navigation'
import { ExportPanel } from '@/components/ExportPanel'
import {
  Dashboard,
  EnhancedGantt,
  PeopleView,
  QualityView,
  AnalyticsView,
} from '@/components/views'
import {
  BarChart3,
  GanttChart,
  Users,
  Bug,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react'

const features = [
  { icon: BarChart3, title: '全局仪表盘', desc: '关键指标一览，风险任务自动识别与预警' },
  { icon: GanttChart, title: '增强甘特图', desc: '项目分组、多阶段时间线，Bug 与阻塞标记' },
  { icon: Users, title: '人员负载', desc: '工作量分布、效率追踪、超负荷预警' },
  // { icon: Bug, title: '质量分析', desc: 'Bug 分布、修复率、团队质量横向对比' },   // 暂隐
  // { icon: TrendingUp, title: '时间分析', desc: '交付周期、流动效率、延期趋势' }, // 暂隐
]

export default function Home() {
  const data              = useDataStore(state => state.data)
  const hasBugData        = useDataStore(state => state.hasBugData)
  const setData           = useDataStore(state => state.setData)
  const setIsLoading      = useDataStore(state => state.setIsLoading)
  const setBugMergedData  = useDataStore(state => state.setBugMergedData)
  const setIsBugLoading   = useDataStore(state => state.setIsBugLoading)
  const currentView       = useDataStore(state => state.currentView)
  const clearData         = useDataStore(state => state.clearData)

  // 控制是否进入分析页：需用户主动点击「开始分析」
  const [showAnalysis, setShowAnalysis] = React.useState(false)

  // 重上传主表时回到确认页
  const handleReset = () => { clearData(); setShowAnalysis(false) }

  // 当前最新的 ProcessedData（上传 Bug 表后会被替换）
  // 用 ref 存一份原始 processedData 以便 Bug 表重传时能重新 merge
  const latestBaseData = React.useRef<ReturnType<typeof dataProcessor.processCSV> | null>(null)

  const handleMainUpload = (file: File) => {
    setIsLoading(true)
    Papa.parse(file, {
      header: true,
      encoding: 'UTF-8',
      complete: (results) => {
        try {
          const rawData = results.data as CSVRawData[]
          const processedData = dataProcessor.processCSV(rawData)
          latestBaseData.current = processedData
          setData(processedData)
        } catch (error) {
          console.error('数据处理失败:', error)
          alert('数据处理失败，请检查 CSV 文件格式')
        } finally {
          setIsLoading(false)
        }
      },
      error: () => {
        alert('CSV 文件解析失败')
        setIsLoading(false)
      },
    })
  }

  const handleBugUpload = (file: File) => {
    const base = latestBaseData.current
    if (!base) {
      alert('请先上传研发进度表')
      return
    }
    setIsBugLoading(true)
    Papa.parse(file, {
      header: true,
      encoding: 'UTF-8',
      complete: (results) => {
        try {
          const rawData = results.data as BugRawData[]
          const bugMap = dataProcessor.processBugCSV(rawData)
          const merged = dataProcessor.mergeBugData(base, bugMap)
          const personOpenBugs = dataProcessor.getPersonOpenBugs(rawData)
          setBugMergedData(merged, personOpenBugs)
        } catch (error) {
          console.error('Bug 表处理失败:', error)
          alert('Bug 表处理失败，请检查 CSV 文件格式')
        } finally {
          setIsBugLoading(false)
        }
      },
      error: () => {
        alert('Bug CSV 文件解析失败')
        setIsBugLoading(false)
      },
    })
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':  return <Dashboard />
      case 'gantt':      return <EnhancedGantt />
      case 'people':     return <PeopleView />
      case 'quality':    return <QualityView />
      case 'analytics':  return <AnalyticsView />
      default:           return <Dashboard />
    }
  }

  /* ── 落地页（上传 + 确认） ── */
  if (!data || !showAnalysis) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <main className="max-w-3xl mx-auto px-6 pt-20 pb-32">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground mb-3">
              上传进度表，开始分析
            </h2>
            <p className="text-muted-foreground">
              先上传研发进度表（必填），Bug 列表可选填以获得更准确的 Bug 统计
            </p>
          </div>

          <FileUpload onMainSelect={handleMainUpload} onBugSelect={handleBugUpload} />

          {/* 上传状态 + 开始分析按钮 */}
          {data && (
            <div className="mt-6 p-4 rounded-xl border border-border bg-muted/30 space-y-3">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                  <span>研发进度表已加载（{data.tasks.length} 条任务）</span>
                </div>
                {hasBugData ? (
                  <div className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                    <span>Bug 列表已加载</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">Bug 列表未上传（可选）</span>
                )}
              </div>
              <button
                onClick={() => setShowAnalysis(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-foreground text-background text-sm font-medium hover:bg-foreground/90 transition-colors"
              >
                开始分析
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          )}

          {/* 功能列表 */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-3 gap-px bg-border rounded-xl overflow-hidden border border-border">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white p-5 group">
                <Icon className="w-4 h-4 text-muted-foreground mb-3 group-hover:text-foreground transition-colors" strokeWidth={1.5} />
                <p className="text-sm font-medium text-foreground mb-1">{title}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
    )
  }

  /* ── 数据页 ── */
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="border-b border-border">
        <div className="max-w-screen-xl mx-auto px-6">
          <Navigation />
        </div>
      </div>

      <main className="max-w-screen-xl mx-auto px-6 py-6 space-y-4">
        <FilterBar onReset={handleReset} />
        <div className="flex items-center justify-between">
          <BugUploadBadge onBugSelect={handleBugUpload} />
          <ExportPanel />
        </div>
        <div id="main-content">
          {renderView()}
        </div>
      </main>
    </div>
  )
}
