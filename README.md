# 🎯 Gantt Visualizer

优雅的项目排期可视化工具 - 采用苹果设计风格

![Made with Next.js](https://img.shields.io/badge/Made%20with-Next.js-000000?style=flat&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-38B2AC?style=flat&logo=tailwind-css&logoColor=white)

## ✨ 特性

### 🎨 顶级设计
- **苹果风格**: 极简、优雅、现代的设计语言
- **毛玻璃效果**: 半透明背景和模糊效果
- **微动画**: 流畅的过渡和动画效果
- **响应式布局**: 完美适配各种屏幕尺寸

### 📊 强大功能
- **两级层级**: 支持任务组和子任务的层级结构
- **折叠展开**: 任务组可折叠/展开，清晰管理
- **拖拽上传**: 支持拖拽或点击上传 CSV 文件
- **模糊搜索**: 智能搜索任务、人员、项目
- **多维筛选**: 人员、角色、周次多重筛选
- **甘特图**: 双周工作日排期可视化
- **跨周支持**: 自动处理跨周任务
- **实时统计**: 任务组统计、工时汇总

### 🚀 技术栈
- **Next.js 14**: 最新的 React 框架
- **TypeScript**: 类型安全
- **Tailwind CSS**: 原子化 CSS
- **Framer Motion**: 流畅动画
- **PapaParse**: CSV 解析
- **Lucide Icons**: 精美图标

## 🎯 快速开始

### 安装依赖

```bash
cd gantt-visualizer
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000) 查看应用

### 构建生产版本

```bash
npm run build
npm start
```

## 📖 使用指南

### 1. 上传 CSV 文件

拖拽或点击上传包含任务排期的 CSV 文件

### 2. CSV 文件格式

必需字段：
- `需求`: 任务名称（子任务）
- `所属业务需求`: 任务组名称（父任务，可选）
- `开发负责人`: 开发人员
- `测试负责人`: 测试人员
- `周`: 本周/下周
- `开发开始`, `开发完成`: 开发时间 (格式: YYYY/MM/DD)
- `提测时间`, `测试完成`: 测试时间 (格式: YYYY/MM/DD)
- `前端`, `APP`, `后端`, 等: 各角色工时

**两级层级结构**：
- 填写了 `所属业务需求` 的任务会被分组
- 同一 `所属业务需求` 下的任务会显示在同一任务组下
- 任务组可以折叠/展开，方便管理大量任务

示例：
```csv
需求,所属业务需求,开发负责人,测试负责人,周,开发开始,开发完成,提测时间,测试完成,前端,后端
功能A子任务1,功能A,张三,李四,本周,2026/01/27,2026/01/30,2026/01/31,2026/02/01,2,3
功能A子任务2,功能A,张三,李四,本周,2026/01/28,2026/01/31,2026/02/01,2026/02/02,1.5,2
功能B子任务1,功能B,王五,赵六,下周,2026/02/03,2026/02/05,2026/02/06,2026/02/07,1,1.5
```

### 3. 使用筛选功能

- **搜索框**: 输入关键词模糊搜索任务、人员或项目
- **人员筛选**: 选择特定人员查看其任务
- **角色筛选**: 区分开发负责人和测试负责人
- **重新上传**: 清除当前数据，上传新文件

### 4. 查看甘特图

**层级结构**：
- **任务组**（蓝色）：点击可折叠/展开，显示子任务数和总工时
- **子任务**（深灰色）：显示具体任务信息和负责人

**甘特图条颜色**：
- 🟦 **蓝色渐变** = 开发阶段
- 🟩 **绿色渐变** = 测试阶段
- 🟧 **橙色渐变** = 已完成

**交互**：
- 点击任务组标题可折叠/展开
- 悬停甘特图条查看完整任务名称
- 横条长度表示任务持续时间

## 🎨 设计理念

### 苹果风格特点

1. **极简主义**: 去除多余元素，专注核心功能
2. **留白**: 大量留白让内容更易阅读
3. **圆角**: 统一的圆角半径 (12px, 16px, 20px)
4. **阴影**: 柔和的多层阴影
5. **配色**: 灰度为主，蓝色点缀
6. **排版**: 清晰的层级和对齐

### 配色方案

```css
主色: #007AFF (Apple Blue)
背景: #F5F5F7 (Apple Gray 50)
文字: #1C1C1E (Apple Gray 900)
边框: #D2D2D7 (Apple Gray 200)
```

### 动画效果

- **淡入**: 内容加载时淡入
- **滑入**: 卡片从下方滑入
- **缩放**: 悬停时微微放大
- **过渡**: 0.3s ease-out

## 📂 项目结构

```
gantt-visualizer/
├── app/
│   ├── globals.css        # 全局样式
│   ├── layout.tsx          # 根布局
│   └── page.tsx            # 主页面
├── components/
│   ├── Header.tsx          # 头部组件
│   ├── FileUpload.tsx      # 文件上传组件
│   ├── FilterBar.tsx       # 筛选栏组件
│   └── GanttChart.tsx      # 甘特图组件
├── types/
│   └── index.ts            # 类型定义
├── public/                 # 静态资源
├── tailwind.config.ts      # Tailwind 配置
├── tsconfig.json           # TypeScript 配置
└── package.json            # 项目配置
```

## 🔧 自定义

### 修改配色

编辑 `tailwind.config.ts`:

```typescript
colors: {
  apple: {
    blue: '#007AFF',  // 修改主色
    gray: {
      // 修改灰度色阶
    }
  }
}
```

### 修改动画

编辑 `app/globals.css`:

```css
@layer utilities {
  .glass {
    @apply bg-white/70 backdrop-blur-xl;
  }
}
```

### 添加新功能

1. 在 `components/` 创建新组件
2. 在 `types/` 添加类型定义
3. 在 `app/page.tsx` 集成组件

## 🚀 部署

### Vercel (推荐)

```bash
npm install -g vercel
vercel
```

### 其他平台

```bash
npm run build
# 将 .next 文件夹部署到你的服务器
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 License

MIT License

---

**Made with ❤️ and Next.js**

灵感来自 Apple 设计语言
