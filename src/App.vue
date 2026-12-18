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
import { createDemoDataset } from './data/demo'
import type { Dependency, ProjectDataset, Resource, Task } from './types/gantt'

const STORAGE_KEY = 'vue-wbs-gantt:demo:v1'

interface StoredDataset extends ProjectDataset {
  version: 1
}

interface ToastItem {
  id: number
  message: string
  tone: 'info' | 'success' | 'warning' | 'error'
}

function loadDataset(): ProjectDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDemoDataset()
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
  return createDemoDataset()
}

const initialDataset = loadDataset()
const tasks = ref<Task[]>(initialDataset.tasks)
const dependencies = ref<Dependency[]>(initialDataset.dependencies)
const resources = ref<Resource[]>(initialDataset.resources)
const readonly = ref(false)
const resetDialogOpen = ref(false)
const datasetVersion = ref(0)
const savedAt = ref(new Date())
const toasts = ref<ToastItem[]>([])
let toastId = 0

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
  savedAt.value.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }),
)
const completedTasks = computed(() => leafTasks.value.filter((task) => task.state === 1).length)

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
  pushToast(value ? '已切换为只读模式，浏览和导出不受影响' : '已切换为项目负责人模式，可编辑任务与依赖', 'info')
}

function resetDemo() {
  const next = createDemoDataset()
  tasks.value = next.tasks
  dependencies.value = next.dependencies
  resources.value = next.resources
  datasetVersion.value += 1
  resetDialogOpen.value = false
  pushToast('演示项目已恢复为初始数据', 'success')
}

const toastIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
}
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="brand-block">
        <span class="brand-mark"><BarChart3 :size="22" /></span>
        <div>
          <strong>Vue WBS Gantt</strong>
          <small>开源项目计划组件</small>
        </div>
      </div>

      <div class="project-block">
        <span class="project-icon"><BriefcaseBusiness :size="18" /></span>
        <div>
          <small>当前项目</small>
          <strong>研发项目管理平台建设</strong>
        </div>
      </div>

      <div class="header-metrics" aria-label="项目概览">
        <div>
          <span>任务</span>
          <strong>{{ tasks.length }}</strong>
        </div>
        <div>
          <span>已完成叶子任务</span>
          <strong>{{ completedTasks }} / {{ leafTasks.length }}</strong>
        </div>
        <div>
          <span>整体进度</span>
          <strong>{{ overallProgress }}%</strong>
        </div>
        <div>
          <span>计划工作量</span>
          <strong>{{ totalWorkload.toFixed(0) }} <small>人时</small></strong>
        </div>
        <div>
          <span>项目成员</span>
          <strong><Users :size="14" /> {{ resources.length }}</strong>
        </div>
      </div>

      <div class="header-actions">
        <div class="mode-switch" role="group" aria-label="权限模式">
          <button type="button" :class="{ 'is-active': !readonly }" @click="setReadonly(false)">
            <ShieldCheck :size="15" />
            负责人
          </button>
          <button type="button" :class="{ 'is-active': readonly }" @click="setReadonly(true)">
            <Lock :size="15" />
            只读
          </button>
        </div>
        <button class="button" type="button" title="恢复演示数据" @click="resetDialogOpen = true">
          <RotateCcw :size="15" />
          重置演示
        </button>
      </div>
    </header>

    <nav class="app-breadcrumb" aria-label="当前位置">
      <div class="breadcrumb-path">
        <span>项目管理</span>
        <ChevronRight :size="14" />
        <span>项目计划</span>
        <ChevronRight :size="14" />
        <strong>甘特图（WBS）</strong>
      </div>
      <div class="save-state">
        <Clock3 :size="14" />
        <span>本地自动保存 {{ savedTime }}</span>
      </div>
    </nav>

    <VueWbsGantt
      :key="datasetVersion"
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
            <button type="button" aria-label="关闭通知" @click="toasts = toasts.filter((item) => item.id !== toast.id)">
              <X :size="14" />
            </button>
          </div>
        </TransitionGroup>
      </div>

      <div v-if="resetDialogOpen" class="modal-backdrop" @mousedown.self="resetDialogOpen = false">
        <section class="confirm-dialog" role="alertdialog" aria-modal="true" aria-label="重置演示数据">
          <div class="confirm-dialog__icon">
            <AlertTriangle :size="22" />
          </div>
          <div>
            <h3>重置演示数据</h3>
            <p>当前浏览器中的任务、依赖和资源修改会被初始演示数据覆盖，此操作不可撤销。</p>
          </div>
          <div class="dialog-actions">
            <button class="button" type="button" @click="resetDialogOpen = false">取消</button>
            <button class="button button--danger" type="button" @click="resetDemo">确认重置</button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>
