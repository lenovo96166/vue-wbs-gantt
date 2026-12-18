export type DependencyType = 'SS' | 'SF' | 'FS' | 'FF'

export type SkinName = 'classic' | 'sunrise' | 'graphite'

export type GanttLocale = 'zh-CN' | 'en-US'

export interface Resource {
  id: string
  name: string
  role: string
  capacity: number
  color: string
}

export interface Assignment {
  id: string
  resourceId: string
  units: number
  note: string
  isLeader: boolean
}

export interface WorkProduct {
  id: string
  code: string
  name: string
  type: string
  plannedScale: string
  catalog: string
  description: string
  tracked: boolean
}

export interface AttachmentItem {
  id: string
  code: string
  description: string
  fileName: string
  path: string
}

export interface ChecklistTarget {
  id: string
  code: string
  name: string
  checked: boolean
}

export interface Task {
  id: string
  parentId: string | null
  name: string
  wbsCode: string
  order: number
  startDate: string
  endDate: string
  actualStartDate: string
  actualEndDate: string
  duration: number
  percentDone: number
  workload: number
  realWorkload: number
  cost: number
  type: string
  phase: string
  priority: string
  reviewerId: string
  isMilestone: boolean
  isPhase: boolean
  pubstate: 0 | 1
  state: 0 | 1
  description: string
  assignments: Assignment[]
  products: WorkProduct[]
  attachments: AttachmentItem[]
  reviewTargets: ChecklistTarget[]
  qaTargets: ChecklistTarget[]
}

export interface Dependency {
  id: string
  from: string
  to: string
  type: DependencyType
}

export interface ProjectDataset {
  tasks: Task[]
  dependencies: Dependency[]
  resources: Resource[]
}

export const DEPENDENCY_LABELS: Record<DependencyType, string> = {
  SS: '开始-开始(SS)',
  SF: '开始-完成(SF)',
  FS: '完成-开始(FS)',
  FF: '完成-完成(FF)',
}

export const TASK_TYPES = ['工程活动', '项目管理', '技术评审', '质量保证', '软件测试', '交付物']
export const TASK_PHASES = ['启动阶段', '需求阶段', '设计阶段', '开发阶段', '测试阶段', '交付阶段']
export const TASK_PRIORITIES = ['低', '中', '高', '紧急']
export const PRODUCT_TYPES = ['文档', '软件工作产品', '评审记录', '测试成果']
export const REVIEWERS = ['张明', '李娜', '王强', '赵敏']
