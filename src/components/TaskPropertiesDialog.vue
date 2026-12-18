<script setup lang="ts">
import {
  CalendarRange,
  CheckSquare,
  ClipboardCheck,
  FileText,
  GitBranch,
  Package,
  Paperclip,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  PRODUCT_TYPES,
  TASK_PHASES,
  TASK_PRIORITIES,
  TASK_TYPES,
  type AttachmentItem,
  type ChecklistTarget,
  type Dependency,
  type DependencyType,
  type GanttLocale,
  type Resource,
  type Task,
} from '../types/gantt'
import { GANTT_MESSAGES, formatMessage, localizeLabel } from '../i18n'
import { businessDaysInclusive } from '../utils/date'
import { getAncestorIds, getDescendantIds } from '../utils/tree'

const props = defineProps<{
  task: Task
  tasks: Task[]
  resources: Resource[]
  dependencies: Dependency[]
  locale: GanttLocale
}>()

const emit = defineEmits<{
  close: []
  save: [payload: { task: Task; dependencies: Dependency[] }]
}>()

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const dependencyTypes: DependencyType[] = ['SS', 'SF', 'FS', 'FF']

const copy = computed(() => GANTT_MESSAGES[props.locale])
const draft = ref<Task>(clone(props.task))
const dependencyDraft = ref<Dependency[]>(clone(props.dependencies))
const activeTab = ref('general')
const validationMessage = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const dialog = ref<HTMLElement | null>(null)

const isSummary = computed(() => props.tasks.some((item) => item.parentId === props.task.id))
const workloadTotal = computed(() =>
  Number(draft.value.assignments.reduce((sum, item) => sum + Number(item.units || 0), 0).toFixed(2)),
)
const hasReviewTab = computed(() => draft.value.type === '技术评审')
const hasQaTab = computed(() => draft.value.type === '质量保证')
const currentDependencies = computed(() => dependencyDraft.value.filter((item) => item.to === draft.value.id))
const blockedPredecessorIds = computed(() => {
  const ids = new Set([
    draft.value.id,
    ...getAncestorIds(props.tasks, draft.value.id),
    ...getDescendantIds(props.tasks, draft.value.id),
  ])
  return ids
})

const tabs = computed(() => {
  const items = [
    { id: 'general', label: copy.value.properties.tabs.general, icon: FileText },
    { id: 'resources', label: copy.value.properties.tabs.resources, icon: Users },
    { id: 'products', label: copy.value.properties.tabs.products, icon: Package },
    { id: 'attachments', label: copy.value.properties.tabs.attachments, icon: Paperclip },
  ]
  if (hasReviewTab.value) items.push({ id: 'review', label: copy.value.properties.tabs.review, icon: ClipboardCheck })
  if (hasQaTab.value) items.push({ id: 'qa', label: copy.value.properties.tabs.qa, icon: ShieldCheck })
  items.push(
    { id: 'predecessors', label: copy.value.properties.tabs.predecessors, icon: GitBranch },
    { id: 'description', label: copy.value.properties.tabs.assumptions, icon: CalendarRange },
  )
  return items
})

watch(
  () => draft.value.type,
  () => {
    if (!tabs.value.some((item) => item.id === activeTab.value)) activeTab.value = 'general'
  },
)

watch(
  () => [draft.value.startDate, draft.value.endDate],
  () => {
    if (draft.value.startDate && draft.value.endDate && draft.value.startDate <= draft.value.endDate) {
      draft.value.duration = businessDaysInclusive(draft.value.startDate, draft.value.endDate)
    }
  },
)

watch(
  () => draft.value.assignments.length,
  () => {
    if (!isSummary.value) draft.value.workload = workloadTotal.value
  },
)

function addAssignment() {
  const firstResource =
    props.resources.find((item) => !draft.value.assignments.some((a) => a.resourceId === item.id)) ?? props.resources[0]
  if (!firstResource) return
  draft.value.assignments.push({
    id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    resourceId: firstResource.id,
    units: 8,
    note: '',
    isLeader: draft.value.assignments.length === 0,
  })
  draft.value.workload = workloadTotal.value
}

function setLeader(assignmentId: string) {
  draft.value.assignments.forEach((item) => {
    item.isLeader = item.id === assignmentId
  })
}

function removeAssignment(id: string) {
  draft.value.assignments = draft.value.assignments.filter((item) => item.id !== id)
  draft.value.workload = workloadTotal.value
}

function addProduct() {
  draft.value.products.push({
    id: `p-${Date.now()}`,
    code: `${draft.value.wbsCode || 'WP'}-${draft.value.products.length + 1}`,
    name: copy.value.properties.products.newName,
    type: '文档',
    plannedScale: copy.value.properties.products.defaultScale,
    catalog: copy.value.properties.products.defaultCatalog,
    description: '',
    tracked: true,
  })
}

function removeProduct(id: string) {
  draft.value.products = draft.value.products.filter((item) => item.id !== id)
}

function chooseAttachment() {
  fileInput.value?.click()
}

function onAttachmentSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const attachment: AttachmentItem = {
    id: `file-${Date.now()}`,
    code: `ATT-${String(draft.value.attachments.length + 1).padStart(2, '0')}`,
    description: file.name.replace(/\.[^.]+$/, ''),
    fileName: file.name,
    path: `attachments/${draft.value.id}/${file.name}`,
  }
  draft.value.attachments.push(attachment)
  input.value = ''
}

function removeAttachment(id: string) {
  draft.value.attachments = draft.value.attachments.filter((item) => item.id !== id)
}

function toggleChecklist(list: ChecklistTarget[], id: string) {
  const item = list.find((target) => target.id === id)
  if (item) item.checked = !item.checked
}

function allowedPredecessors(currentId?: string) {
  const used = new Set(
    currentDependencies.value.filter((item) => item.id !== currentId && item.from).map((item) => item.from),
  )
  return props.tasks.filter((item) => !blockedPredecessorIds.value.has(item.id) && !used.has(item.id))
}

function addPredecessor() {
  const candidates = allowedPredecessors()
  if (candidates.length === 0) {
    validationMessage.value = copy.value.properties.validation.noPredecessors
    return
  }
  dependencyDraft.value.push({
    id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    from: candidates[0].id,
    to: draft.value.id,
    type: 'FS',
  })
}

function removePredecessor(id: string) {
  dependencyDraft.value = dependencyDraft.value.filter((item) => item.id !== id)
}

function getTaskName(id: string) {
  const task = props.tasks.find((item) => item.id === id)
  return task ? `${task.wbsCode} ${task.name}` : copy.value.properties.predecessors.selectPlaceholder
}

function enumLabel(labels: Record<string, string>, value: string) {
  return localizeLabel(labels, value)
}

function dependencyLabel(type: DependencyType) {
  return localizeLabel(copy.value.enums.dependencies, type)
}

function validate(): boolean {
  validationMessage.value = ''
  if (!draft.value.name.trim()) {
    validationMessage.value = copy.value.properties.validation.nameRequired
    return false
  }
  if (!draft.value.startDate || !draft.value.endDate) {
    validationMessage.value = copy.value.properties.validation.datesRequired
    return false
  }
  if (draft.value.startDate > draft.value.endDate) {
    validationMessage.value = copy.value.properties.validation.startAfterEnd
    return false
  }
  if (draft.value.assignments.some((item) => !item.resourceId)) {
    validationMessage.value = copy.value.properties.validation.resourceRequired
    return false
  }
  const invalidDependency = currentDependencies.value.some((item) => !item.from)
  if (invalidDependency) {
    validationMessage.value = copy.value.properties.validation.predecessorRequired
    return false
  }
  return true
}

function save() {
  if (!validate()) return
  const cleanedDependencies = dependencyDraft.value.filter((item) => item.from && item.to)
  draft.value.attachments = draft.value.attachments.filter((item) => item.fileName.trim())
  draft.value.products = draft.value.products.filter((item) => item.name.trim())
  if (!isSummary.value) draft.value.workload = workloadTotal.value
  emit('save', {
    task: clone(draft.value),
    dependencies: clone(cleanedDependencies),
  })
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  nextTick(() => dialog.value?.focus())
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div class="modal-backdrop" @mousedown.self="$emit('close')">
      <section
        ref="dialog"
        class="property-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="copy.properties.aria"
        :lang="locale"
        tabindex="-1"
      >
        <header class="property-dialog__header">
          <div>
            <span class="eyebrow">{{ copy.properties.eyebrow }}</span>
            <h2>{{ copy.properties.title }}</h2>
          </div>
          <button
            class="icon-button"
            type="button"
            :title="copy.common.close"
            :aria-label="copy.common.close"
            @click="$emit('close')"
          >
            <X :size="18" />
          </button>
        </header>

        <div class="property-dialog__identity">
          <label class="field">
            <span>{{ copy.properties.name }}</span>
            <input v-model="draft.name" type="text" maxlength="100" />
          </label>
          <label class="field field--compact">
            <span>{{ copy.properties.wbsCode }}</span>
            <input v-model="draft.wbsCode" type="text" />
          </label>
          <label class="check-field">
            <input v-model="draft.isMilestone" type="checkbox" />
            <span>{{ copy.properties.milestone }}</span>
          </label>
          <label class="check-field">
            <input v-model="draft.isPhase" type="checkbox" />
            <span>{{ copy.properties.phase }}</span>
          </label>
        </div>

        <nav class="property-tabs" :aria-label="copy.properties.tabsAria">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            :class="{ 'is-active': activeTab === tab.id }"
            @click="activeTab = tab.id"
          >
            <component :is="tab.icon" :size="15" />
            <span>{{ tab.label }}</span>
          </button>
        </nav>

        <div class="property-dialog__body">
          <div v-if="activeTab === 'general'" class="form-section">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.general.title }}</strong>
                <span>{{ copy.properties.general.description }}</span>
              </div>
              <p class="form-hint">{{ copy.properties.general.hint }}</p>
            </div>
            <div class="form-grid">
              <label class="field">
                <span>{{ copy.properties.general.approver }}</span>
                <select v-model="draft.reviewerId">
                  <option value="">{{ copy.properties.general.unspecified }}</option>
                  <option value="r1">张明</option>
                  <option value="r2">李娜</option>
                  <option value="r3">王强</option>
                  <option value="r4">陈晨</option>
                  <option value="r5">刘洋</option>
                  <option value="r6">赵敏</option>
                  <option value="r7">孙悦</option>
                  <option value="r8">周航</option>
                </select>
              </label>
              <label class="field">
                <span>{{ copy.properties.general.taskType }}</span>
                <select v-model="draft.type">
                  <option v-for="item in TASK_TYPES" :key="item" :value="item">
                    {{ enumLabel(copy.enums.taskTypes, item) }}
                  </option>
                </select>
              </label>
              <label class="field">
                <span>{{ copy.properties.general.phase }}</span>
                <select v-model="draft.phase">
                  <option v-for="item in TASK_PHASES" :key="item" :value="item">
                    {{ enumLabel(copy.enums.taskPhases, item) }}
                  </option>
                </select>
              </label>
              <label class="field">
                <span>{{ copy.properties.general.priority }}</span>
                <select v-model="draft.priority">
                  <option v-for="item in TASK_PRIORITIES" :key="item" :value="item">
                    {{ enumLabel(copy.enums.taskPriorities, item) }}
                  </option>
                </select>
              </label>
              <label class="field">
                <span>{{ copy.properties.general.plannedStart }}</span>
                <input v-model="draft.startDate" type="date" :disabled="isSummary" />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.plannedEnd }}</span>
                <input v-model="draft.endDate" type="date" :disabled="isSummary" />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.percentDone }}</span>
                <div class="inline-control">
                  <input v-model.number="draft.percentDone" type="range" min="0" max="100" step="1" />
                  <output>{{ draft.percentDone }}%</output>
                </div>
              </label>
              <label class="field">
                <span>{{ copy.properties.general.duration }}</span>
                <input :value="draft.duration" type="number" min="0" disabled />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.plannedWorkload }}</span>
                <input :value="isSummary ? draft.workload : workloadTotal" type="number" disabled />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.actualWorkload }}</span>
                <input v-model.number="draft.realWorkload" type="number" min="0" step="0.5" />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.plannedCost }}</span>
                <input v-model.number="draft.cost" type="number" min="0" step="10" />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.actualStart }}</span>
                <input v-model="draft.actualStartDate" type="date" />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.actualEnd }}</span>
                <input v-model="draft.actualEndDate" type="date" />
              </label>
              <label class="field">
                <span>{{ copy.properties.general.taskStatus }}</span>
                <select v-model.number="draft.state">
                  <option :value="0">{{ copy.properties.general.incomplete }}</option>
                  <option :value="1">{{ copy.properties.general.completed }}</option>
                </select>
              </label>
              <label class="field">
                <span>{{ copy.properties.general.publishStatus }}</span>
                <select v-model.number="draft.pubstate">
                  <option :value="0">{{ copy.properties.general.unpublished }}</option>
                  <option :value="1">{{ copy.properties.general.published }}</option>
                </select>
              </label>
            </div>
          </div>

          <div v-else-if="activeTab === 'resources'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.resources.title }}</strong>
                <span>{{ copy.properties.resources.description }}</span>
              </div>
              <button class="button button--primary" type="button" :disabled="isSummary" @click="addAssignment">
                <Plus :size="15" />
                {{ copy.common.add }}
              </button>
            </div>
            <div v-if="isSummary" class="empty-state">{{ copy.properties.resources.summaryHint }}</div>
            <div v-else class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 210px">{{ copy.properties.resources.name }}</th>
                    <th style="width: 110px">{{ copy.properties.resources.workload }}</th>
                    <th>{{ copy.properties.resources.note }}</th>
                    <th style="width: 120px">{{ copy.properties.resources.owner }}</th>
                    <th style="width: 54px"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in draft.assignments" :key="item.id">
                    <td>
                      <select v-model="item.resourceId">
                        <option v-for="resource in resources" :key="resource.id" :value="resource.id">
                          {{ resource.name }} · {{ resource.role }}
                        </option>
                      </select>
                    </td>
                    <td><input v-model.number="item.units" type="number" min="0" step="0.5" /></td>
                    <td>
                      <input v-model="item.note" type="text" :placeholder="copy.properties.resources.notePlaceholder" />
                    </td>
                    <td>
                      <label class="check-field check-field--center">
                        <input type="radio" name="task-leader" :checked="item.isLeader" @change="setLeader(item.id)" />
                        <span>{{ item.isLeader ? copy.common.yes : copy.common.no }}</span>
                      </label>
                    </td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        :title="copy.properties.resources.deleteTitle"
                        @click="removeAssignment(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="draft.assignments.length === 0">
                    <td colspan="5" class="empty-cell">{{ copy.properties.resources.empty }}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3">{{ copy.properties.resources.total }}</td>
                    <td>
                      <strong>{{
                        formatMessage(copy.properties.resources.totalHours, { value: workloadTotal })
                      }}</strong>
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div v-else-if="activeTab === 'products'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.products.title }}</strong>
                <span>{{ copy.properties.products.description }}</span>
              </div>
              <button class="button button--primary" type="button" @click="addProduct">
                <Plus :size="15" />
                {{ copy.common.add }}
              </button>
            </div>
            <div class="data-table-wrap">
              <table class="data-table data-table--wide">
                <thead>
                  <tr>
                    <th style="width: 120px">{{ copy.properties.products.code }}</th>
                    <th style="width: 200px">{{ copy.properties.products.name }}</th>
                    <th style="width: 150px">{{ copy.properties.products.type }}</th>
                    <th style="width: 120px">{{ copy.properties.products.scale }}</th>
                    <th style="width: 180px">{{ copy.properties.products.catalog }}</th>
                    <th>{{ copy.properties.products.descriptionColumn }}</th>
                    <th style="width: 78px">{{ copy.properties.products.tracked }}</th>
                    <th style="width: 48px"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in draft.products" :key="item.id">
                    <td><input v-model="item.code" type="text" /></td>
                    <td><input v-model="item.name" type="text" /></td>
                    <td>
                      <select v-model="item.type">
                        <option v-for="itemType in PRODUCT_TYPES" :key="itemType" :value="itemType">
                          {{ enumLabel(copy.enums.productTypes, itemType) }}
                        </option>
                      </select>
                    </td>
                    <td><input v-model="item.plannedScale" type="text" /></td>
                    <td><input v-model="item.catalog" type="text" /></td>
                    <td>
                      <input
                        v-model="item.description"
                        type="text"
                        :placeholder="copy.properties.products.descriptionPlaceholder"
                      />
                    </td>
                    <td><input v-model="item.tracked" type="checkbox" /></td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        :title="copy.properties.products.deleteTitle"
                        @click="removeProduct(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="draft.products.length === 0">
                    <td colspan="8" class="empty-cell">{{ copy.properties.products.empty }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="activeTab === 'attachments'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.attachments.title }}</strong>
                <span>{{ copy.properties.attachments.description }}</span>
              </div>
              <button class="button button--primary" type="button" @click="chooseAttachment">
                <Upload :size="15" />
                {{ copy.properties.attachments.upload }}
              </button>
              <input ref="fileInput" class="visually-hidden" type="file" @change="onAttachmentSelected" />
            </div>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 150px">{{ copy.properties.attachments.code }}</th>
                    <th style="width: 240px">{{ copy.properties.attachments.descriptionColumn }}</th>
                    <th>{{ copy.properties.attachments.fileName }}</th>
                    <th style="width: 260px">{{ copy.properties.attachments.path }}</th>
                    <th style="width: 48px"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in draft.attachments" :key="item.id">
                    <td><input v-model="item.code" type="text" /></td>
                    <td><input v-model="item.description" type="text" /></td>
                    <td><input v-model="item.fileName" type="text" /></td>
                    <td><input v-model="item.path" type="text" /></td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        :title="copy.properties.attachments.deleteTitle"
                        @click="removeAttachment(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="draft.attachments.length === 0">
                    <td colspan="5" class="empty-cell">{{ copy.properties.attachments.empty }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="activeTab === 'review'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.review.title }}</strong>
                <span>{{ copy.properties.review.description }}</span>
              </div>
            </div>
            <div class="checklist-grid">
              <label v-for="item in draft.reviewTargets" :key="item.id" class="checklist-card">
                <input
                  type="checkbox"
                  :checked="item.checked"
                  @change="toggleChecklist(draft.reviewTargets, item.id)"
                />
                <span class="checklist-card__code">{{ item.code }}</span>
                <strong>{{ item.name }}</strong>
                <CheckSquare :size="16" />
              </label>
            </div>
          </div>

          <div v-else-if="activeTab === 'qa'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.qa.title }}</strong>
                <span>{{ copy.properties.qa.description }}</span>
              </div>
            </div>
            <div class="checklist-grid">
              <label v-for="item in draft.qaTargets" :key="item.id" class="checklist-card">
                <input type="checkbox" :checked="item.checked" @change="toggleChecklist(draft.qaTargets, item.id)" />
                <span class="checklist-card__code">{{ item.code }}</span>
                <strong>{{ item.name }}</strong>
                <ShieldCheck :size="16" />
              </label>
            </div>
          </div>

          <div v-else-if="activeTab === 'predecessors'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.predecessors.title }}</strong>
                <span>{{ copy.properties.predecessors.description }}</span>
              </div>
              <button class="button button--primary" type="button" @click="addPredecessor">
                <Plus :size="15" />
                {{ copy.common.add }}
              </button>
            </div>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 150px">{{ copy.properties.predecessors.code }}</th>
                    <th>{{ copy.properties.predecessors.taskName }}</th>
                    <th style="width: 200px">{{ copy.properties.predecessors.type }}</th>
                    <th style="width: 54px"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in currentDependencies" :key="item.id">
                    <td>{{ item.from }}</td>
                    <td>
                      <select v-model="item.from">
                        <option value="">{{ copy.properties.predecessors.selectPlaceholder }}</option>
                        <option
                          v-for="candidate in allowedPredecessors(item.id)"
                          :key="candidate.id"
                          :value="candidate.id"
                        >
                          {{ getTaskName(candidate.id) }}
                        </option>
                        <option v-if="item.from" :value="item.from">{{ getTaskName(item.from) }}</option>
                      </select>
                    </td>
                    <td>
                      <select v-model="item.type">
                        <option v-for="type in dependencyTypes" :key="type" :value="type">
                          {{ dependencyLabel(type) }}
                        </option>
                      </select>
                    </td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        :title="copy.properties.predecessors.deleteTitle"
                        @click="removePredecessor(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="currentDependencies.length === 0">
                    <td colspan="4" class="empty-cell">{{ copy.properties.predecessors.empty }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>{{ copy.properties.assumptions.title }}</strong>
                <span>{{ copy.properties.assumptions.description }}</span>
              </div>
            </div>
            <textarea
              v-model="draft.description"
              class="description-editor"
              :placeholder="copy.properties.assumptions.placeholder"
            ></textarea>
          </div>
        </div>

        <footer class="property-dialog__footer">
          <p v-if="validationMessage" class="validation-message">{{ validationMessage }}</p>
          <div class="dialog-actions">
            <button class="button" type="button" @click="$emit('close')">{{ copy.common.cancel }}</button>
            <button class="button button--primary" type="button" @click="save">
              <Save :size="15" />
              {{ copy.common.save }}
            </button>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
