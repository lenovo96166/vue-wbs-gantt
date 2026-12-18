# Contributing

[简体中文](CONTRIBUTING.md) | [English](CONTRIBUTING.en.md)

Thank you for contributing to Vue WBS Gantt.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.en.md). Report security issues privately according to the [Security Policy](SECURITY.en.md).

## Development Workflow

1. Use Node.js 22.12+ and npm 10+.
2. Run `npm install`.
3. Run `npm run dev` to start the demo environment.
4. After making changes, run the full release gate:

   ```bash
   npm run verify
   ```

   This runs formatting checks, linting, type checking, unit tests with coverage, demo and library builds, package content checks, end-to-end tests, and a dependency audit against the official registry. Individual scripts can also be run separately.

5. When opening a pull request, describe the goal of the change, the user-visible behavior, and the test results, and complete the PR template.

## Code Conventions

- Use Vue 3 `<script setup lang="ts">` and strict TypeScript.
- Keep dates in the local calendar format `YYYY-MM-DD` and reuse `src/utils/date.ts`.
- Put tree structure, rollup, and critical-path algorithms in `src/utils/` instead of display templates.
- Add Playwright tests for new interactions and Vitest tests for algorithm changes.
- Run `npm run test:coverage` after changing utilities; coverage must stay above the thresholds in `vite.config.ts`.
- Put distributable component styles in `src/styles/component.css` and demo-only styles in `src/styles/demo.css`. Do not add global tag selectors to `component.css`.
- Keep the high information density of an enterprise workbench. Do not turn functional areas into marketing cards or decorative content.
- Never hard-code backend URLs inside the component. Adapt data requests through `v-model` and the host application.

## Open-Source Boundaries

- Do not commit commercial component source, license files, fonts, icons, or screenshots of unknown origin.
- Do not copy company names, project data, user information, or internal API addresses from the original business system.
- New dependencies must use an OSI-approved open-source license and be reflected in `THIRD_PARTY_NOTICES.md` and the README provenance section.
- Default demo data must be fictional.
- Before release, keep `CHANGELOG.md`, the package version, and the Git tag in sync, and verify that `npm pack --dry-run` contains only intended files.

## Reporting Issues

When reporting a bug, include:

- Browser and version.
- Desktop or mobile viewport size.
- Steps to reproduce.
- Expected and actual behavior.
- Whether read-only mode is enabled.
