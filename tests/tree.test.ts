import { describe, expect, it } from 'vitest'
import { createDemoDataset } from '../src/data/demo'
import { findPreviousSibling, flattenTree, getDescendantIds, normalizeTasks, removeTaskBranch } from '../src/utils/tree'

describe('task tree utilities', () => {
  it('builds WBS sequence and summarizes phase dates', () => {
    const dataset = createDemoDataset()
    const phase = dataset.tasks.find((task) => task.id === 'phase-1')
    const firstLeaf = dataset.tasks.find((task) => task.id === 't1')
    const lastLeaf = dataset.tasks.find((task) => task.id === 't5')
    expect(dataset.tasks).toHaveLength(27)
    expect(phase?.wbsCode).toBe('1')
    expect(firstLeaf?.wbsCode).toBe('1.1')
    expect(lastLeaf?.wbsCode).toBe('1.5')
    expect(phase?.startDate).toBe(firstLeaf?.startDate)
    expect(phase?.endDate).toBe(lastLeaf?.endDate)
    expect(phase?.workload).toBe(
      dataset.tasks.filter((task) => task.parentId === 'phase-1').reduce((sum, task) => sum + task.workload, 0),
    )
  })

  it('flattens only expanded branches and removes descendants together', () => {
    const dataset = createDemoDataset()
    const rootsOnly = flattenTree(dataset.tasks, new Set())
    expect(rootsOnly.every((task) => task.parentId === null)).toBe(true)
    expect(rootsOnly).toHaveLength(5)

    const expanded = flattenTree(dataset.tasks, new Set(['phase-1']))
    expect(expanded).toHaveLength(10)
    expect(getDescendantIds(dataset.tasks, 'phase-1')).toHaveLength(5)

    const reduced = removeTaskBranch(dataset.tasks, 'phase-1')
    expect(reduced).toHaveLength(21)
    expect(normalizeTasks(reduced).find((task) => task.id === 'phase-2')?.wbsCode).toBe('1')
  })

  it('finds the previous sibling at the same level', () => {
    const dataset = createDemoDataset()
    const task = dataset.tasks.find((item) => item.id === 't3')!
    expect(findPreviousSibling(dataset.tasks, task)?.id).toBe('t2')
  })
})
