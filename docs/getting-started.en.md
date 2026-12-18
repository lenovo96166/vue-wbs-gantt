# Getting Started and Demo

[简体中文](getting-started.md) | [English](getting-started.en.md)

This guide explains how to run Vue WBS Gantt locally, use the built-in demo, and run builds and tests. Back to [Documentation Home](README.en.md).

## Requirements

- Node.js 22.12 or later
- npm 10 or later
- A locally installed Chrome for end-to-end tests by default; CI uses Playwright Chromium, and `PLAYWRIGHT_CHANNEL` can select another browser channel

## Run Locally

From the project root:

```powershell
cd vue-wbs-gantt
npm install
npm run dev
```

Open `http://127.0.0.1:4173` in a browser. The development server listens on `127.0.0.1:4173` by default; see `vite.config.ts`.

## Available Scripts

| Command                 | Purpose                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run dev`           | Start the Vite development server at `http://127.0.0.1:4173` by default                                  |
| `npm run build`         | Build the demo (`dist-demo/`) and the npm library (`dist/`)                                              |
| `npm run build:demo`    | Build only the demo into `dist-demo/`                                                                    |
| `npm run build:lib`     | Build only the library, stylesheet, and type declarations into `dist/`                                   |
| `npm run preview`       | Preview the demo production build in `dist-demo/`                                                        |
| `npm run typecheck`     | Run `vue-tsc --noEmit` type checking                                                                     |
| `npm run lint`          | Run ESLint                                                                                               |
| `npm run format`        | Format the repository with Prettier                                                                      |
| `npm run format:check`  | Check formatting with Prettier                                                                           |
| `npm test`              | Run Vitest unit tests; only `tests/**/*.test.ts` is collected                                            |
| `npm run test:watch`    | Run unit tests in watch mode                                                                             |
| `npm run test:coverage` | Run unit tests with coverage thresholds for `src/utils`                                                  |
| `npm run test:e2e`      | Run Playwright end-to-end tests using local Chrome                                                       |
| `npm run audit`         | Audit dependencies against the official npm registry                                                     |
| `npm run check:package` | Verify required and forbidden files in `npm pack` output (requires a build first)                        |
| `npm run verify`        | Run format, lint, type, coverage, build, package check, e2e, and audit gates in order                    |
| `npm run audit:visual`  | Optional: generate desktop and mobile visual audit screenshots in `artifacts/` while the dev server runs |

`npm run preview` also uses port `4173` by default. If the development server is still running, stop it or specify another port explicitly:

```powershell
npx vite preview --port 4174
```

## Local Demo

The repository includes a fully interactive local demo. No backend needs to be started.

- The demo shell lives in `src/App.vue` and provides the project summary at the top, an owner/read-only mode switch, and "Reset Demo".
- Demo data lives in `src/data/demo.ts` and contains 27 fictional tasks, 8 resources, and 20 dependencies.
- The top "中 / EN" switch updates both the interface and demo data. Tasks, resource names and roles, work products, review targets, and evaluation targets are localized while custom edits are preserved.
- The task, dependency, and resource models are saved to browser `localStorage` under the key `vue-wbs-gantt:demo:v1`.
- On first load, when stored data is missing, or when parsing fails, the initial demo data is loaded automatically.
- Clicking "Reset Demo" at the top and confirming restores the initial demo data.
- The demo shell only handles demo data and persistence. Search, filtering, skins, JSON import, PNG export, and task property editing are implemented inside the Gantt component.

The repository includes `.github/workflows/pages.yml`. After pushing to `main` and selecting GitHub Actions under Settings → Pages, GitHub automatically builds and deploys `dist-demo/`. Until Pages is enabled, run the local demo directly.

![Vue WBS Gantt desktop preview](preview.png)

## Try It in the Demo

1. Double-click a task row on the left or a task bar on the right to open the properties dialog, switch through the 8 tabs, and save.
2. Drag the body of a task bar to adjust its planned period, or drag its left or right edge to change the start or end date.
3. With a leaf task selected, drag the round handle at the right end of its bar onto another task to create an `FS` dependency.
4. Right-click a task to open the insert, delete, properties, and publish menu.
5. Use the toolbar to search tasks, filter out tasks below 30% progress, switch skins, import JSON, or export PNG.
6. Switch to read-only mode at the top and confirm that editing controls are disabled while browsing, search, and export remain available.
7. Click "中 / EN" at the top or the language button in the Gantt toolbar to switch the interface language; the choice persists after a reload.

See the project [README](../README.en.md) for the complete feature list and usage details.

## Verification Commands

Before submitting changes, run the full release gate:

```powershell
npm run verify
```

This command runs the following checks in order; each can also be run separately:

```powershell
npm run format:check
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run check:package
npm run test:e2e
npm run audit
```

Unit tests cover date utilities and bilingual formatting, interface messages, WBS tree rollups and reflow, and critical path and cycle detection, with minimum coverage thresholds. End-to-end tests cover creating and deleting tasks, saving properties, rescheduling by drag, creating dependencies from an endpoint handle, read-only mode, the mobile task drawer, and Chinese/English switching.
