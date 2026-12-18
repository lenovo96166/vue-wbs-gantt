import type {
  Assignment,
  ChecklistTarget,
  Dependency,
  GanttLocale,
  ProjectDataset,
  Resource,
  Task,
  WorkProduct,
} from '../types/gantt'
import { addDays, businessDaysInclusive, todayISO } from '../utils/date'
import { normalizeTasks } from '../utils/tree'

type LocalizedText = Record<GanttLocale, string>

const LOCALES: GanttLocale[] = ['zh-CN', 'en-US']

const TASK_TEXT: Record<string, LocalizedText> = {
  'phase-1': { 'zh-CN': '项目启动与需求', 'en-US': 'Project Initiation & Requirements' },
  t1: { 'zh-CN': '项目立项与章程', 'en-US': 'Project Charter & Initiation' },
  t2: { 'zh-CN': '业务调研与访谈', 'en-US': 'Business Research & Interviews' },
  t3: { 'zh-CN': '需求分析建模', 'en-US': 'Requirements Analysis & Modeling' },
  t4: { 'zh-CN': '需求规格评审', 'en-US': 'Requirements Review' },
  t5: { 'zh-CN': '需求基线确认', 'en-US': 'Requirements Baseline Approval' },
  'phase-2': { 'zh-CN': '系统设计', 'en-US': 'System Design' },
  t6: { 'zh-CN': '系统总体架构设计', 'en-US': 'System Architecture Design' },
  t7: { 'zh-CN': '数据模型设计', 'en-US': 'Data Model Design' },
  t8: { 'zh-CN': '接口与权限设计', 'en-US': 'API & Access Design' },
  t9: { 'zh-CN': '设计评审与基线', 'en-US': 'Design Review & Baseline' },
  'phase-3': { 'zh-CN': '开发实现', 'en-US': 'Development' },
  t10: { 'zh-CN': '基础框架搭建', 'en-US': 'Core Framework Setup' },
  t11: { 'zh-CN': '任务与 WBS 管理', 'en-US': 'Task & WBS Management' },
  t12: { 'zh-CN': '甘特图与依赖关系', 'en-US': 'Gantt & Dependencies' },
  t13: { 'zh-CN': '资源分配与工作量统计', 'en-US': 'Resource & Workload Planning' },
  t14: { 'zh-CN': '评审与质量保证', 'en-US': 'Review & Quality Assurance' },
  t15: { 'zh-CN': '集成联调', 'en-US': 'Integration & Verification' },
  'phase-4': { 'zh-CN': '测试验证', 'en-US': 'Testing & Validation' },
  t16: { 'zh-CN': '测试方案与用例设计', 'en-US': 'Test Plan & Case Design' },
  t17: { 'zh-CN': '系统测试', 'en-US': 'System Testing' },
  t18: { 'zh-CN': '性能与安全检查', 'en-US': 'Performance & Security Testing' },
  t19: { 'zh-CN': '用户验收测试', 'en-US': 'User Acceptance Testing' },
  'phase-5': { 'zh-CN': '上线交付', 'en-US': 'Release & Delivery' },
  t20: { 'zh-CN': '上线评审', 'en-US': 'Go-Live Review' },
  t21: { 'zh-CN': '生产发布与验证', 'en-US': 'Production Release & Verification' },
  t22: { 'zh-CN': '项目总结与归档', 'en-US': 'Project Closeout & Archive' },
}

const RESOURCE_SPECS = [
  { id: 'r1', capacity: 168, color: '#176b87' },
  { id: 'r2', capacity: 168, color: '#b56d24' },
  { id: 'r3', capacity: 168, color: '#586c8c' },
  { id: 'r4', capacity: 176, color: '#3f7f64' },
  { id: 'r5', capacity: 176, color: '#8a5d85' },
  { id: 'r6', capacity: 168, color: '#b34d5c' },
  { id: 'r7', capacity: 160, color: '#557b35' },
  { id: 'r8', capacity: 160, color: '#6f6a57' },
] as const

const RESOURCE_TEXT: Record<string, { name: LocalizedText; role: LocalizedText }> = {
  r1: {
    name: { 'zh-CN': '张明', 'en-US': 'Ming Zhang' },
    role: { 'zh-CN': '项目经理', 'en-US': 'Project Manager' },
  },
  r2: {
    name: { 'zh-CN': '李娜', 'en-US': 'Nina Li' },
    role: { 'zh-CN': '需求分析师', 'en-US': 'Requirements Analyst' },
  },
  r3: {
    name: { 'zh-CN': '王强', 'en-US': 'Qiang Wang' },
    role: { 'zh-CN': '系统架构师', 'en-US': 'System Architect' },
  },
  r4: {
    name: { 'zh-CN': '陈晨', 'en-US': 'Chen Chen' },
    role: { 'zh-CN': '前端工程师', 'en-US': 'Frontend Engineer' },
  },
  r5: {
    name: { 'zh-CN': '刘洋', 'en-US': 'Yang Liu' },
    role: { 'zh-CN': '后端工程师', 'en-US': 'Backend Engineer' },
  },
  r6: {
    name: { 'zh-CN': '赵敏', 'en-US': 'Min Zhao' },
    role: { 'zh-CN': '测试工程师', 'en-US': 'Test Engineer' },
  },
  r7: {
    name: { 'zh-CN': '孙悦', 'en-US': 'Yue Sun' },
    role: { 'zh-CN': 'QA 工程师', 'en-US': 'QA Engineer' },
  },
  r8: {
    name: { 'zh-CN': '周航', 'en-US': 'Hang Zhou' },
    role: { 'zh-CN': '运维工程师', 'en-US': 'DevOps Engineer' },
  },
}

const REVIEW_TARGET_SPECS = [
  { id: 'rv1', code: 'CHK-01' },
  { id: 'rv2', code: 'CHK-02' },
  { id: 'rv3', code: 'CHK-03' },
  { id: 'rv4', code: 'CHK-04' },
] as const

const REVIEW_TARGET_TEXT: Record<string, LocalizedText> = {
  rv1: { 'zh-CN': '需求规格说明书', 'en-US': 'Software Requirements Specification' },
  rv2: { 'zh-CN': '系统设计说明书', 'en-US': 'System Design Specification' },
  rv3: { 'zh-CN': '接口设计文档', 'en-US': 'Interface Design Document' },
  rv4: { 'zh-CN': '测试方案与用例', 'en-US': 'Test Plan and Cases' },
}

const QA_TARGET_SPECS = [
  { id: 'qa1', code: 'QA-01' },
  { id: 'qa2', code: 'QA-02' },
  { id: 'qa3', code: 'QA-03' },
  { id: 'qa4', code: 'QA-04' },
] as const

const QA_TARGET_TEXT: Record<string, LocalizedText> = {
  qa1: { 'zh-CN': '项目计划与过程裁剪表', 'en-US': 'Project Plan and Tailoring Sheet' },
  qa2: { 'zh-CN': '需求基线检查单', 'en-US': 'Requirements Baseline Checklist' },
  qa3: { 'zh-CN': '设计评审记录', 'en-US': 'Design Review Record' },
  qa4: { 'zh-CN': '测试问题跟踪表', 'en-US': 'Test Issue Tracking Log' },
}

const PRODUCT_SUFFIX: LocalizedText = {
  'zh-CN': '成果物',
  'en-US': ' Deliverable',
}

const DOCUMENT_SCALE: LocalizedText = {
  'zh-CN': '1 份',
  'en-US': '1 document',
}

const PACKAGE_SCALE: LocalizedText = {
  'zh-CN': '1 套',
  'en-US': '1 package',
}

const DOCUMENT_CATALOG: LocalizedText = {
  'zh-CN': '项目文档库',
  'en-US': 'Project Document Library',
}

const CONFIGURATION_CATALOG: LocalizedText = {
  'zh-CN': '配置项库',
  'en-US': 'Configuration Item Library',
}

const projectStart = addDays(todayISO(), -40)
const day = (offset: number) => addDays(projectStart, offset)

function taskName(id: string, locale: GanttLocale): string {
  return TASK_TEXT[id][locale]
}

function resourcesFor(locale: GanttLocale): Resource[] {
  return RESOURCE_SPECS.map((spec) => ({
    ...spec,
    name: RESOURCE_TEXT[spec.id].name[locale],
    role: RESOURCE_TEXT[spec.id].role[locale],
  }))
}

function buildTargets(
  specs: ReadonlyArray<{ id: string; code: string }>,
  texts: Record<string, LocalizedText>,
  locale: GanttLocale,
): ChecklistTarget[] {
  return specs.map((spec) => ({
    ...spec,
    name: texts[spec.id][locale],
    checked: false,
  }))
}

function makeProducts(locale: GanttLocale, taskCode: string, name: string): WorkProduct[] {
  return [
    {
      id: `p-${taskCode}-0`,
      code: `${taskCode}-WP1`,
      name: `${name}${PRODUCT_SUFFIX[locale]}`,
      type: '文档',
      plannedScale: DOCUMENT_SCALE[locale],
      catalog: DOCUMENT_CATALOG[locale],
      description: '',
      tracked: true,
    },
  ]
}

const makeAssignments = (...items: Array<[string, number, boolean?]>): Assignment[] =>
  items.map(([resourceId, units, isLeader], index) => ({
    id: `a-${resourceId}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    resourceId,
    units,
    note: '',
    isLeader: Boolean(isLeader),
  }))

function buildTasks(locale: GanttLocale): Task[] {
  const reviewTargets = buildTargets(REVIEW_TARGET_SPECS, REVIEW_TARGET_TEXT, locale)
  const qaTargets = buildTargets(QA_TARGET_SPECS, QA_TARGET_TEXT, locale)

  const leaf = (
    id: string,
    parentId: string,
    name: string,
    start: number,
    end: number,
    percentDone: number,
    realWorkload: number,
    options: Partial<Task> & { assignments?: Assignment[] } = {},
  ): Task => {
    const startDate = day(start)
    const endDate = day(end)
    const assignments = options.assignments ?? []
    const workload = assignments.reduce((sum, item) => sum + item.units, 0)
    return {
      id,
      parentId,
      name,
      wbsCode: '',
      order: 0,
      startDate,
      endDate,
      actualStartDate: percentDone > 0 ? startDate : '',
      actualEndDate: percentDone >= 100 ? endDate : '',
      duration: businessDaysInclusive(startDate, endDate),
      percentDone,
      realWorkload,
      cost: workload * 180,
      type: '工程活动',
      phase: '开发阶段',
      priority: '中',
      reviewerId: '',
      isMilestone: false,
      isPhase: false,
      pubstate: 0,
      state: percentDone >= 100 ? 1 : 0,
      description: '',
      products: makeProducts(locale, id, name),
      attachments: [],
      reviewTargets: reviewTargets.map((item) => ({ ...item })),
      qaTargets: qaTargets.map((item) => ({ ...item })),
      ...options,
      assignments,
      workload,
    }
  }

  const summary = (id: string, name: string, start: number, end: number, phase: string): Task => {
    const startDate = day(start)
    const endDate = day(end)
    return {
      id,
      parentId: null,
      name,
      wbsCode: '',
      order: 0,
      startDate,
      endDate,
      actualStartDate: '',
      actualEndDate: '',
      duration: businessDaysInclusive(startDate, endDate),
      percentDone: 0,
      workload: 0,
      realWorkload: 0,
      cost: 0,
      type: '项目管理',
      phase,
      priority: '高',
      reviewerId: 'r1',
      isMilestone: false,
      isPhase: true,
      pubstate: 0,
      state: 0,
      description: '',
      assignments: [],
      products: [],
      attachments: [],
      reviewTargets: [],
      qaTargets: [],
    }
  }

  const tasks: Task[] = [
    summary('phase-1', taskName('phase-1', locale), 0, 17, '启动阶段'),
    leaf('t1', 'phase-1', taskName('t1', locale), 0, 3, 100, 24, {
      type: '项目管理',
      phase: '启动阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r1', 16, true], ['r2', 8]),
    }),
    leaf('t2', 'phase-1', taskName('t2', locale), 4, 10, 100, 30, {
      phase: '需求阶段',
      assignments: makeAssignments(['r2', 22, true], ['r1', 4], ['r3', 4]),
    }),
    leaf('t3', 'phase-1', taskName('t3', locale), 11, 17, 100, 42, {
      phase: '需求阶段',
      priority: '高',
      assignments: makeAssignments(['r2', 28, true], ['r3', 12], ['r1', 2]),
    }),
    leaf('t4', 'phase-1', taskName('t4', locale), 18, 19, 100, 12, {
      type: '技术评审',
      phase: '需求阶段',
      priority: '高',
      reviewerId: 'r3',
      assignments: makeAssignments(['r1', 6, true], ['r2', 3], ['r3', 3]),
    }),
    leaf('t5', 'phase-1', taskName('t5', locale), 20, 21, 100, 8, {
      type: '交付物',
      phase: '需求阶段',
      assignments: makeAssignments(['r1', 5, true], ['r2', 3]),
    }),

    summary('phase-2', taskName('phase-2', locale), 22, 40, '设计阶段'),
    leaf('t6', 'phase-2', taskName('t6', locale), 22, 28, 100, 34, {
      phase: '设计阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r3', 24, true], ['r5', 6], ['r1', 4]),
    }),
    leaf('t7', 'phase-2', taskName('t7', locale), 25, 31, 92, 28, {
      phase: '设计阶段',
      reviewerId: 'r3',
      assignments: makeAssignments(['r5', 20, true], ['r3', 8]),
    }),
    leaf('t8', 'phase-2', taskName('t8', locale), 28, 34, 74, 26, {
      phase: '设计阶段',
      assignments: makeAssignments(['r3', 12], ['r4', 8], ['r5', 6, true]),
    }),
    leaf('t9', 'phase-2', taskName('t9', locale), 35, 37, 35, 6, {
      type: '技术评审',
      phase: '设计阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r3', 4, true], ['r7', 2]),
    }),

    summary('phase-3', taskName('phase-3', locale), 30, 62, '开发阶段'),
    leaf('t10', 'phase-3', taskName('t10', locale), 30, 36, 100, 38, {
      phase: '开发阶段',
      assignments: makeAssignments(['r5', 24, true], ['r4', 14]),
    }),
    leaf('t11', 'phase-3', taskName('t11', locale), 37, 47, 68, 32, {
      phase: '开发阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r5', 28, true], ['r4', 18], ['r1', 2]),
    }),
    leaf('t12', 'phase-3', taskName('t12', locale), 39, 51, 42, 24, {
      phase: '开发阶段',
      priority: '高',
      reviewerId: 'r3',
      assignments: makeAssignments(['r4', 34, true], ['r3', 8], ['r5', 10]),
    }),
    leaf('t13', 'phase-3', taskName('t13', locale), 44, 53, 18, 8, {
      phase: '开发阶段',
      assignments: makeAssignments(['r5', 20, true], ['r4', 8]),
    }),
    leaf('t14', 'phase-3', taskName('t14', locale), 49, 57, 8, 2, {
      type: '质量保证',
      phase: '开发阶段',
      reviewerId: 'r1',
      assignments: makeAssignments(['r7', 18, true], ['r1', 6]),
    }),
    leaf('t15', 'phase-3', taskName('t15', locale), 55, 62, 0, 0, {
      phase: '开发阶段',
      priority: '高',
      reviewerId: 'r3',
      assignments: makeAssignments(['r5', 18, true], ['r4', 14]),
    }),

    summary('phase-4', taskName('phase-4', locale), 46, 80, '测试阶段'),
    leaf('t16', 'phase-4', taskName('t16', locale), 46, 53, 55, 14, {
      type: '软件测试',
      phase: '测试阶段',
      reviewerId: 'r2',
      assignments: makeAssignments(['r6', 20, true], ['r2', 8]),
    }),
    leaf('t17', 'phase-4', taskName('t17', locale), 63, 72, 0, 0, {
      type: '软件测试',
      phase: '测试阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r6', 34, true], ['r4', 10], ['r5', 12]),
    }),
    leaf('t18', 'phase-4', taskName('t18', locale), 68, 74, 0, 0, {
      type: '软件测试',
      phase: '测试阶段',
      assignments: makeAssignments(['r6', 16, true], ['r8', 10]),
    }),
    leaf('t19', 'phase-4', taskName('t19', locale), 75, 80, 0, 0, {
      type: '软件测试',
      phase: '测试阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r6', 14], ['r2', 8, true], ['r1', 4]),
    }),

    summary('phase-5', taskName('phase-5', locale), 81, 89, '交付阶段'),
    leaf('t20', 'phase-5', taskName('t20', locale), 81, 81, 0, 0, {
      type: '技术评审',
      phase: '交付阶段',
      priority: '紧急',
      reviewerId: 'r1',
      isMilestone: true,
      assignments: makeAssignments(['r1', 4, true], ['r3', 2]),
    }),
    leaf('t21', 'phase-5', taskName('t21', locale), 82, 85, 0, 0, {
      phase: '交付阶段',
      priority: '紧急',
      assignments: makeAssignments(['r8', 18, true], ['r5', 8], ['r6', 6]),
    }),
    leaf('t22', 'phase-5', taskName('t22', locale), 86, 89, 0, 0, {
      type: '项目管理',
      phase: '交付阶段',
      assignments: makeAssignments(['r1', 10, true], ['r7', 4]),
    }),
  ]
  return normalizeTasks(tasks)
}

const dependencies: Dependency[] = [
  { id: 'd1', from: 't1', to: 't2', type: 'FS' },
  { id: 'd2', from: 't2', to: 't3', type: 'FS' },
  { id: 'd3', from: 't3', to: 't4', type: 'FS' },
  { id: 'd4', from: 't4', to: 't5', type: 'FS' },
  { id: 'd5', from: 't5', to: 't6', type: 'FS' },
  { id: 'd6', from: 't6', to: 't7', type: 'SS' },
  { id: 'd7', from: 't7', to: 't8', type: 'SS' },
  { id: 'd8', from: 't8', to: 't9', type: 'FS' },
  { id: 'd9', from: 't10', to: 't11', type: 'FS' },
  { id: 'd10', from: 't11', to: 't12', type: 'SS' },
  { id: 'd11', from: 't12', to: 't13', type: 'SS' },
  { id: 'd12', from: 't13', to: 't14', type: 'SS' },
  { id: 'd13', from: 't14', to: 't15', type: 'SS' },
  { id: 'd14', from: 't8', to: 't16', type: 'FS' },
  { id: 'd15', from: 't15', to: 't17', type: 'FS' },
  { id: 'd16', from: 't17', to: 't18', type: 'SS' },
  { id: 'd17', from: 't18', to: 't19', type: 'FS' },
  { id: 'd18', from: 't19', to: 't20', type: 'FS' },
  { id: 'd19', from: 't20', to: 't21', type: 'FS' },
  { id: 'd20', from: 't21', to: 't22', type: 'FS' },
]

function translateKnown(value: string, values: LocalizedText, locale: GanttLocale): string {
  for (const candidate of LOCALES) {
    if (value === values[candidate]) return values[locale]
  }
  return value
}

function translateFirstKnown(value: string, choices: LocalizedText[], locale: GanttLocale): string {
  for (const choice of choices) {
    const translated = translateKnown(value, choice, locale)
    if (translated !== value) return translated
  }
  return value
}

function localizeTargets(
  items: ChecklistTarget[],
  texts: Record<string, LocalizedText>,
  locale: GanttLocale,
): ChecklistTarget[] {
  return items.map((item) => {
    const values = texts[item.id]
    return values ? { ...item, name: translateKnown(item.name, values, locale) } : { ...item }
  })
}

export function localizeDemoDataset(dataset: ProjectDataset, locale: GanttLocale): ProjectDataset {
  const tasks = dataset.tasks.map((task) => {
    const names = TASK_TEXT[task.id]
    const knownProductNames = names ? LOCALES.map((candidate) => `${names[candidate]}${PRODUCT_SUFFIX[candidate]}`) : []
    return {
      ...task,
      name: names ? translateKnown(task.name, names, locale) : task.name,
      products: task.products.map((product) => ({
        ...product,
        name:
          names && knownProductNames.includes(product.name)
            ? `${names[locale]}${PRODUCT_SUFFIX[locale]}`
            : product.name,
        plannedScale: translateFirstKnown(product.plannedScale, [DOCUMENT_SCALE, PACKAGE_SCALE], locale),
        catalog: translateFirstKnown(product.catalog, [DOCUMENT_CATALOG, CONFIGURATION_CATALOG], locale),
      })),
      reviewTargets: localizeTargets(task.reviewTargets, REVIEW_TARGET_TEXT, locale),
      qaTargets: localizeTargets(task.qaTargets, QA_TARGET_TEXT, locale),
    }
  })

  const resources = dataset.resources.map((resource) => {
    const values = RESOURCE_TEXT[resource.id]
    return values
      ? {
          ...resource,
          name: translateKnown(resource.name, values.name, locale),
          role: translateKnown(resource.role, values.role, locale),
        }
      : { ...resource }
  })

  return {
    tasks,
    dependencies: dataset.dependencies.map((item) => ({ ...item })),
    resources,
  }
}

export function createDemoDataset(locale: GanttLocale = 'zh-CN'): ProjectDataset {
  return {
    tasks: buildTasks(locale),
    dependencies: dependencies.map((item) => ({ ...item })),
    resources: resourcesFor(locale),
  }
}
