import { describe, expect, it } from 'vitest'
import type { Dependency, Task } from '../src/types/gantt'
import { calculateCriticalPath, wouldCreateCycle } from '../src/utils/criticalPath'

function task(id: string, duration: number): Task {
  return {
    id,
    parentId: null,
    name: id,
    wbsCode: id,
    order: 1,
    startDate: '2026-12-01',
    endDate: '2026-12-10',
    actualStartDate: '',
    actualEndDate: '',
    duration,
    percentDone: 0,
    workload: 0,
    realWorkload: 0,
    cost: 0,
    type: '工程活动',
    phase: '开发阶段',
    priority: '中',
    reviewerId: '',
    isMilestone: false,
    isPhase: false,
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

const tasks = [task('A', 3), task('B', 2), task('C', 4), task('D', 1)]
const dependencies: Dependency[] = [
  { id: '1', from: 'A', to: 'B', type: 'FS' },
  { id: '2', from: 'A', to: 'C', type: 'FS' },
  { id: '3', from: 'B', to: 'D', type: 'FS' },
  { id: '4', from: 'C', to: 'D', type: 'FS' },
]

describe('critical path', () => {
  it('selects the longest dependency chain', () => {
    const result = calculateCriticalPath(tasks, dependencies)
    expect([...result].sort()).toEqual(['A', 'C', 'D'])
  })

  it('detects cycles before a dependency is created', () => {
    expect(wouldCreateCycle(dependencies, 'D', 'A')).toBe(true)
    expect(wouldCreateCycle(dependencies, 'B', 'C')).toBe(false)
    expect(wouldCreateCycle(dependencies, 'A', 'A')).toBe(true)
  })
})
