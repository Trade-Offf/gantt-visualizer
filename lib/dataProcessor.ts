import {
  CSVRawData,
  BugRawData,
  TaskBugStats,
  ProcessedTask,
  ProcessedData,
  Project,
  Person,
  Team,
  Workday,
  GlobalStatistics,
  Risk,
  TaskTimeline,
  TaskEffort,
  TaskQuality,
  TaskMetrics,
  ComputedFields,
  RiskSeverity,
  TaskStatus,
} from '@/types'

/**
 * 数据处理器 - 核心引擎
 */
export class DataProcessor {
  /**
   * 主入口：处理CSV数据
   */
  processCSV(rawData: CSVRawData[]): ProcessedData {
    // 1. 转换为任务对象
    const tasks = rawData
      .filter(row => row['需求'] && row['需求'].trim())
      .map((row, index) => this.transformTask(row, index))
    
    // 2. 提取项目
    const projects = this.extractProjects(tasks)
    
    // 3. 提取人员
    const people = this.extractPeople(tasks)
    
    // 4. 提取团队
    const teams = this.extractTeams(tasks)
    
    // 5. 生成工作日
    const workdays = this.generateWorkdays()
    
    // 6. 计算全局统计
    const statistics = this.calculateStatistics(tasks)
    
    // 7. 识别全局风险
    const risks = this.identifyGlobalRisks(tasks, people)
    
    // 8. 元数据
    const metadata = {
      totalRows: rawData.length,
      validRows: tasks.length,
      invalidRows: rawData.length - tasks.length,
      dateRange: this.getDateRange(tasks),
      processedAt: new Date()
    }
    
    return {
      tasks,
      projects,
      people,
      teams,
      workdays,
      statistics,
      risks,
      metadata
    }
  }
  
  /**
   * 转换单个任务
   */
  private transformTask(row: CSVRawData, index: number): ProcessedTask {
    // 解析人员
    const devPeople = this.parsePeople(row['开发负责人'])
    const testPeople = this.parsePeople(row['测试负责人'])
    
    // 解析时间线
    const timeline = this.parseTimeline(row)
    
    // 解析工时
    const effort = this.parseEffort(row)
    
    // 解析质量
    const quality = this.parseQuality(row, effort.total)
    
    // 解析效率
    const metrics = this.parseMetrics(row)
    
    // 生成ID：业务需求编号可能多行共用，加 index 保证唯一
    const id = row['业务需求编号'] ? `${row['业务需求编号']}-${index}` : `task-${index}`
    const projectId = this.generateProjectId(row['所属业务需求'])
    
    // 基础任务对象
    const task: Omit<ProcessedTask, 'computed'> = {
      id,
      name: row['需求'],
      project: row['所属业务需求'] || '未分类项目',
      projectId,
      devPeople,
      testPeople,
      allPeople: [...new Set([...devPeople, ...testPeople])],
      status: this.normalizeStatus(row['状态']),
      statusRaw: row['状态'] || '',
      week: row['周'] || '',
      team: row['组别'] || '',
      iteration: row['迭代'] || '',
      devIteration: row['开发迭代'] || '',
      version: row['版本'] || '',
      version2: row['版本 2'] || '',
      actualIteration: row['实际完成迭代'] || '',
      actualProductionIteration: row['实际主网迭代'] || '',
      timeline,
      effort,
      quality,
      metrics,
      docs: {
        mrd: row['MRD'],
        prd: row['PRD'],
        ued: row['UED'],
        trd: row['TRD'],
        testCase: row['测试用例']
      },
      obstacles: row['阻碍'] || '',
      notes: row['备注'] || '',
      businessCode: row['业务需求编号'] || '',
      progressStatus: row['进展状态'] || '',
      businessIntent: row['业务意向表'] || '',
      _raw: row
    }
    
    // 计算字段
    const computed = this.computeFields(task as ProcessedTask)
    
    return {
      ...task,
      computed
    } as ProcessedTask
  }
  
  /**
   * 解析人员列表
   */
  private parsePeople(str: string): string[] {
    if (!str) return []
    return str.split(',')
      .map(s => s.trim())
      .filter(Boolean)
  }
  
  /**
   * 解析时间线
   */
  private parseTimeline(row: CSVRawData): TaskTimeline {
    return {
      review: this.parseDate(row['评审时间']),
      techReview: this.parseDate(row['技术方案评审']),
      devStart: this.parseDate(row['开发开始']),
      devEnd: this.parseDate(row['开发完成']),
      testSubmit: this.parseDate(row['提测时间']),
      testStart: this.parseDate(row['测试开始']),
      testEnd: this.parseDate(row['测试完成']),
      acceptance: this.parseDate(row['验收完成']),
      production: this.parseDate(row['主网']),
      productionAcceptance: this.parseDate(row['主网验收完成'])
    }
  }
  
  /**
   * 解析日期（严格校验范围：2020~2030年）
   */
  private parseDate(str: string): Date | undefined {
    if (!str || !str.trim()) return undefined

    try {
      const parts = str.split('/')
      if (parts.length === 3) {
        const year = parseInt(parts[0])
        const month = parseInt(parts[1]) - 1
        const day = parseInt(parts[2])

        // 合理年份范围：2020~2030
        if (year < 2020 || year > 2030) return undefined
        if (month < 0 || month > 11) return undefined
        if (day < 1 || day > 31) return undefined

        const date = new Date(year, month, day)
        return isNaN(date.getTime()) ? undefined : date
      }
    } catch {
      // 解析失败，静默忽略
    }

    return undefined
  }
  
  /**
   * 解析工时
   */
  private parseEffort(row: CSVRawData): TaskEffort {
    const parseNum = (str: string) => parseFloat(str) || 0
    
    return {
      frontend: parseNum(row['前端']),
      app: parseNum(row['APP']),
      backend: parseNum(row['后端']),
      riskControl: parseNum(row['风控']),
      bigData: parseNum(row['大数据']),
      ui: parseNum(row['UI']),
      test: parseNum(row['测试']),
      appTest: parseNum(row['APP测试']),
      total: parseNum(row['研发工时'])
    }
  }
  
  /**
   * 解析质量数据
   */
  private parseQuality(row: CSVRawData, totalEffort: number): TaskQuality {
    const bugs = (row['需求bug列表'] || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
    
    const bugCount = parseInt(row['bug数']) || 0
    const remainingBugs = parseInt(row['留存BUG数']) || 0
    const bugDensity = totalEffort > 0 ? bugCount / totalEffort : 0
    
    return {
      bugs,
      bugCount,
      openBugs: remainingBugs,
      fixedBugs: Math.max(0, bugCount - remainingBugs),
      reopenCount: 0,
      highPriorityBugs: 0,
      remainingBugs,
      bugDensity,
      fromBugCSV: false,
    }
  }

  /**
   * 按 Bug 表的 测试/开发 归属统计每人未解决（待修复）Bug 数
   */
  getPersonOpenBugs(rawData: BugRawData[]): Record<string, number> {
    const map: Record<string, number> = {}
    const add = (name: string) => {
      if (name && name.trim()) {
        const n = name.trim()
        map[n] = (map[n] || 0) + 1
      }
    }
    rawData.forEach(row => {
      if ((row['状态'] || '').trim() !== '待修复') return
      const dev = (row['开发'] || '').split(/[,，]/)
      const test = (row['测试'] || '').split(/[,，]/)
      dev.forEach(add)
      test.forEach(add)
    })
    return map
  }

  /**
   * 将 Bug 表 CSV 解析为按任务名索引的汇总 Map
   */
  processBugCSV(rawData: BugRawData[]): Map<string, TaskBugStats> {
    const map = new Map<string, TaskBugStats>()

    rawData.forEach(row => {
      const taskName = (row['所属需求'] || '').trim()
      if (!taskName) return

      if (!map.has(taskName)) {
        map.set(taskName, {
          total: 0, open: 0, fixed: 0, verified: 0,
          reopen: 0, high: 0, medium: 0, low: 0, names: [],
        })
      }
      const s = map.get(taskName)!
      const bugName = (row['BUG名称'] || '').trim()
      if (bugName) {
        s.names.push(bugName)
        s.total++
        const status = (row['状态'] || '').trim()
        if (status === '待修复')  s.open++
        else if (status === '已修复') s.fixed++
        else if (status === '已验证') s.verified++
        if (row['Bug Reopen'] && String(row['Bug Reopen']).trim()) s.reopen++
        const pri = (row['优先级'] || '').trim()
        if (pri === '高')      s.high++
        else if (pri === '中') s.medium++
        else if (pri === '低') s.low++
      }
    })

    return map
  }

  /**
   * 将 Bug 汇总 Map 合并进已处理的 ProcessedData，返回更新后的数据
   */
  mergeBugData(data: ProcessedData, bugMap: Map<string, TaskBugStats>): ProcessedData {
    const updatedTasks = data.tasks.map(task => {
      const stats = bugMap.get(task.name)
      if (!stats) return task  // 无对应 Bug，保留原数据

      const bugCount = stats.total
      const bugDensity = task.effort.total > 0 ? bugCount / task.effort.total : 0

      const newQuality: TaskQuality = {
        bugs: stats.names,
        bugCount,
        openBugs: stats.open,
        fixedBugs: stats.fixed + stats.verified,
        reopenCount: stats.reopen,
        highPriorityBugs: stats.high,
        remainingBugs: stats.open,
        bugDensity,
        fromBugCSV: true,
      }

      // 重新计算 computed 字段（bugCount 变化影响风险和健康度）
      const updatedTask: ProcessedTask = { ...task, quality: newQuality }
      updatedTask.computed = {
        ...task.computed,
        hasHighBugs: bugCount > 5,
        riskLevel: this.calcRiskLevelFromFields(
          bugCount, updatedTask.computed.isDelayed,
          updatedTask.computed.isBlocked
        ),
        healthScore: this.calcHealthScoreFromFields(
          bugCount, updatedTask.computed.isDelayed,
          updatedTask.computed.isBlocked
        ),
      }
      return updatedTask
    })

    // 重新提取项目（health 分数变了）
    const updatedProjects = data.projects.map(p => ({
      ...p,
      tasks: updatedTasks.filter(t => t.projectId === p.id),
      health: this.calculateProjectHealth(updatedTasks.filter(t => t.projectId === p.id)),
      risks: updatedTasks.filter(t => t.projectId === p.id).flatMap(t => this.identifyTaskRisks(t)),
    }))

    return { ...data, tasks: updatedTasks, projects: updatedProjects }
  }

  private calcRiskLevelFromFields(
    bugCount: number, isDelayed: boolean, isBlocked: boolean
  ): RiskSeverity {
    let score = 0
    if (bugCount > 10) score += 30
    else if (bugCount > 5) score += 20
    else if (bugCount > 2) score += 10
    if (isDelayed)  score += 30
    if (isBlocked)  score += 25
    if (score >= 50) return 'critical'
    if (score >= 30) return 'high'
    if (score >= 15) return 'medium'
    return 'low'
  }

  private calcHealthScoreFromFields(
    bugCount: number, isDelayed: boolean, isBlocked: boolean
  ): number {
    let score = 100
    score -= Math.min(bugCount * 5, 30)
    if (isDelayed)  score -= 20
    if (isBlocked)  score -= 15
    return Math.max(score, 0)
  }
  
  /**
   * 解析效率指标（严格过滤 Excel 公式错误值）
   */
  private parseMetrics(row: CSVRawData): TaskMetrics {
    // 交付时间：只接受 1~365 天的合理值，Excel 序列号错误（±4w+天）全部丢弃
    const rawDelivery = parseFloat(row['研发交付时间（至验收）'])
    const deliveryTime = isFinite(rawDelivery) && rawDelivery >= 1 && rawDelivery <= 365
      ? rawDelivery
      : 0

    // 研发耗时：只接受 0.1~365 天
    const rawActual = parseFloat(row['需求研发耗时'])
    const actualTime = isFinite(rawActual) && rawActual >= 0.1 && rawActual <= 365
      ? rawActual
      : 0

    return {
      deliveryTime,
      actualTime,
      cycleTime: deliveryTime
    }
  }
  
  /**
   * 标准化状态
   */
  private normalizeStatus(status: string): TaskStatus {
    if (!status) return '待排期'
    
    const statusMap: Record<string, TaskStatus> = {
      '待排期': '待排期',
      '已排期': '已排期',
      '研发中': '研发中',
      '待测试': '待测试',
      '测试中': '测试中',
      '待验收': '待验收',
      '已验收': '已验收',
      '待主网': '待主网',
      '需求评审': '需求评审',
      '待需求评审': '待需求评审'
    }
    
    return statusMap[status] || status as TaskStatus
  }
  
  /**
   * 计算字段
   */
  private computeFields(task: ProcessedTask): ComputedFields {
    return {
      progress: this.calculateProgress(task),
      isDelayed: this.checkIfDelayed(task),
      isBlocked: Boolean(task.obstacles && task.obstacles.trim()),
      hasHighBugs: task.quality.bugCount > 5,
      riskLevel: this.calculateRiskLevel(task),
      healthScore: this.calculateHealthScore(task),
      daysInPhase: this.calculateDaysInPhase(task.timeline)
    }
  }
  
  /**
   * 计算任务进度
   */
  private calculateProgress(task: ProcessedTask): number {
    const { status, timeline } = task
    
    // 基于状态的进度映射
    const statusProgress: Record<string, number> = {
      '待排期': 0,
      '已排期': 10,
      '需求评审': 15,
      '待需求评审': 5,
      '研发中': 40,
      '待测试': 60,
      '测试中': 75,
      '待验收': 90,
      '已验收': 95,
      '待主网': 98,
      '已主网': 100
    }
    
    let progress = statusProgress[status] || 0
    
    // 如果在研发中，基于时间精确计算
    if (status === '研发中' && timeline.devStart && timeline.devEnd) {
      const now = new Date()
      if (now >= timeline.devStart && now <= timeline.devEnd) {
        const total = timeline.devEnd.getTime() - timeline.devStart.getTime()
        const elapsed = now.getTime() - timeline.devStart.getTime()
        progress = 20 + (elapsed / total) * 40 // 20-60%
      }
    }
    
    // 如果在测试中，基于时间精确计算
    if (status === '测试中' && timeline.testStart && timeline.testEnd) {
      const now = new Date()
      if (now >= timeline.testStart && now <= timeline.testEnd) {
        const total = timeline.testEnd.getTime() - timeline.testStart.getTime()
        const elapsed = now.getTime() - timeline.testStart.getTime()
        progress = 60 + (elapsed / total) * 30 // 60-90%
      }
    }
    
    return Math.min(Math.max(progress, 0), 100)
  }
  
  /**
   * 检查是否延期（仅在有合法计划日期时才判断）
   */
  private checkIfDelayed(task: ProcessedTask): boolean {
    const { timeline, status } = task

    // 已完成状态不算延期
    if (['已主网', '已验收', '待主网'].includes(status)) return false

    // 必须有合法的测试完成计划日期
    if (!timeline.testEnd) return false

    const now = new Date()
    // 计划日期范围合法性二次校验（避免极端值）
    const year = timeline.testEnd.getFullYear()
    if (year < 2020 || year > 2030) return false

    return now > timeline.testEnd
  }
  
  /**
   * 计算风险等级
   */
  private calculateRiskLevel(task: ProcessedTask): RiskSeverity {
    let riskScore = 0
    
    // Bug风险
    if (task.quality.bugCount > 10) riskScore += 30
    else if (task.quality.bugCount > 5) riskScore += 20
    else if (task.quality.bugCount > 2) riskScore += 10
    
    // 延期风险
    if (task.computed?.isDelayed) riskScore += 30
    
    // 阻塞风险
    if (task.obstacles) riskScore += 25
    
    if (riskScore >= 50) return 'critical'
    if (riskScore >= 30) return 'high'
    if (riskScore >= 15) return 'medium'
    return 'low'
  }
  
  /**
   * 计算健康度分数
   */
  private calculateHealthScore(task: ProcessedTask): number {
    let score = 100
    
    // 质量扣分
    score -= Math.min(task.quality.bugCount * 5, 30)
    
    // 延期扣分
    if (task.computed?.isDelayed) score -= 20
    
    // 阻塞扣分
    if (task.obstacles) score -= 15
    
    return Math.max(score, 0)
  }
  
  /**
   * 计算各阶段天数
   */
  private calculateDaysInPhase(timeline: TaskTimeline) {
    const getDays = (start?: Date, end?: Date) => {
      if (!start || !end) return 0
      return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    }
    
    return {
      review: getDays(timeline.review, timeline.devStart),
      development: getDays(timeline.devStart, timeline.devEnd),
      testing: getDays(timeline.testStart, timeline.testEnd),
      acceptance: getDays(timeline.testEnd, timeline.acceptance)
    }
  }
  
  /**
   * 生成项目ID
   */
  private generateProjectId(projectName: string): string {
    if (!projectName) return 'uncategorized'
    return projectName
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '')
  }
  
  /**
   * 提取项目列表
   */
  private extractProjects(tasks: ProcessedTask[]): Project[] {
    const projectMap = new Map<string, ProcessedTask[]>()
    
    tasks.forEach(task => {
      const key = task.projectId
      if (!projectMap.has(key)) {
        projectMap.set(key, [])
      }
      projectMap.get(key)!.push(task)
    })
    
    return Array.from(projectMap.entries()).map(([id, projectTasks]) => {
      const firstTask = projectTasks[0]
      return {
        id,
        name: firstTask.project,
        tasks: projectTasks,
        stats: this.calculateProjectStats(projectTasks),
        people: this.extractProjectPeople(projectTasks),
        teams: [...new Set(projectTasks.map(t => t.team).filter(Boolean))],
        dateRange: this.getDateRange(projectTasks),
        health: this.calculateProjectHealth(projectTasks),
        risks: projectTasks.flatMap(t => this.identifyTaskRisks(t))
      }
    })
  }
  
  /**
   * 计算项目统计
   */
  private calculateProjectStats(tasks: ProcessedTask[]) {
    return {
      totalTasks: tasks.length,
      completedTasks: tasks.filter(t => 
        t.status === '已主网' || t.status === '已验收'
      ).length,
      inProgressTasks: tasks.filter(t => 
        t.status === '研发中' || t.status === '测试中'
      ).length,
      totalEffort: tasks.reduce((sum, t) => sum + t.effort.total, 0),
      totalBugs: tasks.reduce((sum, t) => sum + t.quality.bugCount, 0)
    }
  }
  
  /**
   * 提取项目人员
   */
  private extractProjectPeople(tasks: ProcessedTask[]) {
    const devSet = new Set<string>()
    const testSet = new Set<string>()
    
    tasks.forEach(task => {
      task.devPeople.forEach(p => devSet.add(p))
      task.testPeople.forEach(p => testSet.add(p))
    })
    
    return {
      dev: Array.from(devSet),
      test: Array.from(testSet),
      all: [...new Set([...devSet, ...testSet])]
    }
  }
  
  /**
   * 计算项目健康度
   */
  private calculateProjectHealth(tasks: ProcessedTask[]) {
    const factors = [
      this.assessProjectSchedule(tasks),
      this.assessProjectQuality(tasks)
    ]
    
    const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0)
    const score = factors.reduce((sum, f) => sum + f.score * f.weight, 0) / totalWeight
    
    let status: 'good' | 'warning' | 'critical' = 'good'
    if (score < 60) status = 'critical'
    else if (score < 80) status = 'warning'
    
    return { score: Math.round(score), status, factors }
  }
  
  /**
   * 评估项目进度
   */
  private assessProjectSchedule(tasks: ProcessedTask[]) {
    const delayedCount = tasks.filter(t => t.computed.isDelayed).length
    const score = Math.max(0, 100 - delayedCount * 15)
    
    return {
      name: '进度',
      score,
      weight: 0.4,
      description: `${delayedCount}个延期任务`,
      status: score >= 80 ? 'good' : score >= 60 ? 'warning' : 'critical'
    }
  }
  
  /**
   * 评估项目质量
   */
  private assessProjectQuality(tasks: ProcessedTask[]) {
    const totalBugs = tasks.reduce((sum, t) => sum + t.quality.bugCount, 0)
    const avgBugDensity = totalBugs / tasks.length
    const score = Math.max(0, 100 - avgBugDensity * 20)
    
    return {
      name: '质量',
      score,
      weight: 0.35,
      description: `${totalBugs}个bug，密度${avgBugDensity.toFixed(2)}`,
      status: score >= 80 ? 'good' : score >= 60 ? 'warning' : 'critical'
    }
  }
  
  /**
   * 提取人员列表
   */
  private extractPeople(tasks: ProcessedTask[]): Person[] {
    const peopleMap = new Map<string, ProcessedTask[]>()
    
    tasks.forEach(task => {
      task.allPeople.forEach(person => {
        if (!peopleMap.has(person)) {
          peopleMap.set(person, [])
        }
        peopleMap.get(person)!.push(task)
      })
    })
    
    return Array.from(peopleMap.entries()).map(([name, personTasks]) => {
      const roles = new Set<'dev' | 'test'>()
      const skills: Record<string, number> = {}
      const teams = new Set<string>()
      
      let totalEffort = 0
      const byRole: Record<string, number> = {}
      const byWeek: Record<string, number> = {}
      
      personTasks.forEach(task => {
        // 角色
        if (task.devPeople.includes(name)) roles.add('dev')
        if (task.testPeople.includes(name)) roles.add('test')
        
        // 工时
        const effortEntries = Object.entries(task.effort)
        effortEntries.forEach(([role, hours]) => {
          if (hours > 0 && role !== 'total') {
            skills[role] = (skills[role] || 0) + hours
            byRole[role] = (byRole[role] || 0) + hours
            totalEffort += hours
          }
        })
        
        // 周工时
        if (task.week) {
          byWeek[task.week] = (byWeek[task.week] || 0) + task.effort.total
        }
        
        // 团队
        if (task.team) teams.add(task.team)
      })
      
      // 计算利用率（假设每周5天）
      const weeklyCapacity = 5
      const weekEffort = byWeek['本周'] || 0
      const utilization = weekEffort / weeklyCapacity
      
      // 负载状态
      let loadStatus: 'low' | 'normal' | 'high' | 'overload' = 'normal'
      if (utilization < 0.6) loadStatus = 'low'
      else if (utilization >= 0.85 && utilization < 1.0) loadStatus = 'high'
      else if (utilization >= 1.0) loadStatus = 'overload'
      
      return {
        name,
        tasks: personTasks,
        roles,
        workload: {
          total: totalEffort,
          byRole,
          byWeek,
          utilization
        },
        stats: {
          totalTasks: personTasks.length,
          completedTasks: personTasks.filter(t => 
            t.status === '已主网' || t.status === '已验收'
          ).length,
          inProgressTasks: personTasks.filter(t =>
            t.status === '研发中' || t.status === '测试中'
          ).length,
          totalBugs: personTasks.reduce((sum, t) => sum + t.quality.bugCount, 0),
          averageDeliveryTime: (() => {
            const valid = personTasks.filter(t => t.metrics.deliveryTime > 0)
            return valid.length > 0
              ? valid.reduce((sum, t) => sum + t.metrics.deliveryTime, 0) / valid.length
              : 0
          })()
        },
        skills,
        teams: Array.from(teams),
        loadStatus
      }
    })
  }
  
  /**
   * 提取团队列表
   */
  private extractTeams(tasks: ProcessedTask[]): Team[] {
    const teamMap = new Map<string, ProcessedTask[]>()
    
    tasks.forEach(task => {
      if (task.team) {
        if (!teamMap.has(task.team)) {
          teamMap.set(task.team, [])
        }
        teamMap.get(task.team)!.push(task)
      }
    })
    
    return Array.from(teamMap.entries()).map(([name, teamTasks]) => ({
      name,
      tasks: teamTasks,
      people: [...new Set(teamTasks.flatMap(t => t.allPeople))],
      stats: {
        totalTasks: teamTasks.length,
        totalEffort: teamTasks.reduce((sum, t) => sum + t.effort.total, 0),
        totalBugs: teamTasks.reduce((sum, t) => sum + t.quality.bugCount, 0),
        averageDeliveryTime: (() => {
          const v = teamTasks.filter(t => t.metrics.deliveryTime > 0)
          return v.length > 0 ? v.reduce((s, t) => s + t.metrics.deliveryTime, 0) / v.length : 0
        })()
      }
    }))
  }
  
  /**
   * 生成工作日列表（双周，不含周末）
   */
  private generateWorkdays(): Workday[] {
    const today = new Date()
    const dayOfWeek = today.getDay()
    const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1)
    
    const monday = new Date(today.getFullYear(), today.getMonth(), diff)
    const workdays: Workday[] = []
    
    for (let i = 0; i < 14; i++) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + i)
      
      const dow = date.getDay()
      if (dow >= 1 && dow <= 5) { // 周一到周五
        workdays.push({
          date,
          dayOfWeek: dow,
          isToday: this.isSameDay(date, today),
          isWeekend: false,
          week: i < 7 ? 'current' : 'next',
          weekLabel: i < 7 ? '本周' : '下周'
        })
      }
    }
    
    return workdays
  }
  
  /**
   * 判断是否同一天
   */
  private isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate()
  }
  
  /**
   * 计算全局统计
   */
  private calculateStatistics(tasks: ProcessedTask[]): GlobalStatistics {
    // 任务统计
    const byStatus: Record<string, number> = {}
    const byWeek: Record<string, number> = {}
    
    tasks.forEach(task => {
      byStatus[task.status] = (byStatus[task.status] || 0) + 1
      if (task.week) {
        byWeek[task.week] = (byWeek[task.week] || 0) + 1
      }
    })
    
    // 工时统计
    const byRole: Record<string, number> = {}
    const byTeam: Record<string, number> = {}
    const effortByWeek: Record<string, number> = {}
    
    tasks.forEach(task => {
      Object.entries(task.effort).forEach(([role, hours]) => {
        if (role !== 'total') {
          byRole[role] = (byRole[role] || 0) + hours
        }
      })
      
      if (task.team) {
        byTeam[task.team] = (byTeam[task.team] || 0) + task.effort.total
      }
      
      if (task.week) {
        effortByWeek[task.week] = (effortByWeek[task.week] || 0) + task.effort.total
      }
    })
    
    // 质量统计
    const totalBugs = tasks.reduce((sum, t) => sum + t.quality.bugCount, 0)
    const tasksWithBugs = tasks.filter(t => t.quality.bugCount > 0).length
    const highBugTasks = tasks
      .filter(t => t.quality.bugCount > 5)
      .sort((a, b) => b.quality.bugCount - a.quality.bugCount)
    
    // 效率统计（只统计有效值，过滤 0/异常）
    const validDelivery = tasks.filter(t => t.metrics.deliveryTime > 0)
    const averageDeliveryTime = validDelivery.length > 0
      ? validDelivery.reduce((sum, t) => sum + t.metrics.deliveryTime, 0) / validDelivery.length
      : 0

    return {
      tasks: {
        total: tasks.length,
        byStatus,
        byWeek,
        completed: byStatus['已主网'] + byStatus['已验收'] || 0,
        inProgress: byStatus['研发中'] + byStatus['测试中'] || 0,
        delayed: tasks.filter(t => t.computed.isDelayed).length,
        blocked: tasks.filter(t => t.computed.isBlocked).length
      },
      effort: {
        total: tasks.reduce((sum, t) => sum + t.effort.total, 0),
        byRole,
        byTeam,
        byWeek: effortByWeek
      },
      quality: {
        totalBugs,
        tasksWithBugs,
        bugDensity: totalBugs / tasks.length,
        highBugTasks
      },
      efficiency: {
        averageDeliveryTime,
        averageCycleTime: averageDeliveryTime
      },
      people: {
        total: new Set(tasks.flatMap(t => t.allPeople)).size,
        byTeam: {},
        topWorkload: []
      },
      risks: {
        total: 0,
        high: 0,
        medium: 0,
        low: 0,
        byType: {}
      }
    }
  }
  
  /**
   * 识别全局风险
   */
  private identifyGlobalRisks(tasks: ProcessedTask[], people: Person[]): Risk[] {
    const risks: Risk[] = []
    
    // 高Bug任务风险
    const highBugTasks = tasks.filter(t => t.quality.bugCount > 5)
    if (highBugTasks.length > 0) {
      risks.push({
        id: 'risk-high-bugs',
        type: 'quality',
        severity: 'high',
        message: `${highBugTasks.length}个任务存在高Bug数`,
        description: highBugTasks.map(t => `${t.name} (${t.quality.bugCount}个)`).join(', '),
        source: 'bug数统计',
        affectedTasks: highBugTasks.map(t => t.id)
      })
    }
    
    // 阻塞任务风险
    const blockedTasks = tasks.filter(t => t.computed.isBlocked)
    if (blockedTasks.length > 0) {
      risks.push({
        id: 'risk-blocked',
        type: 'blocked',
        severity: 'high',
        message: `${blockedTasks.length}个任务被阻塞`,
        description: blockedTasks.map(t => `${t.name}: ${t.obstacles}`).join('; '),
        source: '阻碍字段',
        affectedTasks: blockedTasks.map(t => t.id)
      })
    }
    
    // 延期任务风险
    const delayedTasks = tasks.filter(t => t.computed.isDelayed)
    if (delayedTasks.length > 0) {
      risks.push({
        id: 'risk-delayed',
        type: 'delay',
        severity: 'medium',
        message: `${delayedTasks.length}个任务延期`,
        source: '日期计算',
        affectedTasks: delayedTasks.map(t => t.id)
      })
    }
    
    // 人员超负荷风险
    const overloadedPeople = people.filter(p => p.loadStatus === 'overload')
    if (overloadedPeople.length > 0) {
      risks.push({
        id: 'risk-overload',
        type: 'resource',
        severity: 'high',
        message: `${overloadedPeople.length}名人员工作负载过高`,
        description: overloadedPeople.map(p => 
          `${p.name} (${(p.workload.utilization * 100).toFixed(0)}%)`
        ).join(', '),
        source: '工时计算'
      })
    }
    
    return risks
  }
  
  /**
   * 识别任务风险
   */
  private identifyTaskRisks(task: ProcessedTask): Risk[] {
    const risks: Risk[] = []
    
    if (task.quality.bugCount > 5) {
      risks.push({
        id: `risk-${task.id}-bugs`,
        type: 'quality',
        severity: task.quality.bugCount > 10 ? 'critical' : 'high',
        message: `${task.quality.bugCount}个bug待修复`,
        source: 'bug数字段'
      })
    }
    
    if (task.computed.isBlocked) {
      risks.push({
        id: `risk-${task.id}-blocked`,
        type: 'blocked',
        severity: 'high',
        message: task.obstacles,
        source: '阻碍字段'
      })
    }
    
    if (task.computed.isDelayed) {
      risks.push({
        id: `risk-${task.id}-delayed`,
        type: 'delay',
        severity: 'medium',
        message: '任务延期',
        source: '日期对比'
      })
    }
    
    return risks
  }
  
  /**
   * 获取日期范围
   */
  private getDateRange(tasks: ProcessedTask[]) {
    const dates: Date[] = []
    
    tasks.forEach(task => {
      Object.values(task.timeline).forEach(date => {
        if (date) dates.push(date)
      })
    })
    
    if (dates.length === 0) return { earliest: undefined, latest: undefined }
    
    return {
      earliest: new Date(Math.min(...dates.map(d => d.getTime()))),
      latest: new Date(Math.max(...dates.map(d => d.getTime())))
    }
  }
}

// 导出单例
export const dataProcessor = new DataProcessor()
