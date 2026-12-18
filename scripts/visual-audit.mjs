import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'

const baseUrl = process.env.AUDIT_URL ?? 'http://127.0.0.1:4173/'
const artifactsDir = path.resolve('artifacts')
await mkdir(artifactsDir, { recursive: true })

const launchOptions = {
  channel: process.env.CHROME_PATH ? undefined : 'chrome',
  executablePath: process.env.CHROME_PATH,
  headless: true,
}
const browser = await chromium.launch(launchOptions)

async function auditViewport(name, viewport) {
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.locator('.gantt-component').waitFor()
  await page.waitForTimeout(300)

  const metrics = await page.evaluate(() => ({
    bodyScrollWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
    tasks: document.querySelectorAll('.task-grid-row').length,
    bars: document.querySelectorAll('.task-bar').length,
    milestones: document.querySelectorAll('.milestone-wrap').length,
    dependencies: document.querySelectorAll('.dependency-path').length,
    toolbarButtons: document.querySelectorAll('.tool-button').length,
    timelineScrollWidth: document.querySelector('.timeline-viewport')?.scrollWidth ?? 0,
  }))

  await page.screenshot({ path: path.join(artifactsDir, `${name}.png`), fullPage: true })

  if (name === 'desktop') {
    const taskRow = page.locator('.task-grid-row', { hasText: '甘特图与依赖关系' }).first()
    await taskRow.dblclick()
    await page.locator('.property-dialog').waitFor()
    const dialogTabs = await page.locator('.property-tabs button').count()
    await page.locator('.property-tabs button', { hasText: '资源' }).click()
    await page.waitForTimeout(100)
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-properties.png') })
    await page.locator('.property-dialog .icon-button').first().click()

    await taskRow.click({ button: 'right' })
    const contextMenuVisible = await page.locator('.context-menu').isVisible()
    await page.keyboard.press('Escape')
    await page.mouse.click(8, 8)

    await page.locator('.tool-button', { hasText: '关键路径' }).click()
    await page.waitForTimeout(100)
    const criticalCount = await page.locator('.task-bar.is-critical').count()

    await page.locator('.tool-button', { hasText: '工作量' }).click()
    await page.locator('.workload-dialog').waitFor()
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-workload.png') })
    await page.locator('.workload-dialog .icon-button').click()

    await page.locator('.mode-switch button', { hasText: '只读' }).click()
    const readonlyDisabled = await page.locator('.tool-button').filter({ hasText: '新增' }).isDisabled()
    const readonlyFlag = await page.locator('.readonly-badge').isVisible()

    Object.assign(metrics, {
      dialogTabs,
      contextMenuVisible,
      criticalCount,
      readonlyDisabled,
      readonlyFlag,
    })
  }

  await context.close()
  return { name, metrics, errors }
}

async function auditEnglishViewport(name, viewport) {
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  await page.addInitScript(() => localStorage.setItem('vue-wbs-gantt:demo:locale', 'en-US'))
  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.locator('.gantt-component').waitFor()
  await page.waitForTimeout(300)

  const metrics = await page.evaluate(() => ({
    bodyScrollWidth: document.body.scrollWidth,
    viewportWidth: window.innerWidth,
    toolbarLabel: document.querySelector('.gantt-toolbar')?.getAttribute('aria-label') ?? '',
    headerText: document.querySelector('.task-grid-header')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    timelineHeading:
      document.querySelector('.timeline-pane .pane-heading__left div')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    hasEnglishTask: document.body.textContent?.includes('Gantt & Dependencies') ?? false,
    hasChineseTask: document.body.textContent?.includes('甘特图与依赖关系') ?? false,
    tasks: document.querySelectorAll('.task-grid-row').length,
    bars: document.querySelectorAll('.task-bar').length,
  }))

  await page.screenshot({ path: path.join(artifactsDir, `${name}-en.png`), fullPage: true })
  if (name === 'desktop') {
    await page.locator('.task-grid-row', { hasText: 'Gantt & Dependencies' }).first().dblclick()
    await page.locator('.property-dialog').waitFor()
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-en-properties.png') })
    await page.locator('.property-dialog .icon-button').first().click()

    await page.locator('.tool-button', { hasText: 'Workload' }).click()
    await page.locator('.workload-dialog').waitFor()
    await page.screenshot({ path: path.join(artifactsDir, 'desktop-en-workload.png') })
  }
  await context.close()
  return { name: `${name}-en`, metrics, errors }
}

const results = []
results.push(await auditViewport('desktop', { width: 1440, height: 900 }))
results.push(await auditViewport('mobile', { width: 390, height: 844 }))
results.push(await auditEnglishViewport('desktop', { width: 1440, height: 900 }))
results.push(await auditEnglishViewport('mobile', { width: 390, height: 844 }))
await browser.close()

console.log(JSON.stringify(results, null, 2))
if (results.some((result) => result.errors.length > 0)) process.exitCode = 1
