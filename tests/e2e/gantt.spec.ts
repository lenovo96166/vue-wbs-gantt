import { expect, test } from '@playwright/test'

const STORAGE_KEY = 'vue-wbs-gantt:demo:v1'

async function readStored(page: import('@playwright/test').Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) as string), STORAGE_KEY)
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.gantt-component')).toBeVisible()
})

test('renders the complete WBS gantt and supports search, filters and themes', async ({ page }) => {
  await expect(page.locator('.task-grid-row')).toHaveCount(27)
  await expect(page.locator('.task-bar')).toHaveCount(26)
  await expect(page.locator('.milestone-wrap')).toHaveCount(1)
  await expect(page.locator('.dependency-path')).toHaveCount(20)

  await page.getByRole('searchbox', { name: '搜索任务' }).fill('需求')
  await expect(page.locator('.task-grid-row')).not.toHaveCount(27)
  await expect(page.locator('.task-grid-row', { hasText: '需求分析建模' })).toBeVisible()

  await page.getByRole('searchbox', { name: '搜索任务' }).fill('')
  await page.getByTitle('只显示进度小于 30% 的任务').click()
  await expect(page.locator('.task-grid-row', { hasText: '资源分配与工作量统计' })).toBeVisible()
  await page.getByTitle('只显示进度小于 30% 的任务').click()

  await page.getByTitle('换肤').click()
  await expect(page.locator('.gantt-component')).toHaveClass(/skin-sunrise/)
  await page.getByTitle('换肤').click()
  await expect(page.locator('.gantt-component')).toHaveClass(/skin-graphite/)
})

test('inserts and deletes a sibling task with confirmation', async ({ page }) => {
  await page.locator('.task-grid-row', { hasText: '项目总结与归档' }).click()
  await page.getByTitle('插入同级任务').click()
  await expect(page.locator('.task-grid-row')).toHaveCount(28)
  await expect(page.locator('.task-grid-row', { hasText: '新任务' })).toBeVisible()

  await page.getByTitle('删除任务').click()
  await expect(page.getByRole('alertdialog', { name: '删除任务' })).toBeVisible()
  await page.getByRole('button', { name: '确认删除' }).click()
  await expect(page.locator('.task-grid-row')).toHaveCount(27)

  const stored = await readStored(page)
  expect(stored.tasks).toHaveLength(27)
})

test('saves resource assignments from the multi-tab task properties dialog', async ({ page }) => {
  await page.locator('.task-grid-row', { hasText: '甘特图与依赖关系' }).dblclick()
  const dialog = page.locator('.property-dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '资源' }).click()
  await dialog.getByRole('button', { name: '新增' }).click()
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(dialog).toBeHidden()

  const stored = await readStored(page)
  const task = stored.tasks.find((item: { id: string }) => item.id === 't12')
  expect(task.assignments).toHaveLength(4)
  expect(task.workload).toBe(task.assignments.reduce((sum: number, item: { units: number }) => sum + item.units, 0))
})

test('drags a task bar to reschedule and connects a dependency from the endpoint handle', async ({ page }) => {
  const sourceBar = page.locator('.task-bar[data-row-task-id="t12"]')
  const targetBar = page.locator('.task-bar[data-row-task-id="t14"]')
  await sourceBar.scrollIntoViewIfNeeded()
  await page.locator('.task-grid-row', { hasText: '甘特图与依赖关系' }).click()

  const before = await readStored(page)
  const beforeStart = before.tasks.find((item: { id: string }) => item.id === 't12').startDate
  const sourceBox = await sourceBar.boundingBox()
  expect(sourceBox).not.toBeNull()
  if (!sourceBox) return
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(sourceBox.x + sourceBox.width / 2 + 52, sourceBox.y + sourceBox.height / 2, { steps: 6 })
  await page.mouse.up()

  await expect
    .poll(async () => {
      const current = await readStored(page)
      return current.tasks.find((item: { id: string }) => item.id === 't12').startDate
    })
    .not.toBe(beforeStart)

  await targetBar.scrollIntoViewIfNeeded()
  const linkHandle = sourceBar.locator('.link-handle')
  const handleBox = await linkHandle.boundingBox()
  const targetBox = await targetBar.boundingBox()
  expect(handleBox).not.toBeNull()
  expect(targetBox).not.toBeNull()
  if (!handleBox || !targetBox) return
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + 18, targetBox.y + targetBox.height / 2, { steps: 10 })
  await page.mouse.up()

  await expect
    .poll(async () => {
      const current = await readStored(page)
      return current.dependencies.length
    })
    .toBe(21)
  const stored = await readStored(page)
  expect(
    stored.dependencies.some((item: { from: string; to: string }) => item.from === 't12' && item.to === 't14'),
  ).toBe(true)
})

test('disables editing controls in readonly mode while keeping the timeline visible', async ({ page }) => {
  await page.locator('.mode-switch button', { hasText: '只读' }).click()
  await expect(page.getByTitle('插入同级任务')).toBeDisabled()
  await expect(page.getByTitle('保存任务顺序')).toBeDisabled()
  await expect(page.locator('.readonly-badge')).toBeVisible()
  await page.locator('.task-grid-row', { hasText: '甘特图与依赖关系' }).dblclick()
  await expect(page.locator('.property-dialog')).toHaveCount(0)
})

test('uses a timeline-first mobile layout with an overlay task drawer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.locator('.timeline-pane')).toBeVisible()
  await expect(page.locator('.timeline-content')).toBeVisible()
  await expect(page.locator('.task-grid-pane')).toHaveCount(0)
  await expect(page.locator('.task-bar')).toHaveCount(26)

  await page.getByTitle('展开任务表').click()
  await expect(page.locator('.task-grid-pane')).toBeVisible()
  await expect(page.locator('.task-grid-row')).toHaveCount(27)
  const box = await page.locator('.task-grid-pane').boundingBox()
  expect(box?.width).toBeLessThanOrEqual(380)
})

test('switches the full interface between Chinese and English', async ({ page }) => {
  await page.locator('.language-switch button', { hasText: 'EN' }).click()
  await expect(page.locator('.gantt-toolbar')).toHaveAttribute('aria-label', 'Gantt chart toolbar')
  await expect(page.locator('.task-grid-header')).toContainText('Task Name')
  await expect(page.getByRole('searchbox', { name: 'Search tasks' })).toBeVisible()
  await expect(page.locator('.gantt-statusbar')).toContainText('27 tasks')
  await expect(page.locator('.timeline-pane .pane-heading')).toContainText('Gantt Chart')
  await expect(page.locator('.task-grid-row', { hasText: 'Gantt & Dependencies' })).toBeVisible()
  await expect(page.locator('.task-grid-row', { hasText: '甘特图与依赖关系' })).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('vue-wbs-gantt:demo:locale'))).toBe('en-US')
  const stored = await readStored(page)
  expect(stored.tasks.find((task: { id: string }) => task.id === 't12').name).toBe('Gantt & Dependencies')
  expect(stored.resources.find((resource: { id: string }) => resource.id === 'r1').name).toBe('Ming Zhang')

  await page.locator('.task-grid-row', { hasText: 'Gantt & Dependencies' }).dblclick()
  const dialog = page.locator('.property-dialog')
  await expect(dialog.getByRole('heading', { name: 'Edit Task' })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Resources' })).toBeVisible()
  await expect(dialog.locator('select').first()).toContainText('Ming Zhang')
  await dialog.getByRole('button', { name: 'Close' }).click()

  await page.reload()
  await expect(page.locator('.gantt-toolbar')).toHaveAttribute('aria-label', 'Gantt chart toolbar')
  await expect(page.locator('.task-grid-row', { hasText: 'Gantt & Dependencies' })).toBeVisible()
  await page.locator('.language-tool').click()
  await expect(page.locator('.gantt-toolbar')).toHaveAttribute('aria-label', '甘特图工具栏')
  await expect(page.locator('.task-grid-header')).toContainText('任务名称')
  await expect(page.locator('.task-grid-row', { hasText: '甘特图与依赖关系' })).toBeVisible()
})
