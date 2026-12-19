# Vue WBS Gantt

[简体中文](README.md) | [English](README.en.md)

一个使用 Vue 3 + TypeScript 从零实现的项目计划甘特图组件，覆盖 WBS 任务树、时间轴、任务属性、资源分配、前置依赖、工作量汇总、关键路径和只读权限控制。

项目采用干净的 MIT 开源实现，不包含原业务系统代码，也不依赖 ExtJS、Bryntum 等旧版商业组件。首屏就是可操作的甘特图工作台，不包含营销落地页。

![Vue WBS Gantt 预览](docs/preview.png)

## 文档

- [文档目录](docs/README.md)
- [快速开始与演示](docs/getting-started.md)
- [集成指南](docs/integration.md)
- [项目管理口径与指标公式](docs/project-management-model.md)

## 功能

- 左侧 WBS 任务树表：完成百分比、编号、任务类型、任务名称、资源、计划/实际工作量、工期、计划/实际日期、前置任务、发布状态和任务状态。
- 右侧时间轴：月/日双行表头、周末底色、今日参考线、任务条、阶段条、里程碑和依赖连线。
- 任务操作：拖拽任务条调整日期，拖动两端调整开始/结束日期，选中任务后拖动末端圆点创建 FS 依赖。
- 层级维护：任务升级、任务降级、插入同级任务、递归删除、发布/取消发布和 WBS/顺序重排。
- 任务属性：常规、资源、工作产品、任务附件、评审对象、评价对象、前置任务、估计假设。
- 资源工作量：成员分配、任务负责人、计划工作量自动合计及超负荷统计。
- 项目分析：关键路径高亮、进度小于 30% 过滤、任务名搜索、最后任务定位和缩放适配。
- 编辑体验：右键菜单、三套外观、JSON 导入、PNG 导出、本地自动保存和只读模式。
- 响应式：桌面端左右分栏；手机端默认展示时间轴，任务表作为可展开抽屉。
- 界面语言：内置中文（`zh-CN`）与英文（`en-US`）切换，支持 `locale` 属性、`v-model:locale` 和工具栏切换按钮；Demo 的任务、资源、角色、工作产品、评审与评价对象也会同步切换。

## 快速开始

环境要求：Node.js 22.12+、npm 10+。

```bash
npm install
npm run dev
```

默认开发地址为 `http://127.0.0.1:4173`。

```bash
npm run build         # 构建 Demo（dist-demo/）和 npm 组件库（dist/）
npm run build:lib     # 只构建 npm 组件库与类型声明到 dist/
npm run build:demo    # 只构建 Demo 到 dist-demo/
npm run preview       # 预览 Demo 生产构建
npm run typecheck     # vue-tsc 类型检查
npm run lint          # ESLint 检查
npm run format:check  # Prettier 格式检查
npm test              # 日期、WBS 树、关键路径、中英文与演示数据单元测试
npm run test:coverage # 单元测试与覆盖率
npm run test:e2e      # Playwright 端到端测试，使用本机 Chrome
npm run audit         # 使用 npm 官方源审计依赖
npm run check:package # 校验 npm 发布包文件清单，需先执行构建
npm run verify        # 全量发布门禁：格式、Lint、类型、覆盖率、构建、包内容、E2E、审计
npm run audit:visual  # 可选：生成本地视觉审计截图到 artifacts/
```

## 演示应用

仓库自带一个可直接操作的本地 Demo，开发入口 `src/App.vue` 同时承担组件演示壳的作用。运行 `npm run dev` 后访问 `http://127.0.0.1:4173` 即可试用。

- 演示数据位于 `src/data/demo.ts`：27 个支持中英文切换的任务、8 名资源、20 条依赖，均为虚构数据；切换语言时只本地化已知演示文案，用户自定义内容保持不变。
- 演示壳负责页面顶部的项目概览、中英文切换、负责人/只读模式切换和“重置演示”，并把三份模型与语言选择自动保存到 `localStorage`。
- 甘特图内部提供搜索、进度过滤、主题切换、JSON 导入、PNG 导出、右键菜单和任务属性编辑等交互。
- 首次打开或数据无法解析时自动加载初始演示数据；点击“重置演示”可恢复初始状态。
- 仓库提供 GitHub Pages 自动部署工作流 `.github/workflows/pages.yml`；推送到 `main` 并在仓库 Settings → Pages 中选择 GitHub Actions 后即可发布公网 Demo。界面截图见 [docs/preview.png](docs/preview.png)。

## 组件接入

核心组件位于 `src/components/VueWbsGantt.vue`。它通过 `v-model` 接收任务、依赖和资源，不直接请求后端接口。

### npm 包使用（推荐）

仓库已配置独立库构建、ESM 入口、类型声明和样式导出。npm 发布后，Vue 3 + TypeScript 宿主项目可以直接安装：

```bash
npm install vue-wbs-gantt
```

包提供 ESM 入口（`type: module`），适用于 Vite、webpack 5 / Vue CLI 5、Rollup 等现代构建工具，Vue 3.5 作为 peer dependency 由宿主提供。

在宿主入口引入一次组件样式：

```ts
import 'vue-wbs-gantt/style.css'
```

发布前或离线使用时，也可以在仓库执行 `npm pack` 生成 `.tgz`，再在宿主项目中执行 `npm install ./vue-wbs-gantt-0.1.0.tgz`。

### 源码集成步骤

1. 在宿主项目中确认已安装运行时依赖：

```bash
npm install vue @lucide/vue html-to-image
```

2. 将以下文件按原相对目录复制到宿主项目的 `src` 下：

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

`src/App.vue` 和 `src/data/demo.ts` 只是演示壳与演示数据，接入真实业务时不需要复制。
`styles/demo.css` 与 `styles/main.css` 只服务仓库 Demo；接入真实业务时只需复制 `styles/component.css`。

3. 在宿主入口引入一次组件样式，例如：

```ts
import './styles/component.css' // 路径按宿主入口文件的实际位置调整
```

4. 在业务页面中挂载组件并传入数据。下面示例使用 npm 包导入；源码集成时把前两行 import 改为 `./components/VueWbsGantt.vue` 与 `./types/gantt`：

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

### 样式与布局要求

- 组件根元素 `.gantt-component` 使用 `flex: 1 1 auto` 铺满剩余空间，外层容器需要提供明确高度并设为纵向 flex 布局，否则组件可能无法撑开。
- `styles/component.css`（npm 包中的 `vue-wbs-gantt/style.css`）只包含组件和弹层作用域内的规则，不覆盖宿主的 `html`、`body`、`#app` 或全局按钮样式。`styles/main.css` 和 `styles/demo.css` 仅用于仓库 Demo。
- 组件不依赖 Pinia、Vue Router 或特定请求库，宿主可自行管理状态、接口和路由。

### 属性与事件

| 名称                   | 类型                       | 说明                                                     |
| ---------------------- | -------------------------- | -------------------------------------------------------- |
| `v-model:tasks`        | `Task[]`                   | 扁平任务数组，通过 `parentId` 表示层级                   |
| `v-model:dependencies` | `Dependency[]`             | 依赖关系，支持 `SS / SF / FS / FF`                       |
| `v-model:resources`    | `Resource[]`               | 项目成员及可用容量                                       |
| `v-model:locale`       | `'zh-CN' \| 'en-US'`       | 界面语言，默认 `zh-CN`；工具栏语言按钮会发出更新事件     |
| `readonly`             | `boolean`                  | 只读模式，禁用任务、依赖和层级修改，保留浏览、搜索和导出 |
| `@update:locale`       | `(locale) => void`         | 用户在组件内切换语言时触发                               |
| `@notify`              | `(message, tone?) => void` | 操作结果通知                                             |

任务名称、资源名称、备注等业务数据不会被组件自动翻译，只有界面文案、日期格式和内置枚举显示会随 `locale` 变化。仓库 Demo 壳会额外本地化 `src/data/demo.ts` 中的演示数据；接入真实项目时，业务数据由宿主按自身国际化方案提供。

组件暴露三个方法：

```ts
const ganttRef = ref<InstanceType<typeof VueWbsGantt>>()
ganttRef.value?.expandAll()
ganttRef.value?.zoomToFit()
ganttRef.value?.scrollToToday()
```

### 接入后端

演示项目在 `src/App.vue` 中把三个模型写入 `localStorage`。接入真实系统时，可在同一位置替换为 API：

```ts
watch(
  [tasks, dependencies, resources],
  async () => {
    await fetch('/api/project-plan', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tasks: tasks.value,
        dependencies: dependencies.value,
        resources: resources.value,
      }),
    })
  },
  { deep: true },
)
```

项目上下文、权限和字段字典应由宿主应用加载；`readonly` 可绑定当前用户是否为项目负责人。生产系统还应在服务端校验任务修改、删除、发布和依赖关系权限，不能只依赖前端禁用按钮。

### 构建与发布

`npm run build:lib` 会通过 Vite library mode 以 `src/index.lib.ts` 为构建入口（引入组件样式并重新导出 `src/index.ts`），输出 ESM 组件和独立样式；`vue-tsc` 以 `src/index.ts` 为声明入口输出类型声明，声明文件不包含对包外样式的引用：

```text
dist/
  index.js        # ESM 组件入口
  index.d.ts      # 类型入口
  style.css       # 组件与弹层样式
  components/     # Vue 组件声明
  types/          # 领域类型声明
  utils/          # 工具函数声明
```

`package.json` 已配置 `exports`、`types`、`style`、`files`、`sideEffects`、`peerDependencies` 和 `publishConfig`。`npm pack` 生成的发布包包含 `dist/`、`docs/`、双语 README/CHANGELOG/CONTRIBUTING/SECURITY/CODE_OF_CONDUCT、`LICENSE` 与 `THIRD_PARTY_NOTICES.md`，并由 `npm run check:package` 自动校验文件白名单，避免把 Demo、源码、测试或 CI 配置打进包里。

配置 npm 令牌后执行 `npm publish` 即可发布。`prepublishOnly` 会自动运行 `npm run verify`，依次完成格式检查、Lint、类型检查、覆盖率测试、Demo 与组件库构建、包内容检查、端到端测试和官方 npm 源依赖审计；任一项失败都会中止发布。也可以先执行 `npm publish --dry-run` 预演完整发布流程。

## 数据结构

完整类型定义见 `src/types/gantt.ts`。

```ts
interface Task {
  id: string
  parentId: string | null
  name: string
  wbsCode: string
  order: number
  startDate: string
  endDate: string
  duration: number
  percentDone: number
  workload: number
  realWorkload: number
  type: string
  phase: string
  priority: string
  isMilestone: boolean
  isPhase: boolean
  pubstate: 0 | 1
  state: 0 | 1
  assignments: Assignment[]
  products: WorkProduct[]
  attachments: AttachmentItem[]
  reviewTargets: ChecklistTarget[]
  qaTargets: ChecklistTarget[]
}

interface Dependency {
  id: string
  from: string
  to: string
  type: 'SS' | 'SF' | 'FS' | 'FF'
}
```

日期统一使用本地日历格式 `YYYY-MM-DD`，避免 `new Date('YYYY-MM-DD')` 带来的时区偏移。父任务日期、工期、进度、工作量和成本由子任务自动汇总。

## 操作说明

- 双击左侧任务行或右侧任务条打开任务属性。
- 拖动任务条主体移动计划周期；拖动左右边缘调整开始或结束日期。
- 选中叶子任务后，从任务条右侧圆点拖到另一个任务，创建一条 `FS` 依赖；其他关系类型可在属性窗口的“前置任务”中修改。
- 右键任务打开插入、删除、属性、发布菜单。
- 筛选或搜索时，组件自动保留匹配任务的祖先路径。
- JSON 导入支持完整 `{ tasks, dependencies, resources }` 数据包，也支持只导入 `Task[]`。

## 目录结构

```text
src/
  index.ts                     # npm 包入口
  components/
    VueWbsGantt.vue            # 甘特图主组件
    TaskPropertiesDialog.vue   # 多标签任务属性弹窗
    WorkloadDialog.vue         # 资源工作量统计
  data/demo.ts                 # 演示项目数据
  styles/
    component.css              # 可分发的组件与弹层样式
    demo.css                   # Demo 壳与全局重置
    main.css                   # Demo 样式聚合入口
  types/gantt.ts               # 领域类型
  utils/
    date.ts                    # 工作日与日期工具
    tree.ts                    # WBS 建树、汇总与重排
    criticalPath.ts            # 关键路径与循环依赖检测
tests/
  *.test.ts                    # Vitest 单元测试
  e2e/gantt.spec.ts            # Playwright 交互测试
```

## 授权与来源说明

- 本项目使用 [MIT License](LICENSE)。
- 图标来自 ISC 许可的 `@lucide/vue`，其中部分衍生自 Feather 的图标使用 MIT 许可。
- PNG 导出使用 MIT 许可的 `html-to-image`。
- 组件代码、样式、演示数据和测试均为重新实现；没有复制原系统的 ExtJS/Bryntum 运行时代码、商业库源码或图标资产。
- 第三方许可全文见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 赞助支持

这个开源项目由个人持续维护，后续功能迭代、兼容性验证和文档维护依靠赞助支持。如果它帮到了你，欢迎扫码赞赏。

<img src="docs/sponsor-qr.jpg" alt="晴方好的赞赏码" width="320" />

赞赏是自愿支持，不构成定制开发、技术支持或交付承诺。也欢迎通过 Star、分享项目和提交 Issue 支持项目。

## 参与贡献

请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)、[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)、[SECURITY.md](SECURITY.md) 和 [CHANGELOG.md](CHANGELOG.md)。
