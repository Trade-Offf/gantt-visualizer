import { create } from 'zustand'
import { ProcessedData, FilterState, ViewType } from '@/types'

/**
 * 数据Store
 */
interface DataStore {
  // 主表数据
  data: ProcessedData | null
  setData: (data: ProcessedData) => void
  clearData: () => void

  // Bug 表数据（已合并后的最终 ProcessedData，带真实 Bug 统计）
  hasBugData: boolean
  /** 每人未解决 Bug 数（Bug 表加载时，按 测试/开发 归属统计 待修复） */
  personOpenBugs: Record<string, number>
  setBugMergedData: (data: ProcessedData, personOpenBugs?: Record<string, number>) => void
  clearBugData: () => void

  // 筛选
  filters: FilterState
  setFilters: (filters: Partial<FilterState>) => void
  resetFilters: () => void
  
  // 视图
  currentView: ViewType
  setCurrentView: (view: ViewType) => void
  
  // 选中的任务
  selectedTaskId: string | null
  setSelectedTaskId: (id: string | null) => void
  
  // 侧边栏
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  
  // 加载状态
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  isBugLoading: boolean
  setIsBugLoading: (loading: boolean) => void
}

const initialFilters: FilterState = {
  search: '',
  person: '',
  team: '',
  project: '',
  status: '',
  week: '',
  month: '',
  hasBugs: false,
  isBlocked: false,
  isDelayed: false
}

export const useDataStore = create<DataStore>((set) => ({
  // 主表数据
  data: null,
  setData: (data) => set({ data, hasBugData: false, personOpenBugs: {} }),
  clearData: () => set({ data: null, hasBugData: false, personOpenBugs: {} }),

  // Bug 表
  hasBugData: false,
  personOpenBugs: {},
  setBugMergedData: (data, personOpenBugs = {}) => set({ data, hasBugData: true, personOpenBugs }),
  clearBugData: () => set({ hasBugData: false, personOpenBugs: {} }),

  // 筛选
  filters: initialFilters,
  setFilters: (newFilters) =>
    set((state) => ({
      filters: { ...state.filters, ...newFilters }
    })),
  resetFilters: () => set({ filters: initialFilters }),

  // 视图
  currentView: 'dashboard',
  setCurrentView: (view) => set({ currentView: view }),

  // 选中的任务
  selectedTaskId: null,
  setSelectedTaskId: (id) => set({ selectedTaskId: id }),

  // 侧边栏
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // 加载状态
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  isBugLoading: false,
  setIsBugLoading: (loading) => set({ isBugLoading: loading }),
}))
