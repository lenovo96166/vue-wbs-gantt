# Integration Guide

[简体中文](integration.md) | [English](integration.en.md)

This guide explains how to integrate Vue WBS Gantt into an existing Vue 3 + TypeScript project. Back to [Documentation Home](README.en.md).

## Integration Modes

The repository supports both npm package and source integration. The host project must use Vue 3 and TypeScript and be able to build `.vue` single-file components. The component does not depend on Pinia, Vue Router, or a specific request library, and it never calls a backend API directly.

### Option 1: npm Package (Recommended)

The repository configures Vite library mode, an ESM entry, type declarations, standalone styles, and `exports`. Once published to npm, install it directly:

```bash
npm install vue-wbs-gantt
```

The package ships an ESM entry only (`type: module`) for modern build tools such as Vite, webpack 5 / Vue CLI 5, and Rollup.

Import the component stylesheet once from the host entry. `vue` is a peer dependency provided by the host:

```ts
import 'vue-wbs-gantt/style.css'
```

Import the component and types from the package entry on a business page. See "Mount on a Business Page" below for a complete example.

The current release can already be packed into a local `.tgz`:

```bash
npm pack
```

Then install it in the host project:

```bash
npm install ./vue-wbs-gantt-0.1.0.tgz
```

### Option 2: Source Integration

If the host project already uses `vue`, make sure the following three runtime dependencies are available:

```bash
npm install vue @lucide/vue html-to-image
```

`@lucide/vue` provides UI icons under the ISC license, with Feather-derived icons under MIT. `html-to-image` powers PNG export under MIT. Full texts are in `THIRD_PARTY_NOTICES.md`.

#### Copy the Component Files

Copy the following files into the host project's `src` directory, preserving their relative paths:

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

File responsibilities:

| File                                  | Responsibility                                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `components/VueWbsGantt.vue`          | Main Gantt component: toolbar, WBS table, timeline, drag interactions, and dependencies         |
| `components/TaskPropertiesDialog.vue` | Eight-tab task properties dialog                                                                |
| `components/WorkloadDialog.vue`       | Resource assignment and workload statistics dialog                                              |
| `i18n.ts`                             | Chinese and English interface messages, interpolation, and domain enum display mappings         |
| `types/gantt.ts`                      | Domain types including `Task`, `Dependency`, `Resource`, and `ProjectDataset`                   |
| `utils/date.ts`                       | Local calendar date and working-day calculations                                                |
| `utils/tree.ts`                       | WBS tree building, rollups, filtering, and reflow                                               |
| `utils/criticalPath.ts`               | Critical path and circular dependency detection                                                 |
| `styles/component.css`                | Three skins, layout, and responsive styles for the component and overlays; no demo shell styles |

`src/App.vue`, `src/data/demo.ts`, `styles/demo.css`, and `styles/main.css` only serve the demo shell and are not required for real business integration.

#### Import the Styles

Import the component stylesheet once from the host entry file. Assuming the host entry is `src/main.ts` and the files were copied with their original structure:

```ts
import './styles/component.css'
```

Adjust the path to match the actual host entry file. If the host configures a path alias, `@/styles/component.css` also works once that alias is set up.

`component.css` scopes box sizing, typography, buttons, inputs, and focus styles to `.gantt-component`, `.context-menu`, and `.modal-backdrop`. It does not modify the host's global `html`, `body`, or `#app` styles. `main.css` is for the demo only and should not be copied into a host project.

With the npm package, no files need to be copied; just use `import 'vue-wbs-gantt/style.css'`.

## Mount on a Business Page

The component receives data through three `v-model` bindings. The example below places it inside a viewport-height vertical flex container:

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

npm package users can keep the imports above. For source integration, change the first two import lines to `./components/VueWbsGantt.vue` and `./types/gantt`. When the page sits inside an existing layout, replace `100vh` with the height constraint of the remaining layout area.

### Layout Requirements

- The component root `.gantt-component` uses `flex: 1 1 auto` to fill the remaining space.
- Its container must have a definite height and a vertical flex layout (`display: flex; flex-direction: column`), or the component may not expand.
- Parent elements in the container chain must preserve the available height. Avoid `height: auto` or `overflow` clipping in intermediate layers.

## Component API

### Props and Events

| Name                   | Type                       | Description                                                                                               |
| ---------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------- |
| `v-model:tasks`        | `Task[]`                   | Flat task array; hierarchy is expressed through `parentId`                                                |
| `v-model:dependencies` | `Dependency[]`             | Dependencies supporting `SS / SF / FS / FF`                                                               |
| `v-model:resources`    | `Resource[]`               | Project members and their available capacity                                                              |
| `v-model:locale`       | `'zh-CN' \| 'en-US'`       | Interface language, default `zh-CN`; the toolbar language button emits locale updates                     |
| `readonly`             | `boolean`                  | Read-only mode; disables task, dependency, and hierarchy edits while keeping browsing, search, and export |
| `@update:locale`       | `(locale) => void`         | Emitted when the user switches language inside the component                                              |
| `@notify`              | `(message, tone?) => void` | Operation result notifications; `tone` can be `info / success / warning / error`                          |

The three `v-model` bindings map to `defineModel` inside the component. User actions update the reactive arrays passed in by the host. The component never calls a backend API automatically.

`locale` supports `zh-CN` and `en-US`. The component toolbar includes a language button that emits `update:locale`; bind `v-model:locale` to keep the component and host interface in sync. The component does not translate business data such as task names, resource names, or notes automatically; only interface text, date formats, and built-in enum labels change with the locale. The repository demo shell additionally localizes demo data. A real application should provide business fields through its own internationalization approach.

### Exposed Methods

```ts
import { ref } from 'vue'
import VueWbsGantt from 'vue-wbs-gantt'

const ganttRef = ref<InstanceType<typeof VueWbsGantt>>()

ganttRef.value?.expandAll()
ganttRef.value?.zoomToFit()
ganttRef.value?.scrollToToday()
```

| Method            | Effect                                      |
| ----------------- | ------------------------------------------- |
| `expandAll()`     | Expand the task tree                        |
| `zoomToFit()`     | Zoom the timeline to fit the project period |
| `scrollToToday()` | Scroll the timeline to today                |

## Backend Integration

The host page should own three responsibilities: loading initial data, saving changes back to the backend, and setting `readonly` according to permissions.

### Loading Initial Data

Request the project plan when the page mounts and assign the results to `tasks`, `dependencies`, and `resources`. Date fields use the local calendar format `YYYY-MM-DD`; do not pass timezone-aware datetime strings. Tasks form a tree through `parentId`, and parent dates, duration, progress, and rollups are handled by `src/utils/tree.ts`.

See `src/types/gantt.ts` and the root [Data Model](../README.en.md#data-model) for complete field definitions. For date, rollup, progress, critical path, and workload formulas, see [Project Management Model, Metrics, and Formulas](project-management-model.en.md).

### Saving Changes

The demo project deep-watches the three models in `src/App.vue` and writes them to `localStorage`. A real project can replace that with API persistence. Add debouncing to avoid frequent requests while dragging task bars or adjusting workload:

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

The example only illustrates the data boundary. Project IDs, version numbers, authentication, retries, and conflict handling are intentionally left to the host system's API conventions. The component also supports JSON import; if the host exposes that entry point, validate and persist the complete dataset after import.

### Permissions and Read-Only Mode

- Bind `readonly` to whether the current user has project owner permission, or to whether the project is archived or locked.
- Read-only mode disables task, dependency, and hierarchy edits while keeping browsing, expanding, search, filtering, skins, and export.
- Disabling controls on the frontend is only an interaction safeguard. Production systems must validate task edits, deletions, publishing, and dependency changes on the server.
- Project context, permissions, dictionaries, and user information are provided by the host application. The component does not read global login state.

## Build, Pack, and Publish

The repository already includes the npm release structure:

1. `vite.lib.config.ts` uses Vite library mode with `src/index.lib.ts` as the build entry (it imports `src/styles/component.css` and re-exports `src/index.ts`) to emit `dist/index.js` and `dist/style.css`.
2. `src/index.ts` is a pure export entry for the default component, the named `VueWbsGantt` component, and all domain types; it contains no stylesheet import.
3. `tsconfig.lib.json` and `vue-tsc` use `src/index.ts` as the declaration entry to emit `dist/index.d.ts` plus component, type, and utility declarations. The declarations do not reference stylesheet paths outside the package.
4. `package.json` configures `exports`, `types`, `style`, `main`, `module`, `files`, `sideEffects`, `peerDependencies`, and `publishConfig`.

Verify local package contents:

```bash
npm run build
npm pack --dry-run
```

The tarball produced by `npm pack` contains `dist/`, `docs/`, the bilingual README/CHANGELOG/CONTRIBUTING/SECURITY/CODE_OF_CONDUCT files, `LICENSE`, and `THIRD_PARTY_NOTICES.md`. It excludes the source demo, unit tests, end-to-end tests, CI configuration, coverage reports, and dependency directories. `npm run check:package` validates this allowlist automatically.

The maintainer publishes to npm with `npm publish` after configuring an npm token. `prepublishOnly` runs `npm run verify` automatically (formatting, linting, types, coverage, builds, package content checks, end-to-end tests, and a dependency audit against the official registry), and any failure aborts publication. You can rehearse with `npm publish --dry-run` first. Before publishing, keep the version number, `CHANGELOG.md`, and the Git tag in sync.
