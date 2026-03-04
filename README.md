# 研发进度甘特图可视化系统

> 基于 Next.js + TypeScript 打造的现代化、全功能项目管理可视化工具

![](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)
![](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![](https://img.shields.io/badge/TailwindCSS-3-38bdf8?style=flat-square&logo=tailwind-css)

## ✨ 核心功能

### 📊 全局仪表盘 (Dashboard)
- **关键指标一览**: 总任务数、进行中任务、Bug统计、风险任务
- **项目完成度**: 实时进度条与完成率
- **风险预警系统**: 自动识别高风险任务（高Bug、延期、阻塞）
- **本周关键任务**: 重点追踪本周待办事项
- **项目健康度**: 多维度评估项目状态

### 📅 增强甘特图 (Enhanced Gantt)
- **项目分组展示**: 按所属项目自动分组
- **多阶段可视化**: 开发/测试/验收/主网全流程展示
- **时间轴对齐**: 精确到双周工作日（排除周末）
- **风险标识**: Bug数量、阻塞状态、延期标记
- **今日高亮**: 当前日期醒目标注
- **悬浮详情**: 鼠标hover查看任务详细信息

### 👥 人员视图 (People View)
- **工作负载分析**: 实时计算每个人的工作饱和度
- **技能分布**: 自动识别前端/后端/测试等技能占比
- **效率追踪**: 平均流动效率、交付时间统计
- **超负荷预警**: 自动标识工作量过大的成员
- **进行中任务**: 展示个人当前任务列表及进度

### 📦 项目视图 (Project View)
- **健康度评估**: 从进度、质量、效率三个维度综合评分
- **健康度因子**: 详细展示各评分维度的具体情况
- **风险列表**: 项目级风险自动汇总
- **团队成员**: 开发/测试人员列表
- **任务预览**: 项目内所有任务一览

### 🐛 质量分析视图 (Quality View)
- **Bug统计**: 总Bug数、留存Bug、Bug修复率
- **Bug分布图**: 饼图展示Bug分布情况
- **团队对比**: 各团队Bug统计（已修复/留存）
- **Bug密度排行**: Top 10高Bug密度任务
- **质量洞察**: 自动生成质量分析建议

### ⏱️ 时间分析视图 (Analytics View)
- **交付时间统计**: 平均交付时间、最快/最慢任务排行
- **流动效率分析**: 效率分布、效率趋势
- **延期率追踪**: 延期任务数量与延期率
- **周工时趋势**: 按周统计工时分布
- **散点图分析**: 工时 vs 交付时间关系可视化
- **智能洞察**: 自动识别效率瓶颈并给出改进建议

## 🎨 设计特色

### Apple风格设计语言
- **Glassmorphism**: 毛玻璃效果，通透感十足
- **精致阴影**: 多层次、柔和的投影系统
- **流畅动画**: Framer Motion驱动的丝滑过渡
- **SF Pro字体**: 统一的苹果设计字体
- **蓝灰色调**: 高级、专业的配色方案

### 交互体验
- **拖拽上传**: 支持CSV文件拖拽导入
- **模糊搜索**: 智能搜索任务、项目、人员
- **多维筛选**: 8个维度的组合筛选
- **一键导出**: JSON/CSV/Excel/PNG多格式导出
- **响应式布局**: 完美适配桌面/平板/移动端

## 🚀 快速开始

### 1. 安装依赖

```bash
cd gantt-visualizer
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

### 3. 打开浏览器

访问 [http://localhost:3000](http://localhost:3000)

### 4. 上传CSV文件

将你的项目进度表CSV文件拖拽到页面中，即可开始使用！

## 📋 CSV文件格式要求

系统支持包含以下字段的CSV文件（至少需要"需求"和"开发负责人"字段）：

### 必需字段
- `需求`: 任务名称
- `开发负责人`: 开发人员（支持多人，逗号分隔）

### 推荐字段
- `所属业务需求`: 项目名称
- `测试负责人`: 测试人员
- `状态`: 任务状态（待排期/研发中/测试中/已验收等）
- `周`: 所属周（如"本周"、"下周"）
- `组别`: 团队名称
- `bug数`: Bug数量
- `留存BUG数`: 未修复Bug数
- `流动效率`: 流动效率百分比
- `阻碍`: 阻塞原因

### 时间字段
- `开发开始`, `开发完成`: 开发时间
- `提测时间`, `测试开始`, `测试完成`: 测试时间
- `验收完成`, `主网`: 验收与上线时间

### 工时字段
- `前端`, `后端`, `APP`, `测试`, `UI`等: 各角色工时
- `研发工时`: 总工时

### 示例CSV

```csv
需求,所属业务需求,开发负责人,测试负责人,状态,周,组别,bug数,前端,后端,测试,开发开始,开发完成,提测时间
用户登录功能,用户管理系统,张三,李四,研发中,本周,A组,2,2,3,1,2026/01/20,2026/01/25,2026/01/26
订单查询接口,订单系统,王五、赵六,孙七,测试中,本周,B组,5,0,5,2,2026/01/15,2026/01/22,2026/01/23
```

## 🛠️ 技术栈

### 核心框架
- **Next.js 14** - React全栈框架（App Router）
- **React 18** - UI框架
- **TypeScript 5** - 类型安全

### 样式方案
- **Tailwind CSS 3** - 原子化CSS框架
- **Framer Motion** - 动画库

### 数据处理
- **PapaParse** - CSV解析
- **Zustand** - 状态管理
- **Recharts** - 图表库

### 工具库
- **Lucide React** - 图标库
- **html2canvas** - 图片导出

## 📦 项目结构

```
gantt-visualizer/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # 根布局
│   ├── page.tsx                 # 主页面
│   └── globals.css              # 全局样式
├── components/                   # React组件
│   ├── ui/                      # 基础UI组件（13个）
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Input.tsx
│   │   ├── Select.tsx
│   │   ├── Badge.tsx
│   │   ├── Progress.tsx
│   │   ├── Stat.tsx
│   │   ├── Tabs.tsx
│   │   ├── Modal.tsx
│   │   ├── Tooltip.tsx
│   │   ├── Skeleton.tsx
│   │   ├── EmptyState.tsx
│   │   └── Divider.tsx
│   ├── views/                   # 6大视图
│   │   ├── Dashboard.tsx        # 仪表盘
│   │   ├── EnhancedGantt.tsx    # 增强甘特图
│   │   ├── PeopleView.tsx       # 人员视图
│   │   ├── ProjectView.tsx      # 项目视图
│   │   ├── QualityView.tsx      # 质量分析
│   │   └── AnalyticsView.tsx    # 时间分析
│   ├── Header.tsx               # 页头组件
│   ├── FileUpload.tsx           # 文件上传
│   ├── FilterBar.tsx            # 筛选栏
│   ├── Navigation.tsx           # 导航栏
│   └── ExportPanel.tsx          # 导出面板
├── lib/                         # 核心逻辑
│   ├── dataProcessor.ts         # 数据处理引擎
│   ├── utils.ts                 # 工具函数
│   └── hooks/                   # 自定义Hooks
│       ├── useDataStore.ts      # 数据状态管理
│       ├── useFilteredData.ts   # 数据筛选
│       ├── useChartData.ts      # 图表数据
│       └── useExport.ts         # 导出功能
├── types/                       # TypeScript类型定义
│   └── index.ts                 # 完整类型系统（40+类型）
├── public/                      # 静态资源
├── package.json                 # 项目配置
├── tsconfig.json               # TypeScript配置
├── tailwind.config.ts          # Tailwind配置
├── postcss.config.js           # PostCSS配置
└── README.md                   # 项目文档
```

## 🎯 核心特性详解

### 1. 智能数据处理引擎

**数据转换流程**:
```
CSV原始数据 → 解析验证 → 任务对象 → 项目提取 → 人员提取 → 
团队提取 → 统计计算 → 风险识别 → 完整数据模型
```

**智能计算字段**:
- ✅ **进度百分比**: 基于状态+时间的智能计算
- ✅ **风险等级**: 多维度评分（Bug/延期/阻塞/效率）
- ✅ **健康度分数**: 进度/质量/效率三维评估
- ✅ **工作负载**: 基于工时和周容量的利用率
- ✅ **Bug密度**: Bug数/工时的标准化指标

### 2. 多维度筛选系统

支持以下筛选维度的任意组合：
- 🔍 模糊搜索（任务名/项目/人员/团队/状态/备注）
- 👤 人员筛选
- 👥 团队筛选
- 📦 项目筛选
- 📊 状态筛选
- 📅 周筛选
- 🐛 有Bug任务
- 🚫 被阻塞任务
- ⏱️ 延期任务

### 3. 风险识别系统

**自动识别5类风险**:
1. **质量风险** (Quality): Bug数量超过阈值
2. **延期风险** (Delay): 超过计划完成时间
3. **阻塞风险** (Blocked): 存在阻碍说明
4. **资源风险** (Resource): 人员超负荷
5. **效率风险** (Efficiency): 流动效率过低

**风险等级**:
- 🔴 Critical (严重): 风险分≥50
- 🟠 High (高): 风险分≥30
- 🟡 Medium (中): 风险分≥15
- 🟢 Low (低): 风险分<15

### 4. 项目健康度评估

**三大评估维度**:
1. **进度健康度** (40%权重)
   - 延期任务数量
   - 计划完成率
   - 里程碑达成情况

2. **质量健康度** (35%权重)
   - Bug总数
   - Bug密度
   - Bug修复率

3. **效率健康度** (25%权重)
   - 平均流动效率
   - 平均交付时间
   - 资源利用率

**健康度状态**:
- ✅ Good (良好): 分数≥80
- ⚠️ Warning (警告): 60≤分数<80
- 🚨 Critical (严重): 分数<60

## 📊 数据模型

### 核心类型定义

```typescript
// 处理后的任务
interface ProcessedTask {
  id: string                      // 任务ID
  name: string                    // 任务名称
  project: string                 // 所属项目
  devPeople: string[]            // 开发人员
  testPeople: string[]           // 测试人员
  status: TaskStatus             // 状态
  timeline: TaskTimeline         // 时间线
  effort: TaskEffort             // 工时
  quality: TaskQuality           // 质量数据
  metrics: TaskMetrics           // 效率指标
  computed: ComputedFields       // 计算字段
  // ...更多字段
}

// 项目数据
interface Project {
  id: string
  name: string
  tasks: ProcessedTask[]
  stats: { /* 统计数据 */ }
  people: { /* 人员分布 */ }
  health: { /* 健康度 */ }
  risks: Risk[]
}

// 人员数据
interface Person {
  name: string
  tasks: ProcessedTask[]
  roles: Set<'dev' | 'test'>
  workload: { /* 负载数据 */ }
  stats: { /* 统计指标 */ }
  skills: Record<string, number>
  loadStatus: 'low' | 'normal' | 'high' | 'overload'
}
```

## 🎨 自定义主题

项目使用Tailwind CSS自定义主题，可在 `tailwind.config.ts` 中修改：

```typescript
theme: {
  extend: {
    colors: {
      'apple-blue': '#007AFF',
      'apple-gray': {
        50: '#F5F5F7',
        100: '#E8E8ED',
        200: '#D2D2D7',
        // ...更多色阶
      }
    },
    animation: {
      'fade-in': 'fade-in 0.3s ease-out',
      'slide-up': 'slide-up 0.4s ease-out',
      'scale-in': 'scale-in 0.2s ease-out',
    }
  }
}
```

## 🔧 开发指南

### 添加新视图

1. 在 `components/views/` 创建新视图组件
2. 在 `components/views/index.ts` 导出
3. 在 `app/page.tsx` 的 `renderView()` 添加路由
4. 在 `components/Navigation.tsx` 添加导航按钮

### 添加新的筛选维度

1. 在 `types/index.ts` 的 `FilterState` 添加字段
2. 在 `lib/hooks/useFilteredData.ts` 添加筛选逻辑
3. 在 `components/FilterBar.tsx` 添加UI控件

### 自定义计算逻辑

在 `lib/dataProcessor.ts` 的 `DataProcessor` 类中修改：
- `calculateProgress()`: 进度计算
- `calculateRiskLevel()`: 风险评级
- `calculateHealthScore()`: 健康度评分

## 📱 响应式设计

项目完全响应式，支持以下断点：

- **Mobile**: < 768px
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

所有视图都会自动适配不同屏幕尺寸。

## 🚀 生产部署

### 构建项目

```bash
npm run build
```

### 启动生产服务器

```bash
npm start
```

### 部署到Vercel

```bash
# 安装Vercel CLI
npm i -g vercel

# 部署
vercel
```

项目已针对生产环境优化：
- ✅ 代码分割（Code Splitting）
- ✅ 树摇优化（Tree Shaking）
- ✅ 图片优化（Image Optimization）
- ✅ 字体优化（Font Optimization）

## 🐛 常见问题

### Q: 上传CSV后没有数据显示？
A: 请检查CSV文件是否包含"需求"和"开发负责人"字段，并确保编码为UTF-8。

### Q: 甘特图显示不全？
A: 请确保CSV中包含时间字段（如"开发开始"、"开发完成"等），且格式为 YYYY/MM/DD。

### Q: 如何修改配色方案？
A: 在 `tailwind.config.ts` 中修改 `colors` 配置，所有组件会自动应用新配色。

### Q: 导出功能不工作？
A: PNG导出需要 `html2canvas` 库，请确保已安装依赖。Excel导出使用HTML table格式，部分复杂样式可能不被保留。

## 📄 许可证

MIT License - 可自由使用、修改和分发

## 🤝 贡献指南

欢迎提交Issue和Pull Request！

## 📮 联系方式

如有问题或建议，欢迎通过Issue联系。

---

**Powered by Next.js + TypeScript + Tailwind CSS**

*打造极致的项目管理可视化体验* ✨
