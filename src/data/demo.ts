import type {
  Assignment,
  ChecklistTarget,
  Dependency,
  ProjectDataset,
  Resource,
  Task,
  WorkProduct,
} from '../types/gantt'
import { addDays, businessDaysInclusive, todayISO } from '../utils/date'
import { normalizeTasks } from '../utils/tree'

const resources: Resource[] = [
  { id: 'r1', name: '张明', role: '项目经理', capacity: 168, color: '#176b87' },
  { id: 'r2', name: '李娜', role: '需求分析师', capacity: 168, color: '#b56d24' },
  { id: 'r3', name: '王强', role: '系统架构师', capacity: 168, color: '#586c8c' },
  { id: 'r4', name: '陈晨', role: '前端工程师', capacity: 176, color: '#3f7f64' },
  { id: 'r5', name: '刘洋', role: '后端工程师', capacity: 176, color: '#8a5d85' },
  { id: 'r6', name: '赵敏', role: '测试工程师', capacity: 168, color: '#b34d5c' },
  { id: 'r7', name: '孙悦', role: 'QA 工程师', capacity: 160, color: '#557b35' },
  { id: 'r8', name: '周航', role: '运维工程师', capacity: 160, color: '#6f6a57' },
]

const projectStart = addDays(todayISO(), -40)
const day = (offset: number) => addDays(projectStart, offset)

const makeAssignments = (...items: Array<[string, number, boolean?]>): Assignment[] =>
  items.map(([resourceId, units, isLeader], index) => ({
    id: `a-${resourceId}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    resourceId,
    units,
    note: '',
    isLeader: Boolean(isLeader),
  }))

const reviewTargets: ChecklistTarget[] = [
  { id: 'rv1', code: 'CHK-01', name: '需求规格说明书', checked: false },
  { id: 'rv2', code: 'CHK-02', name: '系统设计说明书', checked: false },
  { id: 'rv3', code: 'CHK-03', name: '接口设计文档', checked: false },
  { id: 'rv4', code: 'CHK-04', name: '测试方案与用例', checked: false },
]

const qaTargets: ChecklistTarget[] = [
  { id: 'qa1', code: 'QA-01', name: '项目计划与过程裁剪表', checked: false },
  { id: 'qa2', code: 'QA-02', name: '需求基线检查单', checked: false },
  { id: 'qa3', code: 'QA-03', name: '设计评审记录', checked: false },
  { id: 'qa4', code: 'QA-04', name: '测试问题跟踪表', checked: false },
]

const makeProducts = (taskCode: string, names: string[]): WorkProduct[] =>
  names.map((name, index) => ({
    id: `p-${taskCode}-${index}`,
    code: `${taskCode}-WP${index + 1}`,
    name,
    type: index === 0 ? '文档' : '软件工作产品',
    plannedScale: index === 0 ? '1 份' : '1 套',
    catalog: index === 0 ? '项目文档库' : '配置项库',
    description: '',
    tracked: true,
  }))

function leaf(
  id: string,
  parentId: string,
  name: string,
  start: number,
  end: number,
  percentDone: number,
  realWorkload: number,
  options: Partial<Task> & { assignments?: Assignment[] } = {},
): Task {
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
    products: makeProducts(id, [`${name}成果物`]),
    attachments: [],
    reviewTargets: reviewTargets.map((item) => ({ ...item })),
    qaTargets: qaTargets.map((item) => ({ ...item })),
    ...options,
    assignments,
    workload,
  }
}

function summary(id: string, name: string, start: number, end: number, phase: string): Task {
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

function buildTasks(): Task[] {
  const tasks: Task[] = [
    summary('phase-1', '项目启动与需求', 0, 17, '启动阶段'),
    leaf('t1', 'phase-1', '项目立项与章程', 0, 3, 100, 24, {
      type: '项目管理',
      phase: '启动阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r1', 16, true], ['r2', 8]),
    }),
    leaf('t2', 'phase-1', '业务调研与访谈', 4, 10, 100, 30, {
      phase: '需求阶段',
      assignments: makeAssignments(['r2', 22, true], ['r1', 4], ['r3', 4]),
    }),
    leaf('t3', 'phase-1', '需求分析建模', 11, 17, 100, 42, {
      phase: '需求阶段',
      priority: '高',
      assignments: makeAssignments(['r2', 28, true], ['r3', 12], ['r1', 2]),
    }),
    leaf('t4', 'phase-1', '需求规格评审', 18, 19, 100, 12, {
      type: '技术评审',
      phase: '需求阶段',
      priority: '高',
      reviewerId: 'r3',
      assignments: makeAssignments(['r1', 6, true], ['r2', 3], ['r3', 3]),
    }),
    leaf('t5', 'phase-1', '需求基线确认', 20, 21, 100, 8, {
      type: '交付物',
      phase: '需求阶段',
      assignments: makeAssignments(['r1', 5, true], ['r2', 3]),
    }),

    summary('phase-2', '系统设计', 22, 40, '设计阶段'),
    leaf('t6', 'phase-2', '系统总体架构设计', 22, 28, 100, 34, {
      phase: '设计阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r3', 24, true], ['r5', 6], ['r1', 4]),
    }),
    leaf('t7', 'phase-2', '数据模型设计', 25, 31, 92, 28, {
      phase: '设计阶段',
      reviewerId: 'r3',
      assignments: makeAssignments(['r5', 20, true], ['r3', 8]),
    }),
    leaf('t8', 'phase-2', '接口与权限设计', 28, 34, 74, 26, {
      phase: '设计阶段',
      assignments: makeAssignments(['r3', 12], ['r4', 8], ['r5', 6, true]),
    }),
    leaf('t9', 'phase-2', '设计评审与基线', 35, 37, 35, 6, {
      type: '技术评审',
      phase: '设计阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r3', 4, true], ['r7', 2]),
    }),

    summary('phase-3', '开发实现', 30, 62, '开发阶段'),
    leaf('t10', 'phase-3', '基础框架搭建', 30, 36, 100, 38, {
      phase: '开发阶段',
      assignments: makeAssignments(['r5', 24, true], ['r4', 14]),
    }),
    leaf('t11', 'phase-3', '任务与 WBS 管理', 37, 47, 68, 32, {
      phase: '开发阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r5', 28, true], ['r4', 18], ['r1', 2]),
    }),
    leaf('t12', 'phase-3', '甘特图与依赖关系', 39, 51, 42, 24, {
      phase: '开发阶段',
      priority: '高',
      reviewerId: 'r3',
      assignments: makeAssignments(['r4', 34, true], ['r3', 8], ['r5', 10]),
    }),
    leaf('t13', 'phase-3', '资源分配与工作量统计', 44, 53, 18, 8, {
      phase: '开发阶段',
      assignments: makeAssignments(['r5', 20, true], ['r4', 8]),
    }),
    leaf('t14', 'phase-3', '评审与质量保证', 49, 57, 8, 2, {
      type: '质量保证',
      phase: '开发阶段',
      reviewerId: 'r1',
      assignments: makeAssignments(['r7', 18, true], ['r1', 6]),
    }),
    leaf('t15', 'phase-3', '集成联调', 55, 62, 0, 0, {
      phase: '开发阶段',
      priority: '高',
      reviewerId: 'r3',
      assignments: makeAssignments(['r5', 18, true], ['r4', 14]),
    }),

    summary('phase-4', '测试验证', 46, 80, '测试阶段'),
    leaf('t16', 'phase-4', '测试方案与用例设计', 46, 53, 55, 14, {
      type: '软件测试',
      phase: '测试阶段',
      reviewerId: 'r2',
      assignments: makeAssignments(['r6', 20, true], ['r2', 8]),
    }),
    leaf('t17', 'phase-4', '系统测试', 63, 72, 0, 0, {
      type: '软件测试',
      phase: '测试阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r6', 34, true], ['r4', 10], ['r5', 12]),
    }),
    leaf('t18', 'phase-4', '性能与安全检查', 68, 74, 0, 0, {
      type: '软件测试',
      phase: '测试阶段',
      assignments: makeAssignments(['r6', 16, true], ['r8', 10]),
    }),
    leaf('t19', 'phase-4', '用户验收测试', 75, 80, 0, 0, {
      type: '软件测试',
      phase: '测试阶段',
      priority: '高',
      reviewerId: 'r1',
      assignments: makeAssignments(['r6', 14], ['r2', 8, true], ['r1', 4]),
    }),

    summary('phase-5', '上线交付', 81, 89, '交付阶段'),
    leaf('t20', 'phase-5', '上线评审', 81, 81, 0, 0, {
      type: '技术评审',
      phase: '交付阶段',
      priority: '紧急',
      reviewerId: 'r1',
      isMilestone: true,
      assignments: makeAssignments(['r1', 4, true], ['r3', 2]),
    }),
    leaf('t21', 'phase-5', '生产发布与验证', 82, 85, 0, 0, {
      phase: '交付阶段',
      priority: '紧急',
      assignments: makeAssignments(['r8', 18, true], ['r5', 8], ['r6', 6]),
    }),
    leaf('t22', 'phase-5', '项目总结与归档', 86, 89, 0, 0, {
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

export function createDemoDataset(): ProjectDataset {
  return {
    tasks: buildTasks(),
    dependencies: dependencies.map((item) => ({ ...item })),
    resources: resources.map((item) => ({ ...item })),
  }
}
