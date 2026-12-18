import type { Dependency, Task } from '../types/gantt'
import { getAncestorIds } from './tree'

interface NetworkNode {
  id: string
  duration: number
  earliestStart: number
  earliestFinish: number
  latestStart: number
  latestFinish: number
}

export function calculateCriticalPath(tasks: Task[], dependencies: Dependency[]): Set<string> {
  const parents = new Set(tasks.map((task) => task.parentId).filter(Boolean) as string[])
  const leaves = tasks.filter((task) => !parents.has(task.id))
  const leafIds = new Set(leaves.map((task) => task.id))
  const nodes = new Map<string, NetworkNode>()
  for (const task of leaves) {
    const duration = Math.max(1, task.duration)
    nodes.set(task.id, {
      id: task.id,
      duration,
      earliestStart: 0,
      earliestFinish: duration,
      latestStart: 0,
      latestFinish: duration,
    })
  }
  const edges = dependencies.filter((edge) => leafIds.has(edge.from) && leafIds.has(edge.to) && edge.from !== edge.to)
  const incoming = new Map<string, Dependency[]>()
  const outgoing = new Map<string, Dependency[]>()
  const indegree = new Map<string, number>()
  for (const id of leafIds) {
    incoming.set(id, [])
    outgoing.set(id, [])
    indegree.set(id, 0)
  }
  for (const edge of edges) {
    outgoing.get(edge.from)?.push(edge)
    incoming.get(edge.to)?.push(edge)
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1)
  }
  const queue = [...leafIds].filter((id) => (indegree.get(id) ?? 0) === 0)
  const order: string[] = []
  while (queue.length > 0) {
    const id = queue.shift() as string
    order.push(id)
    for (const edge of outgoing.get(id) ?? []) {
      indegree.set(edge.to, (indegree.get(edge.to) ?? 1) - 1)
      if ((indegree.get(edge.to) ?? 0) === 0) queue.push(edge.to)
    }
  }
  for (const id of order) {
    const source = nodes.get(id) as NetworkNode
    for (const edge of outgoing.get(id) ?? []) {
      const target = nodes.get(edge.to) as NetworkNode
      let requiredStart = source.earliestFinish
      if (edge.type === 'SS') requiredStart = source.earliestStart
      if (edge.type === 'FF') requiredStart = source.earliestFinish - target.duration
      if (edge.type === 'SF') requiredStart = source.earliestStart - target.duration
      target.earliestStart = Math.max(target.earliestStart, requiredStart)
      target.earliestFinish = target.earliestStart + target.duration
    }
  }
  const projectFinish = Math.max(0, ...order.map((id) => (nodes.get(id) as NetworkNode).earliestFinish))
  for (const id of order) {
    const node = nodes.get(id) as NetworkNode
    node.latestFinish = projectFinish
    node.latestStart = node.latestFinish - node.duration
  }
  for (const id of [...order].reverse()) {
    const source = nodes.get(id) as NetworkNode
    for (const edge of outgoing.get(id) ?? []) {
      const target = nodes.get(edge.to) as NetworkNode
      let allowedFinish = target.latestStart
      if (edge.type === 'SS') allowedFinish = target.latestStart + source.duration
      if (edge.type === 'FF') allowedFinish = target.latestFinish
      if (edge.type === 'SF') allowedFinish = target.latestFinish + source.duration
      source.latestFinish = Math.min(source.latestFinish, allowedFinish)
      source.latestStart = source.latestFinish - source.duration
    }
  }
  const criticalIds = new Set<string>()
  for (const id of order) {
    const node = nodes.get(id) as NetworkNode
    if (Math.abs(node.latestStart - node.earliestStart) < 0.001) {
      criticalIds.add(id)
      for (const ancestorId of getAncestorIds(tasks, id)) criticalIds.add(ancestorId)
    }
  }
  return criticalIds
}

export function wouldCreateCycle(dependencies: Dependency[], from: string, to: string): boolean {
  if (from === to) return true
  const graph = new Map<string, string[]>()
  for (const edge of dependencies) {
    const list = graph.get(edge.from) ?? []
    list.push(edge.to)
    graph.set(edge.from, list)
  }
  const stack = [to]
  const visited = new Set<string>()
  while (stack.length > 0) {
    const current = stack.pop() as string
    if (current === from) return true
    if (visited.has(current)) continue
    visited.add(current)
    stack.push(...(graph.get(current) ?? []))
  }
  return false
}
