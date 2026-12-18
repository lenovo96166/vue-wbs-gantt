# Project Management Model, Metrics, and Formulas

[简体中文](project-management-model.md) | [English](project-management-model.en.md)

This document lists the project management concepts, metric definitions, calculation formulas, thresholds, and current boundaries implemented by the component. Formulas follow `src/utils/date.ts`, `src/utils/tree.ts`, `src/utils/criticalPath.ts`, `src/components/WorkloadDialog.vue`, and `src/App.vue`. Back to [Documentation Home](README.en.md).

## Concept Inventory

| Area                                | Concepts                                                                                                   | Fields or implementation                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Work breakdown                      | WBS, task, parent task, child task, summary task, leaf task, phase, milestone                              | `Task`, `parentId`, `order`, `wbsCode`, `isPhase`, `isMilestone`                                           |
| Task classification                 | Task type, project phase, priority, reviewer                                                               | `type`, `phase`, `priority`, `reviewerId`                                                                  |
| Schedule and progress               | Planned start/end dates, duration, actual start/end dates, percent complete, task state, publication state | `startDate`, `endDate`, `duration`, `actualStartDate`, `actualEndDate`, `percentDone`, `state`, `pubstate` |
| Dependencies and network scheduling | Predecessors, FS/SS/FF/SF dependencies, circular dependencies, dependency violations, critical path        | `Dependency.from/to/type`, `calculateCriticalPath`, `wouldCreateCycle`                                     |
| Resources and workload              | Project members, roles, available capacity, assignments, task owners, planned workload, actual workload    | `Resource.capacity`, `Assignment.units/isLeader`, `workload`, `realWorkload`                               |
| Cost                                | Task cost, rolled-up cost                                                                                  | `cost`                                                                                                     |
| Deliverables and quality            | Work products, task attachments, review targets, evaluation targets, estimation assumptions                | `products`, `attachments`, `reviewTargets`, `qaTargets`, `description`                                     |
| Permissions and integration         | Read-only mode, project dataset, two-way binding                                                           | `readonly`, `ProjectDataset`, `v-model:tasks/dependencies/resources`                                       |

## Dates and Duration

- Dates use the local calendar format `YYYY-MM-DD` without timezone information.
- `daysBetween(a, b)` returns the number of calendar days between two dates.
- `inclusiveDays(a, b)` returns the number of calendar days including both endpoints, with a minimum of 1.
- `duration` uses a working-day basis: it counts Monday through Friday between the start and end dates.
- Working-day calculations exclude only Saturday and Sunday; there are no public holidays, adjusted workdays, or project calendars.
- Dragging a task bar, dragging either edge, or changing dates in the properties dialog recalculates the leaf task's `duration`.
- The timeline range covers every task and today, with 10 days of leading space and 16 days of trailing space.

```text
daysBetween(a, b) = round((b - a) / 86400000)
inclusiveDays(a, b) = max(1, daysBetween(a, b) + 1)
duration = businessDaysInclusive(startDate, endDate)
```

## WBS and Summary Tasks

- Root tasks use WBS codes `1`, `2`, `3`; child tasks use `parentWBS.siblingIndex`, such as `1.1` and `1.2`.
- On normalization, `order` follows a depth-first pre-order traversal of the WBS tree and is renumbered `1..N`.
- A task with children is a summary task; a task without children is a leaf task, and resource assignments are stored directly only on leaf tasks.
- After every task change, order save, or JSON import, summary tasks recalculate dates, duration, progress, workload, cost, actual dates, and task state from their direct children.
- A summary task's `duration` is the number of working days between the summary start and end dates, not the sum of child durations.
- Summary progress is weighted by direct child duration rather than a simple arithmetic average.

```text
startDate      = min(child.startDate)
endDate        = max(child.endDate)
duration       = businessDaysInclusive(startDate, endDate)
percentDone    = round( Σ(child.percentDone × max(1, child.duration))
                        / max(1, Σ max(1, child.duration)) )
workload       = round2(Σ child.workload)
realWorkload   = round2(Σ child.realWorkload)
cost           = round2(Σ child.cost)
actualStartDate = min(non-empty child.actualStartDate)
actualEndDate   = max(non-empty child.actualEndDate)
state          = 1 only when every direct child has state = 1 and percentDone >= 100; otherwise 0
```

## Progress and Task State

- A leaf task's `percentDone` ranges from 0 to 100 and is entered in the properties dialog.
- A leaf task's `state` is selected by the user: 0 means open and 1 means completed. The component does not derive leaf task state from `percentDone`, dates, or workload; demo data uses `percentDone >= 100` only when generating initial values.
- Summary progress is weighted by direct child duration and rounded to an integer percentage.
- The project overview calculates overall progress from all leaf tasks weighted by duration, returning 0 when there are no leaf tasks.
- The progress filter keeps only tasks with `percentDone < 30` and automatically keeps the ancestor path of matching tasks.
- Search matches task names or WBS codes case-insensitively and also keeps ancestor paths.

```text
summary.percentDone = round( Σ(direct child.percentDone × max(1, direct child.duration))
                             / max(1, Σ max(1, direct child.duration)) )

projectProgress = round( Σ(leaf.percentDone × max(1, leaf.duration))
                         / max(1, Σ max(1, leaf.duration)) )
```

## Dependencies and Violation Checks

| Type | Meaning          | Violation condition (calendar dates)  |
| ---- | ---------------- | ------------------------------------- |
| FS   | Finish-to-Start  | `to.startDate < from.endDate + 1 day` |
| SS   | Start-to-Start   | `to.startDate < from.startDate`       |
| FF   | Finish-to-Finish | `to.endDate < from.endDate`           |
| SF   | Start-to-Finish  | `to.endDate < from.startDate`         |

- Violation checks use calendar dates and only add a violation style to dependency lines; they do not reschedule tasks or block saving.
- FS requires the successor to start no earlier than the day after the predecessor finishes; the check does not skip weekends.
- There are no lag or lead fields and no task constraint types.
- At most one dependency is kept between the same ordered pair of tasks; duplicate creation is rejected.
- Creating a dependency by dragging checks for circular dependencies. The properties dialog prevents selecting the task itself, its ancestors, its descendants, or a task already used as a predecessor.

## Critical Path Calculation

The critical path includes only leaf tasks and dependencies whose endpoints are both leaf tasks. Let task `i` have duration `D_i = max(1, duration_i)`, with `ES` for earliest start, `EF` for earliest finish, `LS` for latest start, `LF` for latest finish, and `TF` for total float.

```text
Initialization: ES_i = 0, EF_i = D_i
Project finish: T = max(EF_i)
Backward initialization: LF_i = T, LS_i = LF_i - D_i
Total float: TF_i = LS_i - ES_i
Critical task test: abs(LS_i - ES_i) < 0.001
```

| Dependency type | Forward constraint   | Backward constraint  |
| --------------- | -------------------- | -------------------- |
| FS              | `ES_j >= EF_i`       | `LF_i <= LS_j`       |
| SS              | `ES_j >= ES_i`       | `LF_i <= LS_j + D_i` |
| FF              | `ES_j >= EF_i - D_j` | `LF_i <= LF_j`       |
| SF              | `ES_j >= ES_i - D_j` | `LF_i <= LF_j + D_i` |

- After the forward pass, update `EF_j = ES_j + D_j`; after the backward pass, update `LS_i = LF_i - D_i`.
- All ancestors of critical tasks are added to the highlight set; the status bar count of critical tasks includes only critical leaf tasks.
- The critical path uses only task duration and dependency structure, not planned dates, actual dates, weekends, or resource constraints.

## Resource Workload and Load

- `Resource.capacity` and `Assignment.units` are both expressed in person-hours in the UI.
- A leaf task's planned workload equals the sum of its resource assignments; saving the properties dialog overwrites `workload` with that sum.
- Summary task planned workload, actual workload, and cost roll up from direct children level by level.
- A member's planned hours are summed directly from that member's assignments on all leaf tasks.
- Member load is planned hours divided by available capacity; when capacity is 0, load is recorded as 0.
- Load above 85% and up to 100% uses a warning style; load above 100% counts as an overloaded member.
- Total planned workload is the sum of planned hours across all members.
- Actual workload `realWorkload` is entered by the user and summed on summary tasks; it is not derived from percent complete.
- Cost `cost` is entered by the user and summed on summary tasks. Demo data generates fictional values with `cost = workload × 180`; the component itself has no rate, currency, or billing model.

```text
leaf.workload = round2(Σ assignment.units)
memberHours_r = Σ(assignment.units for that member across all leaf tasks)
load_r        = capacity_r > 0 ? round(memberHours_r / capacity_r × 100) : 0
overloadedCount = count(load_r > 100)
totalPlannedHours = Σ memberHours_r
```

The host must keep resource data consistent: `workload` in the task list should match the total of `assignments`; the workload dialog always calculates member hours from `assignments`. There is currently no time-phased resource histogram, resource leveling, or automatic allocation.

## Publication State and Read-Only Mode

- `pubstate = 0` means unpublished; `pubstate = 1` means published.
- Published tasks cannot be rescheduled by dragging, linked, deleted, indented, or outdented; the properties dialog can still be opened.
- Summary task publication state does not roll up automatically.
- `readonly` is a host-provided permission switch. It disables all edit entry points while preserving browsing, search, filtering, skins, expand/collapse, and PNG export.
- Disabling controls on the frontend is only an interaction safeguard. Production systems must validate task edits, deletions, publishing, and dependency changes on the server.

## Project Overview Metrics

| Metric               | Calculation                                                                          |
| -------------------- | ------------------------------------------------------------------------------------ |
| Total tasks          | `tasks.length`, including summary and leaf tasks                                     |
| Completed leaf tasks | `count(leaf.state === 1) / count(leaf tasks)`                                        |
| Overall progress     | Leaf task percent complete weighted by `max(1, duration)`, rounded to an integer     |
| Planned workload     | `Σ(leaf.assignments.units)`, displayed in the header as an integer person-hour value |
| Project members      | `resources.length`                                                                   |
| Critical task count  | Number of leaf tasks in the critical path set                                        |

## Metrics Not Implemented

- Earned value management: no PV, EV, AC, SV, CV, SPI, CPI, EAC, or related metrics.
- Baseline management: no planned baseline vs actual variance calculation; actual dates and actual workload are raw records only.
- Float display: the component uses `LS - ES` internally to identify critical tasks, but does not display total float, free float, or float details.
- Holiday calendars, dependency lag/lead, and task constraint types.
- Time-phased resource distribution, resource leveling, resource calendars, and skill matching.
- Cost rates, budgets, cost variance, and cash-flow forecasts.

## Code Mapping

| File                                      | Responsibility                                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/types/gantt.ts`                      | Domain types, task/dependency/resource fields, task type, phase, and priority dictionaries     |
| `src/utils/date.ts`                       | Date parsing, calendar days, working days, date arithmetic, and formatting                     |
| `src/utils/tree.ts`                       | WBS tree, summary task calculations, renumbering, and branch deletion                          |
| `src/utils/criticalPath.ts`               | Critical path calculation and circular dependency detection                                    |
| `src/components/VueWbsGantt.vue`          | Task editing, dependency creation, dependency violation marking, timeline range, and filtering |
| `src/components/TaskPropertiesDialog.vue` | Task property editing, predecessors, workload, and cost inputs                                 |
| `src/components/WorkloadDialog.vue`       | Member workload, load percentage, warning, and overload statistics                             |
| `src/App.vue`                             | Demo header project overview metrics, read-only mode, and local persistence                    |
| `src/data/demo.ts`                        | Fictional demo data and demo cost rule                                                         |
