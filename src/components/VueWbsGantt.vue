<script setup lang="ts">
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpToLine,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Download,
  Filter,
  LocateFixed,
  Maximize2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Route,
  Save,
  Search,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TaskPropertiesDialog from './TaskPropertiesDialog.vue'
import WorkloadDialog from './WorkloadDialog.vue'
import type { Dependency, DependencyType, ProjectDataset, Resource, SkinName, Task } from '../types/gantt'
import { calculateCriticalPath, wouldCreateCycle } from '../utils/criticalPath'
import {
  addDays,
  businessDaysInclusive,
  daysBetween,
  eachDate,
  formatChineseDate,
  formatMonthLabel,
  formatShortDate,
  maxDate,
  minDate,
  todayISO,
  weekdayShort,
} from '../utils/date'
import {
  childrenByParent,
  findPreviousSibling,
  flattenFilteredTree,
  flattenTree,
  getAncestorIds,
  getDescendantIds,
  normalizeTasks,
  removeTaskBranch,
} from '../utils/tree'

const ROW_HEIGHT = 40
const HEADER_HEIGHT = 54

const tasks = defineModel<Task[]>('tasks', { required: true })
const dependencies = defineModel<Dependency[]>('dependencies', { required: true })
const resources = defineModel<Resource[]>('resources', { required: true })

const props = defineProps<{
  readonly?: boolean
}>()

const emit = defineEmits<{
  notify: [message: string, tone?: 'info' | 'success' | 'warning' | 'error']
}>()

interface ContextMenuState {
  x: number
  y: number
  taskId: string
}

interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  action: () => void
}

interface BarDragState {
  taskId: string
  mode: 'move' | 'resize-start' | 'resize-end'
  startX: number
  originalStart: string
  originalEnd: string
}

interface DragPreview {
  taskId: string
  startDate: string
  endDate: string
}

const rootRef = ref<HTMLElement | null>(null)
const leftViewport = ref<HTMLElement | null>(null)
const rightViewport = ref<HTMLElement | null>(null)
const timelineBody = ref<HTMLElement | null>(null)
const importInput = ref<HTMLInputElement | null>(null)

const parentIds = computed(() => new Set(tasks.value.map((task) => task.parentId).filter(Boolean) as string[]))
const initialExpanded = tasks.value
  .filter((task) => parentIds.value.has(task.id) || task.isPhase)
  .map((task) => task.id)
const expandedIds = ref(new Set<string>(initialExpanded))
const selectedId = ref<string>(tasks.value.find((task) => task.id === 't12')?.id ?? tasks.value[0]?.id ?? '')
const searchQuery = ref('')
const progressOnly = ref(false)
const showCritical = ref(false)
const skin = ref<SkinName>('classic')
const dayWidth = ref(26)
const initialViewportWidth = typeof window === 'undefined' ? 1440 : window.innerWidth
const leftWidth = ref(Math.min(720, Math.max(320, Math.round(initialViewportWidth * 0.48))))
const leftCollapsed = ref(initialViewportWidth < 760)
const contextMenu = ref<ContextMenuState | null>(null)
const propertiesTaskId = ref<string | null>(null)
const workloadDialogOpen = ref(false)
const confirmState = ref<ConfirmState | null>(null)
const dragState = ref<BarDragState | null>(null)
const dragPreview = ref<DragPreview | null>(null)
const linkingFromId = ref<string | null>(null)
const linkPoint = ref<{ x: number; y: number } | null>(null)
const splitterDrag = ref<{ startX: number; startWidth: number } | null>(null)
const timelineScrollLeft = ref(0)
const timelineViewportWidth = ref(0)
let syncingScroll = false
let timelineResizeObserver: ResizeObserver | null = null

const columns = [
  { key: 'wbs', label: 'WBS', width: 62 },
  { key: 'percent', label: '完成百分比', width: 74 },
  { key: 'order', label: '编号', width: 50 },
  { key: 'type', label: '任务类型', width: 94 },
  { key: 'name', label: '任务名称', width: 236 },
  { key: 'resources', label: '资源名称', width: 156 },
  { key: 'workload', label: '计划工作量', width: 94 },
  { key: 'duration', label: '工期', width: 56 },
  { key: 'start', label: '计划开始日期', width: 112 },
  { key: 'end', label: '计划结束日期', width: 112 },
  { key: 'front', label: '前置任务', width: 78 },
  { key: 'actualStart', label: '实际开始日期', width: 112 },
  { key: 'actualEnd', label: '实际结束日期', width: 112 },
  { key: 'realWorkload', label: '实际工作量', width: 92 },
  { key: 'pubstate', label: '发布状态', width: 76 },
  { key: 'state', label: '任务状态', width: 76 },
] as const

const leftContentWidth = computed(() => columns.reduce((sum, column) => sum + column.width, 0))
const resourceMap = computed(() => new Map(resources.value.map((item) => [item.id, item])))
const isFiltering = computed(() => Boolean(searchQuery.value.trim()) || progressOnly.value)

const visibleTasks = computed(() => {
  if (!isFiltering.value) return flattenTree(tasks.value, expandedIds.value)
  const query = searchQuery.value.trim().toLowerCase()
  return flattenFilteredTree(tasks.value, expandedIds.value, (task) => {
    const matchesQuery = !query || task.name.toLowerCase().includes(query) || task.wbsCode.toLowerCase().includes(query)
    const matchesProgress = !progressOnly.value || task.percentDone < 30
    return matchesQuery && matchesProgress
  })
})

const rowIndexMap = computed(() => new Map(visibleTasks.value.map((task, index) => [task.id, index])))
const levelMap = computed(
  () => new Map(tasks.value.map((task) => [task.id, getAncestorIds(tasks.value, task.id).length])),
)
const taskMap = computed(() => new Map(tasks.value.map((task) => [task.id, task])))
const selectedTask = computed(() => (selectedId.value ? taskMap.value.get(selectedId.value) : undefined))
const propertiesTask = computed(() => (propertiesTaskId.value ? taskMap.value.get(propertiesTaskId.value) : undefined))
const childrenMap = computed(() => childrenByParent(tasks.value))
const criticalPathIds = computed(() => calculateCriticalPath(tasks.value, dependencies.value))
const criticalPathSize = computed(() => [...criticalPathIds.value].filter((id) => !parentIds.value.has(id)).length)

const rangeStart = computed(() => {
  const earliest = tasks.value.length ? tasks.value.map((task) => task.startDate).reduce(minDate) : todayISO()
  return addDays(minDate(earliest, todayISO()), -10)
})

const rangeEnd = computed(() => {
  const latest = tasks.value.length ? tasks.value.map((task) => task.endDate).reduce(maxDate) : todayISO()
  return addDays(maxDate(latest, todayISO()), 16)
})

const timelineDays = computed(() => eachDate(rangeStart.value, rangeEnd.value))
const timelineWidth = computed(() => timelineDays.value.length * dayWidth.value)
const timelineBodyHeight = computed(() => Math.max(visibleTasks.value.length * ROW_HEIGHT, 320))
const todayX = computed(() => {
  const value = todayISO()
  if (value < rangeStart.value || value > rangeEnd.value) return -1
  return daysBetween(rangeStart.value, value) * dayWidth.value
})

const monthSpans = computed(() => {
  const spans: Array<{ key: string; label: string; width: number }> = []
  for (const date of timelineDays.value) {
    const key = date.slice(0, 7)
    const current = spans.at(-1)
    if (current?.key === key) current.width += dayWidth.value
    else spans.push({ key, label: formatMonthLabel(date), width: dayWidth.value })
  }
  return spans
})

const tickStep = computed(() => {
  if (dayWidth.value >= 28) return 1
  if (dayWidth.value >= 18) return 2
  if (dayWidth.value >= 12) return 4
  return 7
})

const headerTicks = computed(() =>
  timelineDays.value
    .map((date, index) => ({ date, index }))
    .filter((item) => item.index % tickStep.value === 0)
    .map((item) => ({ ...item, width: Math.max(dayWidth.value * tickStep.value, 28) })),
)

const visibleHeaderTicks = computed(() =>
  headerTicks.value.filter((tick) => {
    if (timelineViewportWidth.value === 0) return true
    const viewportLeft = tick.index * dayWidth.value - timelineScrollLeft.value
    return viewportLeft >= -0.5 && viewportLeft + tick.width <= timelineViewportWidth.value + 0.5
  }),
)

const visibleDependencies = computed(() =>
  dependencies.value
    .map((dependency) => {
      if (!rowIndexMap.value.has(dependency.from) || !rowIndexMap.value.has(dependency.to)) return null
      const fromTask = taskMap.value.get(dependency.from)
      const toTask = taskMap.value.get(dependency.to)
      if (!fromTask || !toTask) return null
      const fromGeometry = geometryFor(fromTask)
      const toGeometry = geometryFor(toTask)
      const fromRow = rowIndexMap.value.get(fromTask.id) as number
      const toRow = rowIndexMap.value.get(toTask.id) as number
      const sourceSide = dependency.type.startsWith('S') ? 'start' : 'end'
      const targetSide = dependency.type.endsWith('S') ? 'start' : 'end'
      const sx = fromGeometry.x + (sourceSide === 'start' ? 0 : fromGeometry.width)
      const sy = fromRow * ROW_HEIGHT + ROW_HEIGHT / 2
      const tx = toGeometry.x + (targetSide === 'start' ? 0 : toGeometry.width)
      const ty = toRow * ROW_HEIGHT + ROW_HEIGHT / 2
      const outX = sx + (sourceSide === 'start' ? -14 : 14)
      const inX = tx + (targetSide === 'start' ? -14 : 14)
      let midX = (outX + inX) / 2
      if (Math.abs(outX - inX) < 26) midX = Math.max(outX, inX) + 20
      const path = `M ${sx} ${sy} H ${outX} H ${midX} V ${ty} H ${tx}`
      return {
        ...dependency,
        path,
        critical: criticalPathIds.value.has(dependency.from) && criticalPathIds.value.has(dependency.to),
        violation: dependencyViolation(dependency, fromTask, toTask),
      }
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item)),
)

const linkPreviewPath = computed(() => {
  if (!linkingFromId.value || !linkPoint.value) return ''
  const fromTask = taskMap.value.get(linkingFromId.value)
  const row = rowIndexMap.value.get(linkingFromId.value)
  if (!fromTask || row === undefined) return ''
  const geometry = geometryFor(fromTask)
  const sx = geometry.x + geometry.width
  const sy = row * ROW_HEIGHT + ROW_HEIGHT / 2
  const tx = linkPoint.value.x
  const ty = linkPoint.value.y
  const midX = Math.max(sx + 16, (sx + tx) / 2)
  return `M ${sx} ${sy} H ${midX} V ${ty} H ${tx}`
})

const selectedDependencyBlocked = computed(() => {
  if (!selectedTask.value) return true
  return dependencies.value.some(
    (dependency) => dependency.from === selectedTask.value?.id || dependency.to === selectedTask.value?.id,
  )
})

const canIndent = computed(
  () =>
    !props.readonly &&
    Boolean(selectedTask.value) &&
    selectedTask.value?.pubstate !== 1 &&
    !selectedDependencyBlocked.value &&
    Boolean(findPreviousSibling(tasks.value, selectedTask.value as Task)),
)

const canOutdent = computed(
  () =>
    !props.readonly &&
    Boolean(selectedTask.value?.parentId) &&
    selectedTask.value?.pubstate !== 1 &&
    !selectedDependencyBlocked.value,
)

function taskStart(task: Task) {
  return dragPreview.value?.taskId === task.id ? dragPreview.value.startDate : task.startDate
}

function taskEnd(task: Task) {
  return dragPreview.value?.taskId === task.id ? dragPreview.value.endDate : task.endDate
}

function geometryFor(task: Task) {
  const start = taskStart(task)
  const end = taskEnd(task)
  const x = Math.max(0, daysBetween(rangeStart.value, start) * dayWidth.value)
  const width = Math.max(dayWidth.value, (daysBetween(start, end) + 1) * dayWidth.value)
  return { x, width }
}

function rowTop(taskId: string) {
  return (rowIndexMap.value.get(taskId) ?? 0) * ROW_HEIGHT
}

function dependencyViolation(dependency: Dependency, fromTask: Task, toTask: Task) {
  switch (dependency.type) {
    case 'FS':
      return toTask.startDate < addDays(fromTask.endDate, 1)
    case 'SS':
      return toTask.startDate < fromTask.startDate
    case 'FF':
      return toTask.endDate < fromTask.endDate
    case 'SF':
      return toTask.endDate < fromTask.startDate
  }
}

function resourceNames(task: Task) {
  const names = task.assignments.map((assignment) => resourceMap.value.get(assignment.resourceId)?.name).filter(Boolean)
  return names.length > 0 ? names.join('、') : '—'
}

function predecessorOrders(task: Task) {
  const ids = dependencies.value.filter((dependency) => dependency.to === task.id).map((dependency) => dependency.from)
  const orders = ids.map((id) => taskMap.value.get(id)?.order).filter((value): value is number => Boolean(value))
  return orders.length > 0 ? orders.join(', ') : '—'
}

function isParent(taskId: string) {
  return parentIds.value.has(taskId)
}

function isExpanded(taskId: string) {
  return expandedIds.value.has(taskId)
}

function toggleExpand(taskId: string, event?: Event) {
  event?.stopPropagation()
  const next = new Set(expandedIds.value)
  if (next.has(taskId)) next.delete(taskId)
  else next.add(taskId)
  expandedIds.value = next
}

function selectTask(taskId: string) {
  selectedId.value = taskId
  contextMenu.value = null
}

function updateTasks(nextTasks: Task[]) {
  tasks.value = normalizeTasks(nextTasks)
}

function updateSingleTask(taskId: string, updater: (task: Task) => Task) {
  updateTasks(tasks.value.map((task) => (task.id === taskId ? updater(task) : task)))
}

function notify(message: string, tone: 'info' | 'success' | 'warning' | 'error' = 'success') {
  emit('notify', message, tone)
}

function showContextMenu(event: MouseEvent, task: Task) {
  selectTask(task.id)
  if (props.readonly) return
  event.preventDefault()
  const menuWidth = 212
  const menuHeight = 246
  contextMenu.value = {
    taskId: task.id,
    x: Math.min(event.clientX, window.innerWidth - menuWidth - 8),
    y: Math.min(event.clientY, window.innerHeight - menuHeight - 8),
  }
}

function openProperties(task = selectedTask.value) {
  if (!task || props.readonly) return
  propertiesTaskId.value = task.id
  contextMenu.value = null
}

function saveProperties(payload: { task: Task; dependencies: Dependency[] }) {
  updateTasks(tasks.value.map((task) => (task.id === payload.task.id ? payload.task : task)))
  dependencies.value = payload.dependencies
  const updatedTask = tasks.value.find((task) => task.id === payload.task.id)
  if (updatedTask?.parentId) {
    const nextExpanded = new Set(expandedIds.value)
    getAncestorIds(tasks.value, updatedTask.id).forEach((id) => nextExpanded.add(id))
    nextExpanded.add(updatedTask.id)
    expandedIds.value = nextExpanded
  }
  propertiesTaskId.value = null
  notify(`任务「${payload.task.name}」已保存`)
}

function createBlankTask(selected: Task, order: number): Task {
  const startDate = selected.startDate
  const endDate = addDays(startDate, 2)
  return {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    parentId: selected.parentId,
    name: '新任务',
    wbsCode: '',
    order,
    startDate,
    endDate,
    actualStartDate: '',
    actualEndDate: '',
    duration: businessDaysInclusive(startDate, endDate),
    percentDone: 0,
    workload: 0,
    realWorkload: 0,
    cost: 0,
    type: '工程活动',
    phase: selected.phase,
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

function insertTask(relative: 'before' | 'after') {
  const selected = selectedTask.value
  if (!selected || props.readonly) return
  const newTask = createBlankTask(selected, selected.order + (relative === 'before' ? -0.5 : 0.5))
  updateTasks([...tasks.value, newTask])
  if (newTask.parentId) {
    const next = new Set(expandedIds.value)
    next.add(newTask.parentId)
    expandedIds.value = next
  }
  selectedId.value = newTask.id
  contextMenu.value = null
  notify(relative === 'before' ? '已在当前任务上方插入任务' : '已在当前任务下方插入任务')
  nextTick(() => scrollTaskIntoView(newTask.id))
}

function requestDelete(task = selectedTask.value) {
  if (!task || props.readonly) return
  contextMenu.value = null
  if (task.pubstate === 1) {
    notify('已发布任务不能删除', 'warning')
    return
  }
  confirmState.value = {
    title: '删除任务',
    message: isParent(task.id)
      ? `确认删除「${task.name}」及其全部子任务？相关依赖关系也会一并移除。`
      : `确认删除「${task.name}」？相关依赖关系也会一并移除。`,
    confirmLabel: '确认删除',
    action: () => {
      const removedIds = new Set([task.id, ...getDescendantIds(tasks.value, task.id)])
      const currentIndex = visibleTasks.value.findIndex((item) => item.id === task.id)
      const nextSelection = visibleTasks.value[currentIndex + 1] ?? visibleTasks.value[currentIndex - 1]
      updateTasks(removeTaskBranch(tasks.value, task.id))
      dependencies.value = dependencies.value.filter(
        (dependency) => !removedIds.has(dependency.from) && !removedIds.has(dependency.to),
      )
      selectedId.value = nextSelection?.id ?? tasks.value[0]?.id ?? ''
      confirmState.value = null
      notify(`任务「${task.name}」已删除`)
    },
  }
}

function togglePublish(task = selectedTask.value) {
  if (!task || props.readonly) return
  const nextState: 0 | 1 = task.pubstate === 1 ? 0 : 1
  updateSingleTask(task.id, (item) => ({ ...item, pubstate: nextState }))
  contextMenu.value = null
  notify(nextState === 1 ? `任务「${task.name}」已发布` : `任务「${task.name}」已取消发布`)
}

function indentTask() {
  const selected = selectedTask.value
  if (!selected || !canIndent.value || props.readonly) {
    notify('当前任务不能降级，请检查前置依赖、发布状态和上一个同级任务', 'warning')
    return
  }
  const previous = findPreviousSibling(tasks.value, selected)
  if (!previous) return
  const childOrders = (childrenMap.value.get(previous.id) ?? []).map((item) => item.order)
  const order = childOrders.length > 0 ? Math.max(...childOrders) + 1 : 1
  updateSingleTask(selected.id, (item) => ({ ...item, parentId: previous.id, order }))
  const nextExpanded = new Set(expandedIds.value)
  nextExpanded.add(previous.id)
  expandedIds.value = nextExpanded
  notify(`任务「${selected.name}」已降级为「${previous.name}」的子任务`)
}

function outdentTask() {
  const selected = selectedTask.value
  if (!selected?.parentId || !canOutdent.value || props.readonly) {
    notify('当前任务不能升级，请检查前置依赖、发布状态和父级任务', 'warning')
    return
  }
  const parent = taskMap.value.get(selected.parentId)
  if (!parent) return
  updateSingleTask(selected.id, (item) => ({
    ...item,
    parentId: parent.parentId,
    order: parent.order + 0.5,
  }))
  notify(`任务「${selected.name}」已升级`)
}

function saveOrder() {
  if (props.readonly) return
  tasks.value = normalizeTasks(tasks.value.map((task) => ({ ...task })))
  notify('任务顺序与 WBS 编号已保存')
}

function zoomIn() {
  dayWidth.value = Math.min(52, Math.round(dayWidth.value * 1.2))
}

function zoomOut() {
  dayWidth.value = Math.max(4, Math.round(dayWidth.value / 1.2))
}

function zoomToFit() {
  const width = rightViewport.value?.clientWidth ?? 900
  dayWidth.value = Math.max(4, Math.min(40, Math.floor((width - 12) / Math.max(1, timelineDays.value.length))))
  notify('已按当前窗口显示全部计划周期', 'info')
}

function expandAll() {
  expandedIds.value = new Set(tasks.value.filter((task) => parentIds.value.has(task.id)).map((task) => task.id))
}

function showAllTasks() {
  searchQuery.value = ''
  progressOnly.value = false
  expandAll()
  nextTick(zoomToFit)
}

function toggleProgressFilter() {
  progressOnly.value = !progressOnly.value
  if (progressOnly.value && searchQuery.value) searchQuery.value = ''
}

function cycleSkin() {
  const skins: SkinName[] = ['classic', 'sunrise', 'graphite']
  const index = skins.indexOf(skin.value)
  skin.value = skins[(index + 1) % skins.length]
  const labels: Record<SkinName, string> = {
    classic: '经典蓝',
    sunrise: '暖阳',
    graphite: '石墨深色',
  }
  notify(`已切换为「${labels[skin.value]}」外观`, 'info')
}

function scrollTaskIntoView(taskId: string) {
  const rowIndex = rowIndexMap.value.get(taskId)
  if (rowIndex === undefined) return
  const top = Math.max(0, rowIndex * ROW_HEIGHT - 120)
  leftViewport.value?.scrollTo({ top, behavior: 'smooth' })
  rightViewport.value?.scrollTo({ top, behavior: 'smooth' })
}

function scrollToToday() {
  if (todayX.value < 0 || !rightViewport.value) return
  const tickWidth = dayWidth.value * tickStep.value
  const target = Math.max(0, todayX.value - rightViewport.value.clientWidth * 0.45)
  const alignedTarget = Math.floor(target / tickWidth) * tickWidth
  rightViewport.value.scrollTo({
    left: alignedTarget,
    behavior: 'smooth',
  })
}

function scrollToLatestTask() {
  if (!visibleTasks.value.length) return
  const latest = [...visibleTasks.value].sort((a, b) => b.endDate.localeCompare(a.endDate))[0]
  selectedId.value = latest.id
  const rowIndex = rowIndexMap.value.get(latest.id) ?? 0
  const geometry = geometryFor(latest)
  rightViewport.value?.scrollTo({
    left: Math.max(0, geometry.x + geometry.width - (rightViewport.value?.clientWidth ?? 800) / 2),
    top: Math.max(0, rowIndex * ROW_HEIGHT - 160),
    behavior: 'smooth',
  })
  leftViewport.value?.scrollTo({ top: Math.max(0, rowIndex * ROW_HEIGHT - 160), behavior: 'smooth' })
  notify(`已定位到结束最晚的任务「${latest.name}」`, 'info')
}

function syncVerticalScroll(source: HTMLElement, target: HTMLElement | null) {
  if (!target || syncingScroll) return
  syncingScroll = true
  target.scrollTop = source.scrollTop
  requestAnimationFrame(() => {
    syncingScroll = false
  })
}

function syncFromLeft() {
  if (leftViewport.value) syncVerticalScroll(leftViewport.value, rightViewport.value)
}

function syncFromRight() {
  if (rightViewport.value) {
    timelineScrollLeft.value = rightViewport.value.scrollLeft
    timelineViewportWidth.value = rightViewport.value.clientWidth
    syncVerticalScroll(rightViewport.value, leftViewport.value)
  }
}

function measureTimelineViewport() {
  if (!rightViewport.value) return
  timelineScrollLeft.value = rightViewport.value.scrollLeft
  timelineViewportWidth.value = rightViewport.value.clientWidth
}

function toggleLeftPane() {
  leftCollapsed.value = !leftCollapsed.value
}

function startSplitterDrag(event: PointerEvent) {
  if (leftCollapsed.value) return
  splitterDrag.value = { startX: event.clientX, startWidth: leftWidth.value }
  event.preventDefault()
}

function beginBarDrag(event: PointerEvent, task: Task, mode: BarDragState['mode']) {
  if (props.readonly) return
  selectTask(task.id)
  if (isParent(task.id)) return
  if (task.pubstate === 1) {
    notify('已发布任务不能拖拽调整计划日期', 'warning')
    return
  }
  dragState.value = {
    taskId: task.id,
    mode,
    startX: event.clientX,
    originalStart: task.startDate,
    originalEnd: task.endDate,
  }
  dragPreview.value = { taskId: task.id, startDate: task.startDate, endDate: task.endDate }
  event.preventDefault()
}

function beginDependencyLink(event: PointerEvent, task: Task) {
  if (props.readonly) return
  selectTask(task.id)
  if (isParent(task.id) || task.pubstate === 1) {
    notify('请从已发布或叶子任务末尾的圆点拖出依赖线', 'warning')
    return
  }
  linkingFromId.value = task.id
  updateLinkPoint(event)
  event.preventDefault()
}

function updateLinkPoint(event: PointerEvent) {
  const rect = timelineBody.value?.getBoundingClientRect()
  if (!rect) return
  linkPoint.value = {
    x: Math.max(0, Math.min(timelineWidth.value, event.clientX - rect.left)),
    y: Math.max(0, Math.min(timelineBodyHeight.value, event.clientY - rect.top)),
  }
}

function onWindowPointerMove(event: PointerEvent) {
  if (dragState.value) {
    const state = dragState.value
    const delta = Math.round((event.clientX - state.startX) / dayWidth.value)
    let startDate = state.originalStart
    let endDate = state.originalEnd
    if (state.mode === 'move') {
      startDate = addDays(state.originalStart, delta)
      endDate = addDays(state.originalEnd, delta)
    } else if (state.mode === 'resize-start') {
      startDate = addDays(state.originalStart, delta)
      if (startDate > state.originalEnd) startDate = state.originalEnd
    } else {
      endDate = addDays(state.originalEnd, delta)
      if (endDate < state.originalStart) endDate = state.originalStart
    }
    dragPreview.value = { taskId: state.taskId, startDate, endDate }
  }
  if (linkingFromId.value && linkPoint.value) updateLinkPoint(event)
  if (splitterDrag.value) {
    const next = splitterDrag.value.startWidth + (event.clientX - splitterDrag.value.startX)
    leftWidth.value = Math.max(360, Math.min(Math.min(980, window.innerWidth * 0.66), next))
  }
}

function onWindowPointerUp(event: PointerEvent) {
  if (dragState.value && dragPreview.value) {
    const { taskId, startDate, endDate } = dragPreview.value
    const state = dragState.value
    if (startDate !== state.originalStart || endDate !== state.originalEnd) {
      updateSingleTask(taskId, (task) => ({
        ...task,
        startDate,
        endDate,
        duration: businessDaysInclusive(startDate, endDate),
      }))
      const movedTask = taskMap.value.get(taskId)
      if (movedTask) notify(`已调整「${movedTask.name}」计划日期`)
    }
  }
  if (linkingFromId.value) {
    const fromId = linkingFromId.value
    const targetElement = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-row-task-id]')
    const toId = targetElement?.getAttribute('data-row-task-id')
    if (toId && toId !== fromId) createDependency(fromId, toId)
  }
  dragState.value = null
  dragPreview.value = null
  linkingFromId.value = null
  linkPoint.value = null
  splitterDrag.value = null
}

function createDependency(from: string, to: string, type: DependencyType = 'FS') {
  if (dependencies.value.some((item) => item.from === from && item.to === to)) {
    notify('这两个任务之间已经存在依赖关系', 'warning')
    return
  }
  if (wouldCreateCycle(dependencies.value, from, to)) {
    notify('不能创建循环依赖', 'error')
    return
  }
  const dependency: Dependency = {
    id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    from,
    to,
    type,
  }
  dependencies.value = [...dependencies.value, dependency]
  const fromTask = taskMap.value.get(from)
  const toTask = taskMap.value.get(to)
  notify(`已建立依赖：${fromTask?.name ?? from} → ${toTask?.name ?? to}`)
}

function onDocumentPointerDown(event: PointerEvent) {
  if (contextMenu.value && !(event.target as HTMLElement).closest('.context-menu')) {
    contextMenu.value = null
  }
}

function chooseImport() {
  if (props.readonly) return
  importInput.value?.click()
}

function onImportSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result)) as ProjectDataset | Task[]
      if (Array.isArray(parsed)) {
        if (parsed.some((item) => !item.id || !item.name || !item.startDate || !item.endDate)) {
          throw new Error('任务字段不完整')
        }
        tasks.value = normalizeTasks(parsed)
        dependencies.value = []
        notify(`已导入 ${parsed.length} 条任务`)
      } else {
        if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.dependencies) || !Array.isArray(parsed.resources)) {
          throw new Error('文件结构不正确')
        }
        tasks.value = normalizeTasks(parsed.tasks)
        dependencies.value = parsed.dependencies
        resources.value = parsed.resources
        notify(`已导入 ${parsed.tasks.length} 条任务和 ${parsed.dependencies.length} 条依赖`)
      }
      expandAll()
      selectedId.value = tasks.value[0]?.id ?? ''
      nextTick(scrollToToday)
    } catch (error) {
      notify(`导入失败：${error instanceof Error ? error.message : '无法解析 JSON'}`, 'error')
    }
    input.value = ''
  }
  reader.readAsText(file, 'utf-8')
}

async function exportPng() {
  if (!rootRef.value) return
  try {
    const { toPng } = await import('html-to-image')
    const backgroundColor = getComputedStyle(rootRef.value).getPropertyValue('--surface').trim() || '#ffffff'
    const dataUrl = await toPng(rootRef.value, {
      cacheBust: true,
      pixelRatio: 2,
      backgroundColor,
      filter: (node) => !(node instanceof HTMLElement && node.dataset.exportIgnore === 'true'),
    })
    const link = document.createElement('a')
    link.download = `wbs-gantt-${todayISO()}.png`
    link.href = dataUrl
    link.click()
    notify('甘特图图片已导出')
  } catch {
    notify('导出图片失败，请稍后重试', 'error')
  }
}

watch(
  () => tasks.value.map((task) => task.id).join('|'),
  () => {
    if (selectedId.value && !taskMap.value.has(selectedId.value)) {
      selectedId.value = tasks.value[0]?.id ?? ''
    }
  },
)

onMounted(() => {
  window.addEventListener('pointermove', onWindowPointerMove)
  window.addEventListener('pointerup', onWindowPointerUp)
  document.addEventListener('pointerdown', onDocumentPointerDown)
  timelineResizeObserver = new ResizeObserver(measureTimelineViewport)
  if (rightViewport.value) timelineResizeObserver.observe(rightViewport.value)
  nextTick(() => {
    measureTimelineViewport()
    scrollToToday()
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  timelineResizeObserver?.disconnect()
})

defineExpose({ zoomToFit, scrollToToday, expandAll })
</script>

<template>
  <section ref="rootRef" class="gantt-component" :class="`skin-${skin}`">
    <div class="gantt-toolbar" role="toolbar" aria-label="甘特图工具栏">
      <div class="toolbar-group">
        <button class="tool-button" type="button" title="任务升级" :disabled="!canOutdent" @click="outdentTask">
          <ArrowUpToLine :size="17" />
          <span>升级</span>
        </button>
        <button class="tool-button" type="button" title="任务降级" :disabled="!canIndent" @click="indentTask">
          <ArrowDownToLine :size="17" />
          <span>降级</span>
        </button>
        <button
          class="tool-button"
          type="button"
          title="插入同级任务"
          :disabled="readonly || !selectedTask"
          @click="insertTask('after')"
        >
          <Plus :size="17" />
          <span>新增</span>
        </button>
        <button
          class="tool-button tool-button--danger"
          type="button"
          title="删除任务"
          :disabled="readonly || !selectedTask"
          @click="requestDelete()"
        >
          <Trash2 :size="17" />
          <span>删除</span>
        </button>
      </div>

      <div class="toolbar-divider"></div>

      <div class="toolbar-group">
        <button class="tool-button" type="button" title="保存任务顺序" :disabled="readonly" @click="saveOrder">
          <Save :size="17" />
          <span>保存顺序</span>
        </button>
        <button class="tool-button" type="button" title="任务导入" :disabled="readonly" @click="chooseImport">
          <Upload :size="17" />
          <span>导入</span>
        </button>
        <button class="tool-button" type="button" title="导出甘特图为 PNG" @click="exportPng">
          <Download :size="17" />
          <span>导出甘特图</span>
        </button>
      </div>

      <div class="toolbar-divider"></div>

      <div class="toolbar-group">
        <button class="tool-button" type="button" title="显示所有任务并适应窗口" @click="showAllTasks">
          <Maximize2 :size="17" />
          <span>显示全部</span>
        </button>
        <button
          class="tool-button"
          type="button"
          title="显示关键路径"
          :class="{ 'is-active': showCritical }"
          :aria-pressed="showCritical"
          @click="showCritical = !showCritical"
        >
          <Route :size="17" />
          <span>关键路径</span>
        </button>
        <button class="tool-button" type="button" title="管理和计划工作量" @click="workloadDialogOpen = true">
          <BarChart3 :size="17" />
          <span>工作量</span>
        </button>
        <button
          class="tool-button"
          type="button"
          title="只显示进度小于 30% 的任务"
          :class="{ 'is-active': progressOnly }"
          :aria-pressed="progressOnly"
          @click="toggleProgressFilter"
        >
          <Filter :size="17" />
          <span>进度 &lt; 30%</span>
        </button>
        <button class="tool-button" type="button" title="切换到最后一个任务" @click="scrollToLatestTask">
          <LocateFixed :size="17" />
          <span>最后任务</span>
        </button>
      </div>

      <div class="toolbar-spacer"></div>

      <div class="toolbar-group toolbar-group--view">
        <button class="icon-button" type="button" title="缩小时间刻度" aria-label="缩小时间刻度" @click="zoomOut">
          <ZoomOut :size="17" />
        </button>
        <button class="icon-button" type="button" title="放大时间刻度" aria-label="放大时间刻度" @click="zoomIn">
          <ZoomIn :size="17" />
        </button>
        <button class="icon-button" type="button" title="换肤" aria-label="换肤" @click="cycleSkin">
          <Palette :size="17" />
        </button>
        <label class="search-box">
          <Search :size="15" />
          <input v-model="searchQuery" type="search" placeholder="输入任务名查找..." aria-label="搜索任务" />
          <button v-if="searchQuery" type="button" title="清空搜索" aria-label="清空搜索" @click="searchQuery = ''">
            <X :size="14" />
          </button>
        </label>
      </div>
      <input
        ref="importInput"
        class="visually-hidden"
        type="file"
        accept="application/json,.json"
        @change="onImportSelected"
      />
    </div>

    <div class="gantt-workspace">
      <aside v-if="!leftCollapsed" class="task-grid-pane" :style="{ width: `${leftWidth}px` }" aria-label="任务结构表">
        <div class="pane-heading">
          <div>
            <strong>任务</strong>
            <span>{{ visibleTasks.length }} / {{ tasks.length }} 项</span>
          </div>
          <button class="icon-button icon-button--subtle" type="button" title="收起任务表" @click="toggleLeftPane">
            <PanelLeftClose :size="16" />
          </button>
        </div>
        <div ref="leftViewport" class="grid-viewport" @scroll="syncFromLeft">
          <div class="task-grid-content" :style="{ width: `${leftContentWidth}px` }">
            <div class="task-grid-header" :style="{ width: `${leftContentWidth}px` }">
              <div
                v-for="column in columns"
                :key="column.key"
                class="grid-cell grid-cell--header"
                :style="{ width: `${column.width}px` }"
              >
                {{ column.label }}
              </div>
            </div>
            <div
              v-for="task in visibleTasks"
              :key="task.id"
              class="task-grid-row"
              :class="{
                'is-selected': selectedId === task.id,
                'is-parent': isParent(task.id),
                'is-published': task.pubstate === 1,
              }"
              :style="{ width: `${leftContentWidth}px`, height: `${ROW_HEIGHT}px` }"
              @click="selectTask(task.id)"
              @dblclick="openProperties(task)"
              @contextmenu="showContextMenu($event, task)"
            >
              <template v-for="column in columns" :key="column.key">
                <div
                  v-if="column.key === 'name'"
                  class="grid-cell grid-cell--name"
                  :style="{ width: `${column.width}px`, paddingLeft: `${8 + (levelMap.get(task.id) ?? 0) * 18}px` }"
                >
                  <button
                    v-if="isParent(task.id)"
                    class="tree-toggle"
                    type="button"
                    :title="isExpanded(task.id) ? '收起子任务' : '展开子任务'"
                    @click="toggleExpand(task.id, $event)"
                  >
                    <component :is="isExpanded(task.id) ? ChevronDown : ChevronRight" :size="14" />
                  </button>
                  <span v-else class="tree-spacer"></span>
                  <span class="task-name">{{ task.name }}</span>
                  <span v-if="task.isMilestone" class="micro-tag micro-tag--milestone">里程碑</span>
                  <span v-if="task.pubstate === 1" class="lock-dot" title="已发布"></span>
                </div>
                <div
                  v-else
                  class="grid-cell"
                  :class="`grid-cell--${column.key}`"
                  :style="{ width: `${column.width}px` }"
                >
                  <template v-if="column.key === 'wbs'">{{ task.wbsCode }}</template>
                  <template v-else-if="column.key === 'percent'">
                    <div class="percent-cell">
                      <span class="percent-track"><i :style="{ width: `${task.percentDone}%` }"></i></span>
                      <b>{{ task.percentDone }}%</b>
                    </div>
                  </template>
                  <template v-else-if="column.key === 'order'">{{ task.order }}</template>
                  <template v-else-if="column.key === 'type'">
                    <span
                      class="type-chip"
                      :class="{
                        'type-chip--review': task.type === '技术评审',
                        'type-chip--qa': task.type === '质量保证',
                      }"
                    >
                      {{ task.type }}
                    </span>
                  </template>
                  <template v-else-if="column.key === 'resources'">
                    <span :title="resourceNames(task)">{{ resourceNames(task) }}</span>
                  </template>
                  <template v-else-if="column.key === 'workload'">{{ task.workload }} 人时</template>
                  <template v-else-if="column.key === 'duration'">{{ task.duration }}</template>
                  <template v-else-if="column.key === 'start'">{{ formatChineseDate(task.startDate) }}</template>
                  <template v-else-if="column.key === 'end'">{{ formatChineseDate(task.endDate) }}</template>
                  <template v-else-if="column.key === 'front'">{{ predecessorOrders(task) }}</template>
                  <template v-else-if="column.key === 'actualStart'">{{
                    formatChineseDate(task.actualStartDate)
                  }}</template>
                  <template v-else-if="column.key === 'actualEnd'">{{
                    formatChineseDate(task.actualEndDate)
                  }}</template>
                  <template v-else-if="column.key === 'realWorkload'">{{ task.realWorkload }} 人时</template>
                  <template v-else-if="column.key === 'pubstate'">
                    <span class="status-pill" :class="task.pubstate === 1 ? 'is-published' : 'is-draft'">
                      {{ task.pubstate === 1 ? '已发布' : '未发布' }}
                    </span>
                  </template>
                  <template v-else-if="column.key === 'state'">
                    <span class="status-pill" :class="task.state === 1 ? 'is-done' : 'is-open'">
                      {{ task.state === 1 ? '已完成' : '未完成' }}
                    </span>
                  </template>
                </div>
              </template>
            </div>
            <div v-if="visibleTasks.length === 0" class="grid-empty">
              <CircleAlert :size="20" />
              <span>没有符合筛选条件的任务</span>
            </div>
          </div>
        </div>
      </aside>

      <div
        v-if="!leftCollapsed"
        class="pane-splitter"
        role="separator"
        aria-orientation="vertical"
        title="拖动调整任务表宽度"
        @pointerdown="startSplitterDrag"
      ></div>

      <main class="timeline-pane">
        <div class="pane-heading">
          <div class="pane-heading__left">
            <button
              v-if="leftCollapsed"
              class="icon-button icon-button--subtle"
              type="button"
              title="展开任务表"
              @click="toggleLeftPane"
            >
              <PanelLeftOpen :size="16" />
            </button>
            <div>
              <strong>甘特图</strong>
              <span>{{ formatShortDate(rangeStart) }} — {{ formatChineseDate(rangeEnd) }}</span>
            </div>
          </div>
          <div class="pane-heading__meta">
            <span>今日 {{ formatChineseDate(todayISO()) }}</span>
            <button class="text-button" type="button" @click="scrollToToday">回到今天</button>
          </div>
        </div>

        <div ref="rightViewport" class="timeline-viewport" @scroll="syncFromRight">
          <div class="timeline-content" :style="{ width: `${timelineWidth}px` }">
            <div class="timeline-header" :style="{ width: `${timelineWidth}px`, height: `${HEADER_HEIGHT}px` }">
              <div class="timeline-months">
                <span
                  v-for="month in monthSpans"
                  :key="month.key"
                  class="timeline-month"
                  :style="{ width: `${month.width}px` }"
                >
                  {{ month.label }}
                </span>
              </div>
              <div class="timeline-days">
                <span
                  v-for="tick in visibleHeaderTicks"
                  :key="tick.date"
                  class="timeline-tick"
                  :class="{ 'is-weekend': [0, 6].includes(new Date(tick.date + 'T00:00:00').getDay()) }"
                  :style="{ left: `${tick.index * dayWidth}px`, width: `${tick.width}px` }"
                >
                  <b>{{ Number(tick.date.slice(5, 7)) }}/{{ Number(tick.date.slice(8, 10)) }}</b>
                  <small v-if="dayWidth >= 12">周{{ weekdayShort(tick.date) }}</small>
                </span>
              </div>
            </div>

            <div
              ref="timelineBody"
              class="timeline-body"
              :style="{ width: `${timelineWidth}px`, height: `${timelineBodyHeight}px` }"
            >
              <div class="day-layers" aria-hidden="true">
                <span
                  v-for="(date, index) in timelineDays"
                  :key="date"
                  class="day-column"
                  :class="{ 'is-weekend': [0, 6].includes(new Date(date + 'T00:00:00').getDay()) }"
                  :style="{ left: `${index * dayWidth}px`, width: `${dayWidth}px` }"
                ></span>
              </div>

              <div
                v-for="(task, index) in visibleTasks"
                :key="task.id"
                class="timeline-row"
                :class="{ 'is-selected': selectedId === task.id }"
                :data-row-task-id="task.id"
                :style="{ top: `${index * ROW_HEIGHT}px`, height: `${ROW_HEIGHT}px` }"
                @click="selectTask(task.id)"
                @dblclick="openProperties(task)"
                @contextmenu="showContextMenu($event, task)"
              ></div>

              <div v-if="todayX >= 0" class="today-line" :style="{ left: `${todayX + dayWidth / 2}px` }">
                <span>今天</span>
              </div>

              <svg
                class="dependency-layer"
                :width="timelineWidth"
                :height="timelineBodyHeight"
                :viewBox="`0 0 ${timelineWidth} ${timelineBodyHeight}`"
                aria-hidden="true"
              >
                <defs>
                  <marker
                    id="gantt-arrow"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 8 4 L 0 8 z" fill="context-stroke" />
                  </marker>
                </defs>
                <path
                  v-for="dependency in visibleDependencies"
                  :key="dependency.id"
                  :d="dependency.path"
                  class="dependency-path"
                  :class="{ 'is-critical': showCritical && dependency.critical, 'is-violation': dependency.violation }"
                  marker-end="url(#gantt-arrow)"
                />
                <path v-if="linkPreviewPath" :d="linkPreviewPath" class="dependency-path dependency-path--preview" />
              </svg>

              <template v-for="task in visibleTasks" :key="task.id">
                <div
                  v-if="task.isMilestone && !isParent(task.id)"
                  class="milestone-wrap"
                  :class="{
                    'is-critical': showCritical && criticalPathIds.has(task.id),
                    'is-selected': selectedId === task.id,
                  }"
                  :style="{
                    left: `${geometryFor(task).x - 2}px`,
                    top: `${rowTop(task.id) + ROW_HEIGHT / 2 - 9}px`,
                  }"
                  :data-row-task-id="task.id"
                  :title="`${task.name} · ${formatChineseDate(task.startDate)}`"
                  @pointerdown="beginBarDrag($event, task, 'move')"
                  @click.stop="selectTask(task.id)"
                  @dblclick.stop="openProperties(task)"
                >
                  <span class="milestone-diamond"></span>
                  <em>{{ task.name }}</em>
                </div>

                <div
                  v-else
                  class="task-bar"
                  :class="{
                    'task-bar--parent': isParent(task.id),
                    'task-bar--phase': task.isPhase,
                    'is-critical': showCritical && criticalPathIds.has(task.id),
                    'is-selected': selectedId === task.id,
                    'is-published': task.pubstate === 1,
                  }"
                  :style="{
                    left: `${geometryFor(task).x}px`,
                    top: `${rowTop(task.id) + (isParent(task.id) ? 12 : 9)}px`,
                    width: `${geometryFor(task).width}px`,
                  }"
                  :data-row-task-id="task.id"
                  :title="`${task.name} · ${formatShortDate(taskStart(task))} — ${formatShortDate(taskEnd(task))} · ${task.percentDone}%`"
                  @pointerdown="beginBarDrag($event, task, 'move')"
                  @click.stop="selectTask(task.id)"
                  @dblclick.stop="openProperties(task)"
                >
                  <span class="task-bar__progress" :style="{ width: `${task.percentDone}%` }"></span>
                  <span v-if="isParent(task.id) || geometryFor(task).width >= 34" class="task-bar__label">
                    <template v-if="isParent(task.id)">{{ task.name }} · {{ task.percentDone }}%</template>
                    <template v-else>{{ task.percentDone }}%</template>
                  </span>
                  <template v-if="!isParent(task.id)">
                    <span v-if="task.assignments.length > 0" class="resource-mark" title="已分配资源"></span>
                    <span
                      class="bar-handle bar-handle--left"
                      title="调整开始日期"
                      @pointerdown.stop="beginBarDrag($event, task, 'resize-start')"
                    ></span>
                    <span
                      class="bar-handle bar-handle--right"
                      title="调整结束日期"
                      @pointerdown.stop="beginBarDrag($event, task, 'resize-end')"
                    ></span>
                    <button
                      class="link-handle"
                      type="button"
                      title="拖动创建完成-开始依赖"
                      aria-label="拖动创建依赖"
                      @pointerdown.stop="beginDependencyLink($event, task)"
                    ></button>
                  </template>
                </div>
              </template>

              <div
                v-if="linkingFromId && linkPoint"
                class="link-cursor"
                :style="{ left: `${linkPoint.x}px`, top: `${linkPoint.y}px` }"
              ></div>
            </div>
          </div>
        </div>
      </main>
    </div>

    <footer class="gantt-statusbar">
      <div class="status-selection">
        <template v-if="selectedTask">
          <span class="status-dot"></span>
          <strong>{{ selectedTask.wbsCode }}</strong>
          <span>{{ selectedTask.name }}</span>
          <small>{{ formatShortDate(selectedTask.startDate) }} — {{ formatShortDate(selectedTask.endDate) }}</small>
        </template>
        <template v-else>
          <span>未选择任务</span>
        </template>
      </div>
      <div class="status-meta">
        <span>{{ tasks.length }} 个任务</span>
        <span>{{ dependencies.length }} 条依赖</span>
        <span v-if="showCritical">关键任务 {{ criticalPathSize }} 个</span>
        <span>日宽 {{ dayWidth }}px</span>
        <span v-if="readonly" class="readonly-badge"><CircleAlert :size="13" />只读模式</span>
      </div>
    </footer>

    <div
      v-if="contextMenu"
      class="context-menu"
      :style="{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }"
      role="menu"
    >
      <button type="button" role="menuitem" @click="insertTask('before')">
        <Plus :size="15" />
        向上插入记录
      </button>
      <button type="button" role="menuitem" @click="insertTask('after')">
        <Plus :size="15" />
        向下插入记录
      </button>
      <button
        type="button"
        role="menuitem"
        :disabled="taskMap.get(contextMenu.taskId)?.pubstate === 1"
        @click="requestDelete(taskMap.get(contextMenu.taskId))"
      >
        <Trash2 :size="15" />
        删除
      </button>
      <button type="button" role="menuitem" @click="openProperties()">
        <Pencil :size="15" />
        任务属性
      </button>
      <div class="context-menu__separator"></div>
      <button type="button" role="menuitem" @click="togglePublish()">
        <Check :size="15" />
        {{ taskMap.get(contextMenu.taskId)?.pubstate === 1 ? '取消已发布' : '任务发布' }}
      </button>
    </div>

    <TaskPropertiesDialog
      v-if="propertiesTask"
      :task="propertiesTask"
      :tasks="tasks"
      :resources="resources"
      :dependencies="dependencies"
      @close="propertiesTaskId = null"
      @save="saveProperties"
    />

    <WorkloadDialog
      v-if="workloadDialogOpen"
      :resources="resources"
      :tasks="tasks"
      @close="workloadDialogOpen = false"
    />

    <Teleport to="body">
      <div v-if="confirmState" class="modal-backdrop" @mousedown.self="confirmState = null">
        <section class="confirm-dialog" role="alertdialog" aria-modal="true" :aria-label="confirmState.title">
          <div class="confirm-dialog__icon">
            <AlertTriangle :size="22" />
          </div>
          <div>
            <h3>{{ confirmState.title }}</h3>
            <p>{{ confirmState.message }}</p>
          </div>
          <div class="dialog-actions">
            <button class="button" type="button" @click="confirmState = null">取消</button>
            <button class="button button--danger" type="button" @click="confirmState.action">
              {{ confirmState.confirmLabel }}
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </section>
</template>
