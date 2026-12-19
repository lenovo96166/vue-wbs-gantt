# Changelog

[简体中文](CHANGELOG.md) | [English](CHANGELOG.en.md)

All notable changes to this project are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versioning follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Initial open-source release preparation: Vue 3 WBS Gantt component, complete demo, bilingual documentation, npm library build entry, and CI.
- Package content verification script, the full `npm run verify` release gate, and dependency audits against the official npm registry.
- Bilingual README, CHANGELOG, CONTRIBUTING, SECURITY, and CODE_OF_CONDUCT files plus `docs/` in the npm tarball.
- Bilingual "Project Management Model, Metrics, and Formulas" documentation covering concepts, formulas, thresholds, and current boundaries.
- Chinese and English interface switching: `locale` / `v-model:locale`, toolbar language button, localized documentation labels, dates, and domain enum labels, plus persisted demo language selection.
- Bilingual demo data switching: tasks, resource names and roles, work products, review targets, and evaluation targets update with the locale while custom edits are preserved.
- Added sponsorship sections and the `docs/sponsor-qr.jpg` support QR code to the Chinese and English documentation.

### Fixed

- Split the library build entry from the declaration entry and removed references to stylesheets outside the package from `dist/index.d.ts`.

## [0.1.0] - 2026-12-18

### Added

- WBS task tree table, month/day timeline, task bars, phase bars, milestones, and dependency lines.
- Drag-to-reschedule, edge dragging for start/end dates, and endpoint-handle FS dependency creation.
- Task creation and deletion, indent/outdent, WBS reflow, publication state, context menu, and an eight-tab task properties dialog.
- Resource assignments, planned/actual workload, overallocation statistics, `SS/SF/FS/FF` predecessors, circular dependency detection, and critical path.
- Progress filtering, task search, jump to today, zoom to fit, three skins, JSON import, PNG export, and read-only mode.
- Desktop split layout and timeline-first mobile layout with a task drawer.
- Bilingual documentation, demo data, unit tests, Playwright end-to-end tests, and component library build.
