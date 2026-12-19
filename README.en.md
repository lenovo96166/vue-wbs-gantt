# Vue WBS Gantt

[简体中文](README.md) | [English](README.en.md)

A project-planning Gantt component built from scratch with Vue 3 and TypeScript. It covers a WBS task tree, timeline, task properties, resource assignments, predecessor dependencies, workload rollups, critical path, and read-only access control.

This is a clean-room MIT implementation. It contains no code from the original business system and does not depend on legacy commercial components such as ExtJS or Bryntum. The first screen is a working Gantt workbench, not a marketing landing page.

![Vue WBS Gantt preview](docs/preview.png)

## Documentation

- [Documentation Index](docs/README.en.md)
- [Getting Started and Demo](docs/getting-started.en.md)
- [Integration Guide](docs/integration.en.md)
- [Project Management Model, Metrics, and Formulas](docs/project-management-model.en.md)

## Features

- Left WBS task table: completion percentage, WBS code, task type, task name, resources, planned/actual workload, duration, planned/actual dates, predecessors, publication state, and task state.
- Right timeline: two-row month/day header, weekend shading, today marker, task bars, phase bars, milestones, and dependency lines.
- Task operations: drag a task bar to reschedule, drag either edge to change the start or end date, or select a task and drag its endpoint handle to create an FS dependency.
- Hierarchy maintenance: indent, outdent, insert a sibling task, recursive deletion, publish/unpublish, and WBS/order reflow.
- Task properties: General, Resources, Work Products, Task Attachments, Review Targets, Evaluation Targets, Predecessors, and Estimation Assumptions.
- Resource workload: member assignments, task owners, automatic planned workload totals, and overallocation statistics.
- Project analysis: critical path highlighting, filtering tasks below 30% progress, task-name search, jump to the last task, and zoom to fit.
- Editing experience: context menu, three skins, JSON import, PNG export, local autosave, and read-only mode.
- Responsive layout: split view on desktop; timeline-first mobile layout with the task table in an expandable drawer.
- Interface language: built-in Chinese (`zh-CN`) and English (`en-US`) switching through the `locale` prop, `v-model:locale`, and a toolbar toggle button; the demo tasks, resources, roles, work products, review targets, and evaluation targets also switch with the locale.

## Quick Start

Requirements: Node.js 22.12+ and npm 10+.

```bash
npm install
npm run dev
```

The default development URL is `http://127.0.0.1:4173`.

```bash
npm run build         # build demo (dist-demo/) and npm library (dist/)
npm run build:lib     # build only the npm library and declarations into dist/
npm run build:demo    # build only the demo into dist-demo/
npm run preview       # preview the demo production build
npm run typecheck     # vue-tsc type checking
npm run lint          # ESLint
npm run format:check  # Prettier format check
npm test              # Vitest unit tests for dates, WBS, i18n, demo data, and critical path
npm run test:coverage # unit tests with coverage thresholds
npm run test:e2e      # Playwright end-to-end tests using local Chrome
npm run audit         # audit dependencies against the official npm registry
npm run check:package # verify the npm tarball file list (requires a build first)
npm run verify        # full release gate: format, lint, types, coverage, build, package, e2e, audit
npm run audit:visual  # optional: write local visual audit screenshots to artifacts/
```

For detailed instructions, see [Getting Started and Demo](docs/getting-started.en.md).

## Demo Application

The repository includes a fully interactive local demo. The development entry `src/App.vue` also acts as the demo shell. Run `npm run dev` and open `http://127.0.0.1:4173`.

- Demo data lives in `src/data/demo.ts`: 27 bilingual tasks, 8 resources, and 20 dependencies, all fictional. Switching language localizes known demo text while preserving custom edits.
- The demo shell renders the project summary at the top, switches between Chinese and English, toggles owner and read-only modes, and resets the demo. It also autosaves all three models and the language choice to `localStorage`.
- The Gantt component itself provides search, progress filtering, skins, JSON import, PNG export, context menus, and task property editing.
- On first load, or when stored data cannot be parsed, the initial demo dataset is loaded automatically. Clicking "Reset Demo" restores the initial state.
- A GitHub Pages workflow is included at `.github/workflows/pages.yml`. Push to `main` and select GitHub Actions under Settings → Pages to publish the public demo. See [docs/preview.png](docs/preview.png) for a screenshot.

## Component Integration

The core component is `src/components/VueWbsGantt.vue`. It receives tasks, dependencies, and resources through `v-model` and never calls a backend API directly.

### npm Package (Recommended)

The repository now includes a standalone library build, ESM entry, type declarations, and a style export. Once published to npm, Vue 3 + TypeScript host projects can install it directly:

```bash
npm install vue-wbs-gantt
```

The package ships an ESM entry (`type: module`) for modern build tools such as Vite, webpack 5 / Vue CLI 5, and Rollup. Vue 3.5 is a peer dependency provided by the host.

Import the component stylesheet once from the host entry:

```ts
import 'vue-wbs-gantt/style.css'
```

Before publishing, or for offline use, run `npm pack` in this repository to create a `.tgz`, then run `npm install ./vue-wbs-gantt-0.1.0.tgz` in the host project.

### Source Integration Steps

1. Make sure the runtime dependencies are available in the host project:

```bash
npm install vue @lucide/vue html-to-image
```

2. Copy the following files into the host project's `src` directory, preserving their relative paths:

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

`src/App.vue` and `src/data/demo.ts` are only the demo shell and demo data. They are not required for real business integration.
`styles/demo.css` and `styles/main.css` only serve the repository demo; copy `styles/component.css` for real business integration.

3. Import the component stylesheet once from the host entry file, for example:

```ts
import './styles/component.css' // adjust the path to match the host entry file
```

4. Mount the component on a page and pass in the data. The example below uses npm package imports; for source integration, change the first two import lines to `./components/VueWbsGantt.vue` and `./types/gantt`:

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

For a detailed walkthrough, see the [Integration Guide](docs/integration.en.md).

### Styling and Layout Requirements

- The component root `.gantt-component` uses `flex: 1 1 auto` to fill the remaining space. Its container must have a definite height and a vertical flex layout, or the component may not expand.
- `styles/component.css` (exported as `vue-wbs-gantt/style.css` in the npm package) contains only rules scoped to the component and its overlays. It does not override the host's `html`, `body`, `#app`, or global button styles. `styles/main.css` and `styles/demo.css` are used only by the repository demo.
- The component has no dependency on Pinia, Vue Router, or any specific request library. The host manages state, APIs, and routing.

### Props and Events

| Name                   | Type                       | Description                                                                                               |
| ---------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `v-model:tasks`        | `Task[]`                   | Flat task array; hierarchy is expressed through `parentId`                                                |
| `v-model:dependencies` | `Dependency[]`             | Dependencies supporting `SS / SF / FS / FF`                                                               |
| `v-model:resources`    | `Resource[]`               | Project members and their available capacity                                                              |
| `v-model:locale`       | `'zh-CN' \| 'en-US'`       | Interface language, default `zh-CN`; the toolbar language button emits locale updates                     |
| `readonly`             | `boolean`                  | Read-only mode; disables task, dependency, and hierarchy edits while keeping browsing, search, and export |
| `@update:locale`       | `(locale) => void`         | Emitted when the user switches language inside the component                                              |
| `@notify`              | `(message, tone?) => void` | Operation result notifications                                                                            |

The component does not translate business data such as task names, resource names, or notes automatically; only interface text, date formats, and built-in enum labels change with `locale`. The repository demo shell additionally localizes the sample dataset in `src/data/demo.ts`. In a real application, the host provides business data through its own internationalization approach.

The component exposes three methods:

```ts
const ganttRef = ref<InstanceType<typeof VueWbsGantt>>()
ganttRef.value?.expandAll()
ganttRef.value?.zoomToFit()
ganttRef.value?.scrollToToday()
```

### Backend Integration

The demo project writes the three models to `localStorage` in `src/App.vue`. To connect a real system, replace that logic with API calls:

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

The host application should load project context, permissions, and field dictionaries. `readonly` can be bound to whether the current user is the project owner. In production, validate permissions for task edits, deletions, publishing, and dependency changes on the server; do not rely solely on disabled frontend controls.

### Build and Release

`npm run build:lib` uses Vite library mode with `src/index.lib.ts` as the build entry (it imports the component stylesheet and re-exports `src/index.ts`) to emit the ESM component and standalone stylesheet. `vue-tsc` uses `src/index.ts` as the declaration entry to emit type declarations; the declarations do not reference stylesheets outside the package:

```text
dist/
  index.js        # ESM component entry
  index.d.ts      # TypeScript entry
  style.css       # component and overlay styles
  components/     # Vue component declarations
  types/          # domain type declarations
  utils/          # utility declarations
```

`package.json` configures `exports`, `types`, `style`, `files`, `sideEffects`, `peerDependencies`, and `publishConfig`. The tarball produced by `npm pack` contains `dist/`, `docs/`, the bilingual README/CHANGELOG/CONTRIBUTING/SECURITY/CODE_OF_CONDUCT files, `LICENSE`, and `THIRD_PARTY_NOTICES.md`. `npm run check:package` automatically verifies the file allowlist so demo code, source files, tests, and CI configuration are not published by accident.

Configure an npm token and run `npm publish` to release. `prepublishOnly` runs `npm run verify`, which performs formatting checks, linting, type checking, coverage tests, demo and library builds, package content checks, end-to-end tests, and a dependency audit against the official npm registry; any failure aborts publication. You can rehearse the full release flow first with `npm publish --dry-run`.

## Data Model

See `src/types/gantt.ts` for the complete type definitions.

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

Dates use the local calendar format `YYYY-MM-DD` to avoid timezone shifts from `new Date('YYYY-MM-DD')`. Parent dates, duration, progress, workload, and cost are rolled up automatically from child tasks.

## Usage

- Double-click a task row on the left or a task bar on the right to open task properties.
- Drag the body of a task bar to move its planned period; drag the left or right edge to change the start or end date.
- With a leaf task selected, drag the round handle at the right end of its bar onto another task to create an `FS` dependency. Other dependency types can be changed under "Predecessors" in the properties dialog.
- Right-click a task to open the insert, delete, properties, and publish menu.
- When filtering or searching, the component keeps the ancestor path of matching tasks.
- JSON import accepts a complete `{ tasks, dependencies, resources }` package or a `Task[]` array alone.

## Project Structure

```text
src/
  index.ts                     # npm package entry
  components/
    VueWbsGantt.vue            # Main Gantt component
    TaskPropertiesDialog.vue   # Multi-tab task properties dialog
    WorkloadDialog.vue         # Resource workload statistics
  data/demo.ts                 # Demo project data
  styles/
    component.css              # Distributable component and overlay styles
    demo.css                   # Demo shell and global resets
    main.css                   # Demo stylesheet aggregator
  types/gantt.ts               # Domain types
  utils/
    date.ts                    # Working-day and date utilities
    tree.ts                    # WBS tree building, rollups, and reflow
    criticalPath.ts            # Critical path and cycle detection
tests/
  *.test.ts                    # Vitest unit tests
  e2e/gantt.spec.ts            # Playwright interaction tests
```

## License and Provenance

- This project is licensed under the [MIT License](LICENSE).
- Icons come from `@lucide/vue`, licensed under ISC, with portions derived from Feather under MIT.
- PNG export uses `html-to-image`, licensed under MIT.
- Component code, styles, demo data, and tests were implemented from scratch. No ExtJS/Bryntum runtime code, commercial library source, or icon assets from the original system were copied.
- Full third-party license texts are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Sponsorship

This open-source project is maintained independently. Ongoing feature development, compatibility testing, and documentation rely on sponsorship. If it helps you, you can scan the code below to support continued maintenance.

<img src="docs/sponsor-qr.jpg" alt="Qingfanghao's sponsorship QR code" width="320" />

Sponsorship is voluntary and does not constitute custom development, technical support, or a delivery commitment. You can also support the project by starring it, sharing it, or reporting issues.

## Contributing

Read [CONTRIBUTING.en.md](CONTRIBUTING.en.md), [CODE_OF_CONDUCT.en.md](CODE_OF_CONDUCT.en.md), [SECURITY.en.md](SECURITY.en.md), and [CHANGELOG.en.md](CHANGELOG.en.md).
