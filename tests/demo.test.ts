import { describe, expect, it } from 'vitest'
import { createDemoDataset, localizeDemoDataset } from '../src/data/demo'

describe('localized demo datasets', () => {
  it('builds complete Chinese and English demo data', () => {
    const chinese = createDemoDataset()
    const english = createDemoDataset('en-US')
    const chineseTask = chinese.tasks.find((task) => task.id === 't1')!
    const englishTask = english.tasks.find((task) => task.id === 't1')!

    expect(chineseTask.name).toBe('项目立项与章程')
    expect(englishTask.name).toBe('Project Charter & Initiation')
    expect(english.resources.find((resource) => resource.id === 'r1')).toMatchObject({
      name: 'Ming Zhang',
      role: 'Project Manager',
    })
    expect(english.tasks.find((task) => task.id === 't4')?.reviewTargets[0].name).toBe(
      'Software Requirements Specification',
    )
    expect(english.tasks.find((task) => task.id === 't14')?.qaTargets[0].name).toBe('Project Plan and Tailoring Sheet')
    expect(englishTask.products[0]).toMatchObject({
      name: 'Project Charter & Initiation Deliverable',
      type: '文档',
      plannedScale: '1 document',
      catalog: 'Project Document Library',
    })

    const visibleBusinessText = [
      ...english.tasks.flatMap((task) => [
        task.name,
        task.description,
        ...task.products.flatMap((product) => [
          product.name,
          product.plannedScale,
          product.catalog,
          product.description,
        ]),
        ...task.attachments.flatMap((attachment) => [attachment.description, attachment.fileName]),
        ...task.reviewTargets.map((target) => target.name),
        ...task.qaTargets.map((target) => target.name),
      ]),
      ...english.resources.flatMap((resource) => [resource.name, resource.role]),
    ]
    expect(visibleBusinessText.filter((value) => /[\u3400-\u9fff]/u.test(value))).toEqual([])
  })

  it('translates known demo text while preserving custom edits', () => {
    const dataset = createDemoDataset()
    const firstTask = dataset.tasks.find((task) => task.id === 't1')!
    const researchTask = dataset.tasks.find((task) => task.id === 't2')!
    const firstResource = dataset.resources.find((resource) => resource.id === 'r1')!
    firstTask.name = 'Custom project task'
    firstTask.products[0].name = 'Custom work product'
    firstResource.name = 'Alex Chen'

    const english = localizeDemoDataset(dataset, 'en-US')
    const englishTask = english.tasks.find((task) => task.id === 't1')!
    const englishResearchTask = english.tasks.find((task) => task.id === 't2')!
    const englishResource = english.resources.find((resource) => resource.id === 'r1')!

    expect(englishTask.name).toBe('Custom project task')
    expect(englishTask.products[0].name).toBe('Custom work product')
    expect(englishResource).toMatchObject({ name: 'Alex Chen', role: 'Project Manager' })
    expect(englishResearchTask.name).toBe('Business Research & Interviews')
    expect(englishResearchTask.products[0].name).toBe('Business Research & Interviews Deliverable')
    expect(researchTask.name).toBe('业务调研与访谈')

    const chineseAgain = localizeDemoDataset(english, 'zh-CN')
    expect(chineseAgain.tasks.find((task) => task.id === 't1')?.name).toBe('Custom project task')
    expect(chineseAgain.tasks.find((task) => task.id === 't2')?.name).toBe('业务调研与访谈')
    expect(chineseAgain.resources.find((resource) => resource.id === 'r2')?.name).toBe('李娜')
  })
})
