# 项目管理口径与指标公式

[简体中文](project-management-model.md) | [English](project-management-model.en.md)

本文列出组件实际实现的项目管理概念、指标定义、计算公式、阈值和当前边界。公式以 `src/utils/date.ts`、`src/utils/tree.ts`、`src/utils/criticalPath.ts`、`src/components/WorkloadDialog.vue` 和 `src/App.vue` 的代码为准。返回 [文档首页](README.md)。

## 概念清单

| 领域           | 涉及概念                                                                   | 对应字段或实现                                                                                             |
| -------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 工作分解       | WBS、任务、父任务、子任务、汇总任务、叶子任务、阶段、里程碑                | `Task`、`parentId`、`order`、`wbsCode`、`isPhase`、`isMilestone`                                           |
| 任务分类       | 任务类型、项目阶段、优先级、评审人                                         | `type`、`phase`、`priority`、`reviewerId`                                                                  |
| 计划与进度     | 计划开始/结束日期、工期、实际开始/结束日期、完成百分比、任务状态、发布状态 | `startDate`、`endDate`、`duration`、`actualStartDate`、`actualEndDate`、`percentDone`、`state`、`pubstate` |
| 依赖与网络计划 | 前置任务、FS/SS/FF/SF 依赖、循环依赖、依赖冲突、关键路径                   | `Dependency.from/to/type`、`calculateCriticalPath`、`wouldCreateCycle`                                     |
| 资源与工作量   | 项目成员、角色、可用容量、任务分配、任务负责人、计划工作量、实际工作量     | `Resource.capacity`、`Assignment.units/isLeader`、`workload`、`realWorkload`                               |
| 成本           | 任务成本、汇总成本                                                         | `cost`                                                                                                     |
| 交付与质量     | 工作产品、任务附件、评审对象、评价对象、估计假设                           | `products`、`attachments`、`reviewTargets`、`qaTargets`、`description`                                     |
| 权限与集成     | 只读模式、项目数据集、双向绑定                                             | `readonly`、`ProjectDataset`、`v-model:tasks/dependencies/resources`                                       |

## 日期与工期

- 日期统一使用本地日历格式 `YYYY-MM-DD`，不携带时区信息。
- `daysBetween(a, b)` 计算两个日期相差的自然日天数。
- `inclusiveDays(a, b)` 计算包含首尾日期的自然日天数，最小为 1。
- `duration` 使用工作日口径：统计开始日期到结束日期之间周一至周五的天数。
- 工作日计算只排除周六和周日，没有法定节假日、调休工作日或项目日历。
- 拖动任务条、拖动起止边缘或在属性弹窗修改日期后，叶子任务的 `duration` 自动重算。
- 时间轴显示范围会覆盖全部任务和今天，并在左侧预留 10 天、右侧预留 16 天。

```text
daysBetween(a, b) = round((b - a) / 86400000)
inclusiveDays(a, b) = max(1, daysBetween(a, b) + 1)
duration = businessDaysInclusive(startDate, endDate)
```

## WBS 与汇总任务

- 根任务的 WBS 编号为 `1`、`2`、`3`，子任务编号为 `父WBS编号.同级序号`，例如 `1.1`、`1.2`。
- `order` 在规范化时按 WBS 树的深度优先先序遍历重新编号为 `1..N`。
- 有子任务的任务视为汇总任务；没有子任务的任务视为叶子任务，资源分配只直接记录在叶子任务上。
- 每次任务变更、保存顺序或导入 JSON 后，汇总任务都会按直接子任务重新计算日期、工期、进度、工作量、成本、实际日期和任务状态。
- 汇总任务的 `duration` 是汇总开始到汇总结束之间包含的工作日天数，不是子任务工期之和。
- 汇总任务的进度按直接子任务的工期加权，而不是简单算术平均。

```text
startDate      = min(child.startDate)
endDate        = max(child.endDate)
duration       = businessDaysInclusive(startDate, endDate)
percentDone    = round( Σ(child.percentDone × max(1, child.duration))
                        / max(1, Σ max(1, child.duration)) )
workload       = round2(Σ child.workload)
realWorkload   = round2(Σ child.realWorkload)
cost           = round2(Σ child.cost)
actualStartDate = min(非空 child.actualStartDate)
actualEndDate   = max(非空 child.actualEndDate)
state          = 1 当且仅当所有直接子任务 state = 1 且 percentDone >= 100，否则为 0
```

## 进度与任务状态

- 叶子任务的 `percentDone` 取值范围为 0 到 100，由用户在属性弹窗中填写。
- 叶子任务的 `state` 由用户选择：0 表示未完成，1 表示已完成。组件不会根据 `percentDone`、日期或工作量自动推导叶子任务状态；演示数据初始化时使用 `percentDone >= 100` 生成初始状态。
- 汇总任务进度按直接子任务工期加权，结果四舍五入为整数百分比。
- 项目概览的整体进度按全部叶子任务工期加权，没有叶子任务时为 0。
- 进度过滤按钮只保留 `percentDone < 30` 的任务，并自动保留匹配任务的祖先路径。
- 搜索匹配任务名称或 WBS 编号，不区分大小写，同样自动保留祖先路径。

```text
summary.percentDone = round( Σ(直接子任务.percentDone × max(1, 直接子任务.duration))
                             / max(1, Σ max(1, 直接子任务.duration)) )

projectProgress = round( Σ(叶子任务.percentDone × max(1, 叶子任务.duration))
                         / max(1, Σ max(1, 叶子任务.duration)) )
```

## 依赖关系与冲突判断

| 类型 | 含义      | 冲突条件（日历日期）                 |
| ---- | --------- | ------------------------------------ |
| FS   | 完成-开始 | `to.startDate < from.endDate + 1 天` |
| SS   | 开始-开始 | `to.startDate < from.startDate`      |
| FF   | 完成-完成 | `to.endDate < from.endDate`          |
| SF   | 开始-完成 | `to.endDate < from.startDate`        |

- 冲突判断使用日历日期，只用于给依赖线添加冲突样式，不会自动调整日期或阻止保存。
- FS 要求后续任务不早于前置任务结束日期的下一天；该判断不跳过周末。
- 当前没有滞后量或提前量（lag/lead）字段，也没有任务约束类型。
- 同一对任务之间最多保留一条依赖关系，重复创建会被拒绝。
- 拖拽创建依赖时会检测循环依赖；属性弹窗禁止选择自身、祖先、后代和已作为前置任务的任务。

## 关键路径计算

关键路径只计算叶子任务，以及两端都是叶子任务的依赖。设任务 `i` 的工期为 `D_i = max(1, duration_i)`，`ES` 为最早开始、`EF` 为最早完成、`LS` 为最晚开始、`LF` 为最晚完成、`TF` 为总时差。

```text
初始化：ES_i = 0，EF_i = D_i
项目完成时间：T = max(EF_i)
反推初始化：LF_i = T，LS_i = LF_i - D_i
总时差：TF_i = LS_i - ES_i
关键任务判定：abs(LS_i - ES_i) < 0.001
```

| 依赖类型 | 正推约束             | 反推约束             |
| -------- | -------------------- | -------------------- |
| FS       | `ES_j >= EF_i`       | `LF_i <= LS_j`       |
| SS       | `ES_j >= ES_i`       | `LF_i <= LS_j + D_i` |
| FF       | `ES_j >= EF_i - D_j` | `LF_i <= LF_j`       |
| SF       | `ES_j >= ES_i - D_j` | `LF_i <= LF_j + D_i` |

- 正推后更新 `EF_j = ES_j + D_j`；反推后更新 `LS_i = LF_i - D_i`。
- 关键任务的所有祖先任务也会加入高亮集合；状态栏“关键任务 N 个”只统计关键叶子任务数量。
- 关键路径只使用任务工期和依赖结构，不使用计划日期、实际日期、周末日历或资源约束。

## 资源工作量与负荷

- `Resource.capacity` 和 `Assignment.units` 在界面中的单位都是人时。
- 叶子任务的计划工作量等于其资源分配合计，属性弹窗保存时会用分配合计覆盖 `workload`。
- 汇总任务的计划工作量、实际工作量和成本由直接子任务逐级汇总。
- 成员计划工作量由该成员在所有叶子任务上的资源分配直接汇总。
- 成员负荷率按计划工作量除以可用容量计算；容量为 0 时负荷率记为 0。
- 负荷率大于 85% 且不超过 100% 显示预警样式，大于 100% 记为超负荷成员。
- 计划总工作量是全部成员计划工作量之和。
- 实际工作量 `realWorkload` 由用户填写，汇总任务对子任务求和；不会根据完成百分比自动换算。
- 成本 `cost` 由用户填写并在汇总任务上求和；演示数据使用 `cost = workload × 180` 生成虚构数值，组件本身没有单价、币种或费率模型。

```text
leaf.workload = round2(Σ assignment.units)
memberHours_r = Σ(该成员在所有叶子任务上的 assignment.units)
load_r        = capacity_r > 0 ? round(memberHours_r / capacity_r × 100) : 0
overloadedCount = count(load_r > 100)
totalPlannedHours = Σ memberHours_r
```

资源数据需要由宿主保持字段一致：任务列表中的 `workload` 与 `assignments` 合计应一致；工作量弹窗始终从 `assignments` 计算成员工时。当前没有按日期展开的资源直方图、资源平衡或自动调配。

## 发布状态与只读

- `pubstate = 0` 表示未发布，`pubstate = 1` 表示已发布。
- 已发布任务禁止拖拽改期、创建依赖、删除、升级和降级；属性弹窗仍可打开。
- 汇总任务的发布状态不会自动向上汇总。
- `readonly` 是宿主传入的只读权限开关，禁用所有修改入口，保留浏览、搜索、筛选、换肤、展开和 PNG 导出。
- 前端禁用只用于交互控制，生产系统必须在服务端校验任务修改、删除、发布和依赖关系权限。

## 项目概览指标

| 指标           | 计算口径                                                       |
| -------------- | -------------------------------------------------------------- |
| 任务总数       | `tasks.length`，包含汇总任务和叶子任务                         |
| 已完成叶子任务 | `count(叶子任务.state === 1) / count(叶子任务)`                |
| 整体进度       | 叶子任务按 `max(1, duration)` 加权的完成百分比，四舍五入为整数 |
| 计划工作量     | `Σ(叶子任务.assignments.units)`，页头显示为整数人时            |
| 项目成员       | `resources.length`                                             |
| 关键任务数     | 关键路径集合中的叶子任务数量                                   |

## 尚未实现的指标

- 挣值管理：没有 PV、EV、AC、SV、CV、SPI、CPI、EAC 等指标。
- 基线管理：没有计划基线与实际偏差计算，实际日期和实际工作量只是原始记录。
- 浮动时间展示：内部用 `LS - ES` 判定关键任务，但没有展示总时差、自由时差或时差明细。
- 节假日日历、依赖 lag/lead、任务约束类型。
- 资源时间分布、资源平衡、资源日历和技能匹配。
- 成本费率、预算、成本偏差和现金流预测。

## 代码对应关系

| 文件                                      | 职责                                                     |
| ----------------------------------------- | -------------------------------------------------------- |
| `src/types/gantt.ts`                      | 领域类型、任务/依赖/资源字段、任务类型、阶段和优先级字典 |
| `src/utils/date.ts`                       | 日期解析、自然日、工作日、加减日期和格式化               |
| `src/utils/tree.ts`                       | WBS 树、汇总任务计算、重排和分支删除                     |
| `src/utils/criticalPath.ts`               | 关键路径计算和循环依赖检测                               |
| `src/components/VueWbsGantt.vue`          | 任务编辑、依赖创建、依赖冲突标记、时间轴范围和筛选       |
| `src/components/TaskPropertiesDialog.vue` | 任务属性编辑、前置任务、工作量和成本输入                 |
| `src/components/WorkloadDialog.vue`       | 成员工作量、负荷率、预警和超负荷统计                     |
| `src/App.vue`                             | 演示页头项目概览指标、只读模式和本地保存                 |
| `src/data/demo.ts`                        | 虚构演示数据和演示成本规则                               |
