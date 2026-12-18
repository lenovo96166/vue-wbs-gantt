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
  DEPENDENCY_LABELS,
  TASK_PHASES,
  TASK_PRIORITIES,
  TASK_TYPES,
  type AttachmentItem,
  type ChecklistTarget,
  type Dependency,
  type Resource,
  type Task,
} from '../types/gantt'
import { businessDaysInclusive } from '../utils/date'
import { getAncestorIds, getDescendantIds } from '../utils/tree'

const props = defineProps<{
  task: Task
  tasks: Task[]
  resources: Resource[]
  dependencies: Dependency[]
}>()

const emit = defineEmits<{
  close: []
  save: [payload: { task: Task; dependencies: Dependency[] }]
}>()

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T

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
    { id: 'general', label: '常规', icon: FileText },
    { id: 'resources', label: '资源', icon: Users },
    { id: 'products', label: '工作产品', icon: Package },
    { id: 'attachments', label: '任务附件', icon: Paperclip },
  ]
  if (hasReviewTab.value) items.push({ id: 'review', label: '评审对象', icon: ClipboardCheck })
  if (hasQaTab.value) items.push({ id: 'qa', label: '评价对象', icon: ShieldCheck })
  items.push(
    { id: 'predecessors', label: '前置任务', icon: GitBranch },
    { id: 'description', label: '估计假设', icon: CalendarRange },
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
    name: '新工作产品',
    type: '文档',
    plannedScale: '1 份',
    catalog: '项目文档库',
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
    validationMessage.value = '没有可继续添加的前置任务。'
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
  return task ? `${task.wbsCode} ${task.name}` : '请选择前置任务'
}

function validate(): boolean {
  validationMessage.value = ''
  if (!draft.value.name.trim()) {
    validationMessage.value = '任务名称不能为空。'
    return false
  }
  if (!draft.value.startDate || !draft.value.endDate) {
    validationMessage.value = '计划开始和结束日期不能为空。'
    return false
  }
  if (draft.value.startDate > draft.value.endDate) {
    validationMessage.value = '计划开始日期不能晚于结束日期。'
    return false
  }
  if (draft.value.assignments.some((item) => !item.resourceId)) {
    validationMessage.value = '资源分配中存在未选择成员的行。'
    return false
  }
  const invalidDependency = currentDependencies.value.some((item) => !item.from)
  if (invalidDependency) {
    validationMessage.value = '前置任务中存在未选择的任务。'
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
      <section ref="dialog" class="property-dialog" role="dialog" aria-modal="true" aria-label="操作任务" tabindex="-1">
        <header class="property-dialog__header">
          <div>
            <span class="eyebrow">任务属性</span>
            <h2>操作任务</h2>
          </div>
          <button class="icon-button" type="button" title="关闭" aria-label="关闭" @click="$emit('close')">
            <X :size="18" />
          </button>
        </header>

        <div class="property-dialog__identity">
          <label class="field">
            <span>任务名称</span>
            <input v-model="draft.name" type="text" maxlength="100" />
          </label>
          <label class="field field--compact">
            <span>WBS 码</span>
            <input v-model="draft.wbsCode" type="text" />
          </label>
          <label class="check-field">
            <input v-model="draft.isMilestone" type="checkbox" />
            <span>标记为里程碑</span>
          </label>
          <label class="check-field">
            <input v-model="draft.isPhase" type="checkbox" />
            <span>标记为阶段</span>
          </label>
        </div>

        <nav class="property-tabs" aria-label="任务属性标签">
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
                <strong>任务信息</strong>
                <span>定义任务分类、计划日期、成本与完成情况</span>
              </div>
              <p class="form-hint">计划工作量等于各任务成员分配工作量之和</p>
            </div>
            <div class="form-grid">
              <label class="field">
                <span>审批人</span>
                <select v-model="draft.reviewerId">
                  <option value="">未指定</option>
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
                <span>任务类型</span>
                <select v-model="draft.type">
                  <option v-for="item in TASK_TYPES" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
              <label class="field">
                <span>任务阶段</span>
                <select v-model="draft.phase">
                  <option v-for="item in TASK_PHASES" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
              <label class="field">
                <span>优先级</span>
                <select v-model="draft.priority">
                  <option v-for="item in TASK_PRIORITIES" :key="item" :value="item">{{ item }}</option>
                </select>
              </label>
              <label class="field">
                <span>计划开始时间</span>
                <input v-model="draft.startDate" type="date" :disabled="isSummary" />
              </label>
              <label class="field">
                <span>计划结束时间</span>
                <input v-model="draft.endDate" type="date" :disabled="isSummary" />
              </label>
              <label class="field">
                <span>完成百分比</span>
                <div class="inline-control">
                  <input v-model.number="draft.percentDone" type="range" min="0" max="100" step="1" />
                  <output>{{ draft.percentDone }}%</output>
                </div>
              </label>
              <label class="field">
                <span>工期（工作日）</span>
                <input :value="draft.duration" type="number" min="0" disabled />
              </label>
              <label class="field">
                <span>计划工作量（人时）</span>
                <input :value="isSummary ? draft.workload : workloadTotal" type="number" disabled />
              </label>
              <label class="field">
                <span>实际工作量（人时）</span>
                <input v-model.number="draft.realWorkload" type="number" min="0" step="0.5" />
              </label>
              <label class="field">
                <span>计划成本（元）</span>
                <input v-model.number="draft.cost" type="number" min="0" step="10" />
              </label>
              <label class="field">
                <span>实际开始日期</span>
                <input v-model="draft.actualStartDate" type="date" />
              </label>
              <label class="field">
                <span>实际结束日期</span>
                <input v-model="draft.actualEndDate" type="date" />
              </label>
              <label class="field">
                <span>任务状态</span>
                <select v-model.number="draft.state">
                  <option :value="0">未完成</option>
                  <option :value="1">已完成</option>
                </select>
              </label>
              <label class="field">
                <span>发布状态</span>
                <select v-model.number="draft.pubstate">
                  <option :value="0">未发布</option>
                  <option :value="1">已发布</option>
                </select>
              </label>
            </div>
          </div>

          <div v-else-if="activeTab === 'resources'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>资源分配</strong>
                <span>分配成员、工作量与任务负责人</span>
              </div>
              <button class="button button--primary" type="button" :disabled="isSummary" @click="addAssignment">
                <Plus :size="15" />
                新增
              </button>
            </div>
            <div v-if="isSummary" class="empty-state">阶段汇总任务的资源由子任务自动汇总，不在当前任务直接分配。</div>
            <div v-else class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 210px">资源名称</th>
                    <th style="width: 110px">工作量</th>
                    <th>成员工作说明</th>
                    <th style="width: 120px">任务负责人</th>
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
                    <td><input v-model="item.note" type="text" placeholder="工作内容说明" /></td>
                    <td>
                      <label class="check-field check-field--center">
                        <input type="radio" name="task-leader" :checked="item.isLeader" @change="setLeader(item.id)" />
                        <span>{{ item.isLeader ? '是' : '否' }}</span>
                      </label>
                    </td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        title="删除资源"
                        @click="removeAssignment(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="draft.assignments.length === 0">
                    <td colspan="5" class="empty-cell">尚未分配资源</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td colspan="3">工作量合计</td>
                    <td>
                      <strong>{{ workloadTotal }} 人时</strong>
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
                <strong>工作产品</strong>
                <span>配置任务计划产出与规模</span>
              </div>
              <button class="button button--primary" type="button" @click="addProduct">
                <Plus :size="15" />
                新增
              </button>
            </div>
            <div class="data-table-wrap">
              <table class="data-table data-table--wide">
                <thead>
                  <tr>
                    <th style="width: 120px">产品编号</th>
                    <th style="width: 200px">工作产品名称</th>
                    <th style="width: 110px">产品类型</th>
                    <th style="width: 100px">计划规模</th>
                    <th style="width: 130px">产品目录</th>
                    <th>产品描述</th>
                    <th style="width: 72px">跟踪</th>
                    <th style="width: 48px"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in draft.products" :key="item.id">
                    <td><input v-model="item.code" type="text" /></td>
                    <td><input v-model="item.name" type="text" /></td>
                    <td>
                      <select v-model="item.type">
                        <option>文档</option>
                        <option>软件工作产品</option>
                        <option>评审记录</option>
                        <option>测试成果</option>
                      </select>
                    </td>
                    <td><input v-model="item.plannedScale" type="text" /></td>
                    <td><input v-model="item.catalog" type="text" /></td>
                    <td><input v-model="item.description" type="text" placeholder="产品说明" /></td>
                    <td><input v-model="item.tracked" type="checkbox" /></td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        title="删除产品"
                        @click="removeProduct(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="draft.products.length === 0">
                    <td colspan="8" class="empty-cell">尚未配置工作产品</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="activeTab === 'attachments'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>任务附件</strong>
                <span>记录任务相关文件与位置</span>
              </div>
              <button class="button button--primary" type="button" @click="chooseAttachment">
                <Upload :size="15" />
                上传附件
              </button>
              <input ref="fileInput" class="visually-hidden" type="file" @change="onAttachmentSelected" />
            </div>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 120px">附件编号</th>
                    <th style="width: 240px">附件描述</th>
                    <th>文件名称</th>
                    <th style="width: 260px">上传路径</th>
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
                        title="删除附件"
                        @click="removeAttachment(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="draft.attachments.length === 0">
                    <td colspan="5" class="empty-cell">尚未上传任务附件</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else-if="activeTab === 'review'" class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>评审对象</strong>
                <span>选择本任务需要评审的工作产品或检查项</span>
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
                <strong>评价对象</strong>
                <span>选择质量保证过程检查与评价对象</span>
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
                <strong>前置任务</strong>
                <span>维护当前任务与其他任务的依赖关系</span>
              </div>
              <button class="button button--primary" type="button" @click="addPredecessor">
                <Plus :size="15" />
                新增
              </button>
            </div>
            <div class="data-table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width: 120px">前置编号</th>
                    <th>任务名称</th>
                    <th style="width: 190px">关系类型</th>
                    <th style="width: 54px"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in currentDependencies" :key="item.id">
                    <td>{{ item.from }}</td>
                    <td>
                      <select v-model="item.from">
                        <option value="">请选择前置任务</option>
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
                        <option v-for="(label, type) in DEPENDENCY_LABELS" :key="type" :value="type">
                          {{ label }}
                        </option>
                      </select>
                    </td>
                    <td>
                      <button
                        class="icon-button icon-button--danger"
                        type="button"
                        title="删除前置任务"
                        @click="removePredecessor(item.id)"
                      >
                        <Trash2 :size="15" />
                      </button>
                    </td>
                  </tr>
                  <tr v-if="currentDependencies.length === 0">
                    <td colspan="4" class="empty-cell">当前任务没有前置任务</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div v-else class="tab-panel">
            <div class="section-banner">
              <div>
                <strong>估计假设</strong>
                <span>记录工期、工作量和成本估算前提</span>
              </div>
            </div>
            <textarea
              v-model="draft.description"
              class="description-editor"
              placeholder="填写任务估算假设、约束条件和验收说明"
            ></textarea>
          </div>
        </div>

        <footer class="property-dialog__footer">
          <p v-if="validationMessage" class="validation-message">{{ validationMessage }}</p>
          <div class="dialog-actions">
            <button class="button" type="button" @click="$emit('close')">取消</button>
            <button class="button button--primary" type="button" @click="save">
              <Save :size="15" />
              保存
            </button>
          </div>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
