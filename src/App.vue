<script setup lang="ts">
import {
  AlertTriangle,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Info,
  Lock,
  RotateCcw,
  ShieldCheck,
  Users,
  X,
  XCircle,
} from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import VueWbsGantt from './components/VueWbsGantt.vue'
import { createDemoDataset, localizeDemoDataset } from './data/demo'
import { formatMessage } from './i18n'
import type { Dependency, GanttLocale, ProjectDataset, Resource, Task } from './types/gantt'

const STORAGE_KEY = 'vue-wbs-gantt:demo:v1'
const LOCALE_KEY = 'vue-wbs-gantt:demo:locale'

const APP_MESSAGES = {
  'zh-CN': {
    subtitle: '开源项目计划组件',
    currentProject: '当前项目',
    projectName: '研发项目管理平台建设',
    overviewAria: '项目概览',
    tasks: '任务',
    completedLeaf: '已完成叶子任务',
    overallProgress: '整体进度',
    plannedWorkload: '计划工作量',
    hours: '人时',
    teamMembers: '项目成员',
    permissionsAria: '权限模式',
    owner: '负责人',
    readonly: '只读',
    resetTitle: '恢复演示数据',
    reset: '重置演示',
    breadcrumbAria: '当前位置',
    projectManagement: '项目管理',
    projectPlanning: '项目计划',
    ganttWbs: '甘特图（WBS）',
    savedLocally: '本地自动保存 {time}',
    closeNotification: '关闭通知',
    resetDialogAria: '重置演示数据',
    resetDialogTitle: '重置演示数据',
    resetDialogText: '当前浏览器中的任务、依赖和资源修改会被初始演示数据覆盖，此操作不可撤销。',
    cancel: '取消',
    confirmReset: '确认重置',
    toastReadonly: '已切换为只读模式，浏览和导出不受影响',
    toastOwner: '已切换为项目负责人模式，可编辑任务与依赖',
    toastReset: '演示项目已恢复为初始数据',
    languageAria: '切换界面语言',
    zhLabel: '中文',
    enLabel: 'English',
    zhShort: '中',
    enShort: 'EN',
  },
  'en-US': {
    subtitle: 'Open-source project scheduling component',
    currentProject: 'Current Project',
    projectName: 'R&D Project Management Platform',
    overviewAria: 'Project overview',
    tasks: 'Tasks',
    completedLeaf: 'Completed leaf tasks',
    overallProgress: 'Overall progress',
    plannedWorkload: 'Planned workload',
    hours: 'h',
    teamMembers: 'Team members',
    permissionsAria: 'Permission mode',
    owner: 'Owner',
    readonly: 'Read-only',
    resetTitle: 'Restore demo data',
    reset: 'Reset demo',
    breadcrumbAria: 'Breadcrumb',
    projectManagement: 'Project Management',
    projectPlanning: 'Project Planning',
    ganttWbs: 'Gantt Chart (WBS)',
    savedLocally: 'Saved locally {time}',
    closeNotification: 'Close notification',
    resetDialogAria: 'Reset demo data',
    resetDialogTitle: 'Reset Demo Data',
    resetDialogText:
      'Changes to tasks, dependencies, and resources in this browser will be replaced with the initial demo data. This cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Reset',
    toastReadonly: 'Switched to read-only mode. Browsing and export remain available.',
    toastOwner: 'Switched to project owner mode. Tasks and dependencies can be edited.',
    toastReset: 'Demo data restored to its initial state',
    languageAria: 'Switch interface language',
    zhLabel: 'Chinese',
    enLabel: 'English',
    zhShort: '中',
    enShort: 'EN',
  },
} as const

type AppMessages = { [K in keyof (typeof APP_MESSAGES)['zh-CN']]: string }

function loadLocale(): GanttLocale {
  try {
    return localStorage.getItem(LOCALE_KEY) === 'en-US' ? 'en-US' : 'zh-CN'
  } catch {
    return 'zh-CN'
  }
}

interface StoredDataset extends ProjectDataset {
  version: 1
}

interface ToastItem {
  id: number
  message: string
  tone: 'info' | 'success' | 'warning' | 'error'
}

function loadDataset(locale: GanttLocale): ProjectDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDemoDataset(locale)
    const parsed = JSON.parse(raw) as StoredDataset
    if (
      parsed.version === 1 &&
      Array.isArray(parsed.tasks) &&
      Array.isArray(parsed.dependencies) &&
      Array.isArray(parsed.resources)
    ) {
      return {
        tasks: parsed.tasks,
        dependencies: parsed.dependencies,
        resources: parsed.resources,
      }
    }
  } catch {
    // Fall back to the demo dataset when local data is invalid.
  }
  return createDemoDataset(locale)
}

const locale = ref<GanttLocale>(loadLocale())
const initialDataset = loadDataset(locale.value)
const tasks = ref<Task[]>(initialDataset.tasks)
const dependencies = ref<Dependency[]>(initialDataset.dependencies)
const resources = ref<Resource[]>(initialDataset.resources)
const readonly = ref(false)
const resetDialogOpen = ref(false)
const datasetVersion = ref(0)
const savedAt = ref(new Date())
const toasts = ref<ToastItem[]>([])
let toastId = 0

const appCopy = computed<AppMessages>(() => APP_MESSAGES[locale.value])
const parentIds = computed(() => new Set(tasks.value.map((task) => task.parentId).filter(Boolean) as string[]))
const leafTasks = computed(() => tasks.value.filter((task) => !parentIds.value.has(task.id)))
const overallProgress = computed(() => {
  if (leafTasks.value.length === 0) return 0
  const totalDuration = leafTasks.value.reduce((sum, task) => sum + Math.max(1, task.duration), 0)
  const weighted = leafTasks.value.reduce((sum, task) => sum + task.percentDone * Math.max(1, task.duration), 0)
  return Math.round(weighted / Math.max(1, totalDuration))
})
const totalWorkload = computed(() =>
  leafTasks.value.reduce((sum, task) => sum + task.assignments.reduce((inner, item) => inner + item.units, 0), 0),
)
const savedTime = computed(() =>
  savedAt.value.toLocaleTimeString(locale.value, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }),
)
const completedTasks = computed(() => leafTasks.value.filter((task) => task.state === 1).length)

watch(
  locale,
  (value) => {
    try {
      localStorage.setItem(LOCALE_KEY, value)
    } catch {
      // The locale still applies for the current session when storage is unavailable.
    }
    if (typeof document !== 'undefined') document.documentElement.lang = value
    const localized = localizeDemoDataset(
      {
        tasks: tasks.value,
        dependencies: dependencies.value,
        resources: resources.value,
      },
      value,
    )
    tasks.value = localized.tasks
    dependencies.value = localized.dependencies
    resources.value = localized.resources
  },
  { immediate: true },
)

watch(
  [tasks, dependencies, resources],
  () => {
    const payload: StoredDataset = {
      version: 1,
      tasks: tasks.value,
      dependencies: dependencies.value,
      resources: resources.value,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    savedAt.value = new Date()
  },
  { deep: true, immediate: true },
)

function pushToast(message: string, tone: ToastItem['tone'] = 'info') {
  const item: ToastItem = { id: ++toastId, message, tone }
  toasts.value.push(item)
  window.setTimeout(() => {
    toasts.value = toasts.value.filter((toast) => toast.id !== item.id)
  }, 3200)
}

function setReadonly(value: boolean) {
  if (readonly.value === value) return
  readonly.value = value
  pushToast(value ? appCopy.value.toastReadonly : appCopy.value.toastOwner, 'info')
}

function resetDemo() {
  const next = createDemoDataset(locale.value)
  tasks.value = next.tasks
  dependencies.value = next.dependencies
  resources.value = next.resources
  datasetVersion.value += 1
  resetDialogOpen.value = false
  pushToast(appCopy.value.toastReset, 'success')
}

const toastIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
}
</script>

<template>
  <div class="app-shell" :lang="locale">
    <header class="app-header">
      <div class="brand-block">
        <span class="brand-mark"><BarChart3 :size="22" /></span>
        <div>
          <strong>Vue WBS Gantt</strong>
          <small>{{ appCopy.subtitle }}</small>
        </div>
      </div>

      <div class="project-block">
        <span class="project-icon"><BriefcaseBusiness :size="18" /></span>
        <div>
          <small>{{ appCopy.currentProject }}</small>
          <strong>{{ appCopy.projectName }}</strong>
        </div>
      </div>

      <div class="header-metrics" :aria-label="appCopy.overviewAria">
        <div>
          <span>{{ appCopy.tasks }}</span>
          <strong>{{ tasks.length }}</strong>
        </div>
        <div>
          <span>{{ appCopy.completedLeaf }}</span>
          <strong>{{ completedTasks }} / {{ leafTasks.length }}</strong>
        </div>
        <div>
          <span>{{ appCopy.overallProgress }}</span>
          <strong>{{ overallProgress }}%</strong>
        </div>
        <div>
          <span>{{ appCopy.plannedWorkload }}</span>
          <strong
            >{{ totalWorkload.toFixed(0) }} <small>{{ appCopy.hours }}</small></strong
          >
        </div>
        <div>
          <span>{{ appCopy.teamMembers }}</span>
          <strong><Users :size="14" /> {{ resources.length }}</strong>
        </div>
      </div>

      <div class="header-actions">
        <div class="mode-switch language-switch" role="group" :aria-label="appCopy.languageAria">
          <button
            type="button"
            :class="{ 'is-active': locale === 'zh-CN' }"
            :title="appCopy.zhLabel"
            @click="locale = 'zh-CN'"
          >
            {{ appCopy.zhShort }}
          </button>
          <button
            type="button"
            :class="{ 'is-active': locale === 'en-US' }"
            :title="appCopy.enLabel"
            @click="locale = 'en-US'"
          >
            {{ appCopy.enShort }}
          </button>
        </div>
        <div class="mode-switch" role="group" :aria-label="appCopy.permissionsAria">
          <button type="button" :class="{ 'is-active': !readonly }" @click="setReadonly(false)">
            <ShieldCheck :size="15" />
            {{ appCopy.owner }}
          </button>
          <button type="button" :class="{ 'is-active': readonly }" @click="setReadonly(true)">
            <Lock :size="15" />
            {{ appCopy.readonly }}
          </button>
        </div>
        <button class="button" type="button" :title="appCopy.resetTitle" @click="resetDialogOpen = true">
          <RotateCcw :size="15" />
          {{ appCopy.reset }}
        </button>
      </div>
    </header>

    <nav class="app-breadcrumb" :aria-label="appCopy.breadcrumbAria">
      <div class="breadcrumb-path">
        <span>{{ appCopy.projectManagement }}</span>
        <ChevronRight :size="14" />
        <span>{{ appCopy.projectPlanning }}</span>
        <ChevronRight :size="14" />
        <strong>{{ appCopy.ganttWbs }}</strong>
      </div>
      <div class="save-state">
        <Clock3 :size="14" />
        <span>{{ formatMessage(appCopy.savedLocally, { time: savedTime }) }}</span>
      </div>
    </nav>

    <VueWbsGantt
      :key="datasetVersion"
      v-model:locale="locale"
      v-model:tasks="tasks"
      v-model:dependencies="dependencies"
      v-model:resources="resources"
      :readonly="readonly"
      @notify="pushToast"
    />

    <Teleport to="body">
      <div class="toast-host" aria-live="polite" aria-atomic="true">
        <TransitionGroup name="toast">
          <div v-for="toast in toasts" :key="toast.id" class="toast-item" :class="`toast-item--${toast.tone}`">
            <component :is="toastIcons[toast.tone]" :size="17" />
            <span>{{ toast.message }}</span>
            <button
              type="button"
              :aria-label="appCopy.closeNotification"
              @click="toasts = toasts.filter((item) => item.id !== toast.id)"
            >
              <X :size="14" />
            </button>
          </div>
        </TransitionGroup>
      </div>

      <div v-if="resetDialogOpen" class="modal-backdrop" @mousedown.self="resetDialogOpen = false">
        <section class="confirm-dialog" role="alertdialog" aria-modal="true" :aria-label="appCopy.resetDialogAria">
          <div class="confirm-dialog__icon">
            <AlertTriangle :size="22" />
          </div>
          <div>
            <h3>{{ appCopy.resetDialogTitle }}</h3>
            <p>{{ appCopy.resetDialogText }}</p>
          </div>
          <div class="dialog-actions">
            <button class="button" type="button" @click="resetDialogOpen = false">{{ appCopy.cancel }}</button>
            <button class="button button--danger" type="button" @click="resetDemo">
              {{ appCopy.confirmReset }}
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>
