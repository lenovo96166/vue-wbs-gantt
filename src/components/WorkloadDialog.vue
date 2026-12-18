<script setup lang="ts">
import { AlertTriangle, Clock3, Users, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted } from 'vue'
import type { Resource, Task } from '../types/gantt'

const props = defineProps<{
  resources: Resource[]
  tasks: Task[]
}>()

const emit = defineEmits<{ close: [] }>()

const parentIds = computed(() => new Set(props.tasks.map((task) => task.parentId).filter(Boolean)))
const leafTasks = computed(() => props.tasks.filter((task) => !parentIds.value.has(task.id)))
const rows = computed(() =>
  props.resources
    .map((resource) => {
      const allocations = leafTasks.value.flatMap((task) =>
        task.assignments
          .filter((assignment) => assignment.resourceId === resource.id)
          .map((assignment) => ({
            taskId: task.id,
            taskName: task.name,
            wbsCode: task.wbsCode,
            units: assignment.units,
            isLeader: assignment.isLeader,
            progress: task.percentDone,
          })),
      )
      const hours = allocations.reduce((sum, item) => sum + item.units, 0)
      return {
        ...resource,
        hours,
        load: resource.capacity > 0 ? Math.round((hours / resource.capacity) * 100) : 0,
        allocations,
      }
    })
    .sort((a, b) => b.hours - a.hours),
)
const totalHours = computed(() => rows.value.reduce((sum, row) => sum + row.hours, 0))
const overloadedCount = computed(() => rows.value.filter((row) => row.load > 100).length)

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div class="modal-backdrop" @mousedown.self="$emit('close')">
      <section class="workload-dialog" role="dialog" aria-modal="true" aria-label="管理和计划工作量">
        <header class="property-dialog__header">
          <div>
            <span class="eyebrow">资源计划</span>
            <h2>管理和计划工作量</h2>
          </div>
          <button class="icon-button" type="button" title="关闭" aria-label="关闭" @click="$emit('close')">
            <X :size="18" />
          </button>
        </header>

        <div class="workload-summary">
          <div class="summary-metric">
            <Users :size="18" />
            <span>项目成员</span>
            <strong>{{ resources.length }}</strong>
          </div>
          <div class="summary-metric">
            <Clock3 :size="18" />
            <span>计划总工作量</span>
            <strong>{{ totalHours.toFixed(1) }} 人时</strong>
          </div>
          <div class="summary-metric" :class="{ 'is-warning': overloadedCount > 0 }">
            <AlertTriangle :size="18" />
            <span>超负荷成员</span>
            <strong>{{ overloadedCount }}</strong>
          </div>
        </div>

        <div class="workload-table-wrap">
          <table class="workload-table">
            <thead>
              <tr>
                <th>成员</th>
                <th>计划工作量</th>
                <th>可用容量</th>
                <th style="width: 220px">负荷</th>
                <th>参与任务</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.id">
                <td>
                  <div class="member-cell">
                    <span class="member-avatar" :style="{ backgroundColor: row.color }">{{
                      row.name.slice(0, 1)
                    }}</span>
                    <div>
                      <strong>{{ row.name }}</strong>
                      <small>{{ row.role }}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <strong>{{ row.hours.toFixed(1) }}</strong> 人时
                </td>
                <td>{{ row.capacity }} 人时</td>
                <td>
                  <div class="load-cell">
                    <div
                      class="load-track"
                      :class="{ 'is-over': row.load > 100, 'is-watch': row.load > 85 && row.load <= 100 }"
                    >
                      <span :style="{ width: `${Math.min(100, row.load)}%` }"></span>
                    </div>
                    <output>{{ row.load }}%</output>
                  </div>
                </td>
                <td>
                  <details v-if="row.allocations.length" class="allocation-details">
                    <summary>{{ row.allocations.length }} 项任务</summary>
                    <div class="allocation-popover">
                      <div v-for="item in row.allocations" :key="item.taskId">
                        <span>{{ item.wbsCode }}</span>
                        <strong>{{ item.taskName }}</strong>
                        <em>{{ item.units }}h</em>
                      </div>
                    </div>
                  </details>
                  <span v-else class="muted">未分配</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <footer class="workload-dialog__footer">
          <p>工作量按叶子任务中的资源分配汇总，容量可在资源数据中调整。</p>
          <button class="button button--primary" type="button" @click="$emit('close')">关闭</button>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
