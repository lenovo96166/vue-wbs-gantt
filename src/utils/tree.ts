import type { Task } from '../types/gantt'
import { businessDaysInclusive, maxDate, minDate } from './date'

export function childrenByParent(tasks: Task[]): Map<string | null, Task[]> {
  const map = new Map<string | null, Task[]>()
  for (const task of tasks) {
    const siblings = map.get(task.parentId) ?? []
    siblings.push(task)
    map.set(task.parentId, siblings)
  }
  for (const siblings of map.values()) {
    siblings.sort((a, b) => a.order - b.order)
  }
  return map
}

export function hasChildren(tasks: Task[], taskId: string): boolean {
  return tasks.some((task) => task.parentId === taskId)
}

export function getDescendantIds(tasks: Task[], taskId: string): string[] {
  const result: string[] = []
  const stack = [taskId]
  while (stack.length > 0) {
    const current = stack.pop() as string
    for (const task of tasks) {
      if (task.parentId === current) {
        result.push(task.id)
        stack.push(task.id)
      }
    }
  }
  return result
}

export function getAncestorIds(tasks: Task[], taskId: string): string[] {
  const result: string[] = []
  const byId = new Map(tasks.map((task) => [task.id, task]))
  let current = byId.get(taskId)
  while (current?.parentId) {
    result.push(current.parentId)
    current = byId.get(current.parentId)
  }
  return result
}

export function flattenTree(tasks: Task[], expandedIds: Set<string>): Task[] {
  const grouped = childrenByParent(tasks)
  const result: Task[] = []
  const walk = (parentId: string | null) => {
    for (const task of grouped.get(parentId) ?? []) {
      result.push(task)
      if (expandedIds.has(task.id)) walk(task.id)
    }
  }
  walk(null)
  return result
}

export function flattenFilteredTree(
  tasks: Task[],
  expandedIds: Set<string>,
  predicate: (task: Task) => boolean,
): Task[] {
  const matched = tasks.filter(predicate)
  const included = new Set(matched.map((task) => task.id))
  for (const task of matched) {
    for (const ancestorId of getAncestorIds(tasks, task.id)) included.add(ancestorId)
  }
  const effectiveExpanded = new Set(expandedIds)
  for (const task of matched) {
    for (const ancestorId of getAncestorIds(tasks, task.id)) effectiveExpanded.add(ancestorId)
  }
  return flattenTree(
    tasks.filter((task) => included.has(task.id)),
    effectiveExpanded,
  )
}

export function findPreviousSibling(tasks: Task[], task: Task): Task | undefined {
  return childrenByParent(tasks)
    .get(task.parentId)
    ?.filter((item) => item.order < task.order)
    .at(-1)
}

export function findNextSibling(tasks: Task[], task: Task): Task | undefined {
  return childrenByParent(tasks)
    .get(task.parentId)
    ?.find((item) => item.order > task.order)
}

export function recalculateSummaryTasks(tasks: Task[]): Task[] {
  const grouped = childrenByParent(tasks)
  const summaryIds = new Set<string>()
  for (const parentId of grouped.keys()) {
    if (parentId) summaryIds.add(parentId)
  }
  const byId = new Map(tasks.map((task) => [task.id, { ...task }]))
  const calculate = (taskId: string): Task => {
    const task = byId.get(taskId) as Task
    const children = grouped.get(taskId) ?? []
    if (children.length === 0) return task
    const calculatedChildren = children.map((child) => calculate(child.id))
    const startDate = calculatedChildren.map((item) => item.startDate).reduce(minDate)
    const endDate = calculatedChildren.map((item) => item.endDate).reduce(maxDate)
    const totalDuration = calculatedChildren.reduce((sum, item) => sum + Math.max(1, item.duration), 0)
    const weightedProgress =
      calculatedChildren.reduce((sum, item) => sum + item.percentDone * Math.max(1, item.duration), 0) /
      Math.max(1, totalDuration)
    const actualStarts = calculatedChildren.map((item) => item.actualStartDate).filter(Boolean)
    const actualEnds = calculatedChildren.map((item) => item.actualEndDate).filter(Boolean)
    const updated: Task = {
      ...task,
      startDate,
      endDate,
      duration: businessDaysInclusive(startDate, endDate),
      percentDone: Math.round(weightedProgress),
      workload: Number(calculatedChildren.reduce((sum, item) => sum + item.workload, 0).toFixed(2)),
      realWorkload: Number(calculatedChildren.reduce((sum, item) => sum + item.realWorkload, 0).toFixed(2)),
      cost: Number(calculatedChildren.reduce((sum, item) => sum + item.cost, 0).toFixed(2)),
      actualStartDate: actualStarts.length ? actualStarts.reduce(minDate) : '',
      actualEndDate: actualEnds.length ? actualEnds.reduce(maxDate) : '',
      state: calculatedChildren.every((item) => item.state === 1 && item.percentDone >= 100) ? 1 : 0,
    }
    byId.set(taskId, updated)
    return updated
  }
  for (const summaryId of summaryIds) calculate(summaryId)
  return tasks.map((task) => byId.get(task.id) as Task)
}

export function renumberTasks(tasks: Task[]): Task[] {
  const grouped = childrenByParent(tasks)
  const byId = new Map(tasks.map((task) => [task.id, { ...task }]))
  let sequence = 0
  const walk = (parentId: string | null, wbsPrefix: string) => {
    const siblings = grouped.get(parentId) ?? []
    siblings.forEach((sibling, index) => {
      const task = byId.get(sibling.id) as Task
      const wbsCode = wbsPrefix ? `${wbsPrefix}.${index + 1}` : `${index + 1}`
      sequence += 1
      task.order = sequence
      task.wbsCode = wbsCode
      byId.set(task.id, task)
      walk(task.id, wbsCode)
    })
  }
  walk(null, '')
  return tasks.map((task) => byId.get(task.id) as Task)
}

export function normalizeTasks(tasks: Task[]): Task[] {
  return recalculateSummaryTasks(renumberTasks(tasks))
}

export function removeTaskBranch(tasks: Task[], taskId: string): Task[] {
  const removed = new Set([taskId, ...getDescendantIds(tasks, taskId)])
  return tasks.filter((task) => !removed.has(task.id))
}

export function hydrateAssignments(tasks: Task[]): Task[] {
  return tasks.map((task) => ({
    ...task,
    workload:
      task.assignments.length > 0
        ? Number(task.assignments.reduce((sum, item) => sum + item.units, 0).toFixed(2))
        : task.workload,
  }))
}
