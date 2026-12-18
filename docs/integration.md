# 集成指南

[简体中文](integration.md) | [English](integration.en.md)

本文说明如何把 Vue WBS Gantt 接入已有的 Vue 3 + TypeScript 项目。返回 [文档首页](README.md)。

## 集成方式

仓库提供 npm 包与源码集成两种方式。宿主项目需要是 Vue 3 + TypeScript 项目，并具备处理 `.vue` 单文件组件的构建能力。组件不依赖 Pinia、Vue Router 或特定请求库，不直接请求后端接口。

### 方式一：npm 包（推荐）

仓库已配置 Vite library mode、ESM 入口、类型声明、独立样式和 `exports`。npm 正式发布后可直接安装：

```bash
npm install vue-wbs-gantt
```

包只提供 ESM 入口（`type: module`），适用于 Vite、webpack 5 / Vue CLI 5、Rollup 等现代构建工具。

在宿主入口引入组件样式，`vue` 作为 peer dependency 由宿主提供：

```ts
import 'vue-wbs-gantt/style.css'
```

在业务页面中从包入口导入组件与类型，完整挂载示例见“在业务页面挂载”一节。

当前版本已经可以通过仓库本地打包生成 `.tgz`：

```bash
npm pack
```

然后在宿主项目中安装生成的包：

```bash
npm install ./vue-wbs-gantt-0.1.0.tgz
```

### 方式二：源码集成

宿主项目已有 `vue` 时，确认下面三个运行时依赖可用：

```bash
npm install vue @lucide/vue html-to-image
```

`@lucide/vue` 用于界面图标，采用 ISC 许可（部分衍生自 Feather 的图标为 MIT）；`html-to-image` 用于 PNG 导出，采用 MIT 许可。许可全文见根目录 `THIRD_PARTY_NOTICES.md`。

#### 复制组件文件

把以下文件按原相对目录结构复制到宿主项目的 `src` 下：

```text
components/VueWbsGantt.vue
components/TaskPropertiesDialog.vue
components/WorkloadDialog.vue
i18n.ts
types/gantt.ts
utils/date.ts
utils/tree.ts
utils/criticalPath.ts
styles/component.css
```

文件职责：

| 文件                                  | 职责                                                          |
| ------------------------------------- | ------------------------------------------------------------- |
| `components/VueWbsGantt.vue`          | 甘特图主组件：工具条、WBS 树表、时间轴、拖拽和依赖交互        |
| `components/TaskPropertiesDialog.vue` | 8 标签任务属性弹窗                                            |
| `components/WorkloadDialog.vue`       | 资源分配与工作量统计弹窗                                      |
| `i18n.ts`                             | 中英文界面词条、插值格式化与领域枚举显示映射                  |
| `types/gantt.ts`                      | `Task`、`Dependency`、`Resource`、`ProjectDataset` 等领域类型 |
| `utils/date.ts`                       | 本地日历日期和工作日计算                                      |
| `utils/tree.ts`                       | WBS 建树、汇总、过滤与重排                                    |
| `utils/criticalPath.ts`               | 关键路径与循环依赖检测                                        |
| `styles/component.css`                | 组件与弹层的三套主题、布局和响应式样式，不包含 Demo 壳样式    |

`src/App.vue`、`src/data/demo.ts`、`styles/demo.css` 和 `styles/main.css` 只服务演示壳，接入真实业务时不需要复制。

#### 引入样式

在宿主入口文件引入一次组件样式。以宿主入口为 `src/main.ts` 且文件按原目录复制为例：

```ts
import './styles/component.css'
```

路径按宿主入口文件的实际位置调整。如果宿主使用路径别名，也可以写成 `@/styles/component.css`，但需要宿主已经配置对应别名。

`component.css` 已把盒模型、字体、按钮、输入框和焦点样式限定在 `.gantt-component`、`.context-menu`、`.modal-backdrop` 作用域内，不会修改宿主的 `html`、`body`、`#app` 全局样式。`main.css` 仅用于 Demo，不应复制到宿主项目。

从 npm 包安装时不需要手动复制文件，只需 `import 'vue-wbs-gantt/style.css'`。

## 在业务页面挂载

组件通过三个 `v-model` 接收数据。下面示例把组件放进一个占满视口的纵向 flex 容器：

```vue
<script setup lang="ts">
import { ref } from 'vue'
import VueWbsGantt, { type Dependency, type GanttLocale, type Resource, type Task } from 'vue-wbs-gantt'

const tasks = ref<Task[]>([])
const dependencies = ref<Dependency[]>([])
const resources = ref<Resource[]>([])
const locale = ref<GanttLocale>('zh-CN')
const readonly = ref(false)

function notify(message: string, tone?: 'info' | 'success' | 'warning' | 'error') {
  console.log(tone ?? 'info', message)
}
</script>

<template>
  <div class="gantt-page">
    <VueWbsGantt
      v-model:locale="locale"
      v-model:tasks="tasks"
      v-model:dependencies="dependencies"
      v-model:resources="resources"
      :readonly="readonly"
      @notify="notify"
    />
  </div>
</template>

<style scoped>
.gantt-page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-height: 0;
}
</style>
```

npm 包用户直接使用上述导入方式。源码集成用户把前两行 import 改为 `./components/VueWbsGantt.vue` 和 `./types/gantt`。页面位于已有布局内部时，把 `100vh` 换成该布局剩余高度的容器限制即可。

### 布局要求

- 组件根元素 `.gantt-component` 使用 `flex: 1 1 auto` 铺满剩余空间。
- 外层容器需要提供明确高度，并设为纵向 flex 布局（`display: flex; flex-direction: column`），否则组件可能无法撑开。
- 容器链路上的父级需要保留可用高度，避免中间层出现 `height: auto` 或 `overflow` 截断。

## 组件 API

### 属性与事件

| 名称                   | 类型                       | 说明                                                         |
| ---------------------- | -------------------------- | ------------------------------------------------------------ |
| `v-model:tasks`        | `Task[]`                   | 扁平任务数组，通过 `parentId` 表示层级                       |
| `v-model:dependencies` | `Dependency[]`             | 依赖关系，支持 `SS / SF / FS / FF`                           |
| `v-model:resources`    | `Resource[]`               | 项目成员及可用容量                                           |
| `v-model:locale`       | `'zh-CN' \| 'en-US'`       | 界面语言，默认 `zh-CN`；工具栏语言按钮会发出更新事件         |
| `readonly`             | `boolean`                  | 只读模式，禁用任务、依赖和层级修改，保留浏览、搜索和导出     |
| `@update:locale`       | `(locale) => void`         | 用户在组件内切换语言时触发                                   |
| `@notify`              | `(message, tone?) => void` | 操作结果通知；`tone` 可为 `info / success / warning / error` |

三个 `v-model` 对应组件内部 `defineModel`，用户操作会更新宿主传入的响应式数组。组件不会自动调用后端接口。

`locale` 支持 `zh-CN` 与 `en-US`。组件工具栏内置语言按钮，用户点击时发出 `update:locale`；使用 `v-model:locale` 可以立即同步组件和宿主界面。任务名称、资源名称、备注等业务数据不会被组件自动翻译，只有界面文案、日期格式和内置枚举显示会随语言变化。仓库 Demo 壳会额外本地化演示数据；真实项目的业务字段应由宿主按自身国际化方案提供。

### 暴露方法

```ts
import { ref } from 'vue'
import VueWbsGantt from 'vue-wbs-gantt'

const ganttRef = ref<InstanceType<typeof VueWbsGantt>>()

ganttRef.value?.expandAll()
ganttRef.value?.zoomToFit()
ganttRef.value?.scrollToToday()
```

| 方法              | 作用                     |
| ----------------- | ------------------------ |
| `expandAll()`     | 展开任务树               |
| `zoomToFit()`     | 缩放时间轴以适配项目周期 |
| `scrollToToday()` | 滚动时间轴到今日位置     |

## 接入真实后端

建议宿主页面负责三件事：加载初始数据、把变更保存回后端、根据权限设置 `readonly`。

### 加载初始数据

页面挂载时请求项目计划，把结果分别赋给 `tasks`、`dependencies`、`resources`。日期字段使用本地日历格式 `YYYY-MM-DD`，不要传入带时区的日期时间字符串。任务通过 `parentId` 组成树，父任务的日期、工期、进度和汇总值由 `src/utils/tree.ts` 处理。

完整字段定义见 `src/types/gantt.ts` 和根目录 [数据结构](../README.md#数据结构)。日期、汇总、进度、关键路径和工作量负荷的计算公式见 [项目管理口径与指标公式](project-management-model.md)。

### 保存变更

演示项目在 `src/App.vue` 中深度监听三个模型并写入 `localStorage`。真实项目可以替换为接口保存，建议加防抖，避免拖动任务条或调整工作量的过程中高频请求：

```ts
import { watch } from 'vue'

let saveTimer: ReturnType<typeof setTimeout> | undefined

watch(
  [tasks, dependencies, resources],
  () => {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(async () => {
      await fetch('/api/project-plan', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: tasks.value,
          dependencies: dependencies.value,
          resources: resources.value,
        }),
      })
    }, 400)
  },
  { deep: true },
)
```

示例只表达数据边界，不包含项目 ID、版本号、鉴权、失败重试和冲突处理，这些由宿主系统按自己的接口规范补充。组件也支持 JSON 导入，宿主如开放该入口，应在导入后重新校验并保存完整数据包。

### 权限与只读

- `readonly` 可绑定当前用户是否具备项目负责人权限，或项目是否处于已归档、已锁定状态。
- 只读模式禁用任务、依赖和层级修改，保留浏览、展开、搜索、过滤、换肤和导出。
- 前端禁用只用于交互控制，生产系统必须在服务端校验任务修改、删除、发布和依赖关系权限。
- 项目上下文、权限、字典和用户信息由宿主应用提供，组件不读取全局登录态。

## 构建、打包与发布

仓库已经配置好 npm 发布所需结构：

1. `vite.lib.config.ts` 使用 Vite library mode，以 `src/index.lib.ts` 为构建入口（引入 `src/styles/component.css` 并重新导出 `src/index.ts`），输出 `dist/index.js` 与 `dist/style.css`。
2. `src/index.ts` 是纯导出入口，导出默认组件、命名组件 `VueWbsGantt` 以及全部领域类型，不包含样式导入。
3. `tsconfig.lib.json` 和 `vue-tsc` 以 `src/index.ts` 为声明入口生成 `dist/index.d.ts` 及组件、类型、工具声明，声明文件不包含对包外样式路径的引用。
4. `package.json` 已配置 `exports`、`types`、`style`、`main`、`module`、`files`、`sideEffects`、`peerDependencies`、`publishConfig`。

本地验证打包内容：

```bash
npm run build
npm pack --dry-run
```

`npm pack` 生成的发布包包含 `dist/`、`docs/`、双语 README/CHANGELOG/CONTRIBUTING/SECURITY/CODE_OF_CONDUCT、`LICENSE` 与 `THIRD_PARTY_NOTICES.md`，不会包含源码 Demo、单元测试、端到端测试、CI 配置、覆盖率报告或依赖目录。`npm run check:package` 会自动校验这份白名单。

发布到 npm 由维护者配置令牌后执行 `npm publish`。`prepublishOnly` 会自动运行 `npm run verify`（格式、Lint、类型、覆盖率、构建、包内容检查、端到端测试和官方源依赖审计），任一检查失败都会中止发布；也可以先运行 `npm publish --dry-run` 预演。发布前请确保版本号、`CHANGELOG.md` 和 Git 标签一致。
