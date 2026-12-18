# 更新日志

[简体中文](CHANGELOG.md) | [English](CHANGELOG.en.md)

本项目的所有重要变更都记录在此文件。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布]

### 新增

- 初始开源发布准备：Vue 3 WBS 甘特图组件、完整 Demo、中英文文档、npm 库构建入口和 CI。
- 发布包内容校验脚本、`npm run verify` 全量门禁和官方 npm 源依赖审计。
- 双语 README、CHANGELOG、CONTRIBUTING、SECURITY、CODE_OF_CONDUCT 与 `docs/` 纳入 npm 发布包。
- 中英双语“项目管理口径与指标公式”文档，记录概念清单、计算公式、阈值和未实现边界。
- 界面中英文切换：`locale` / `v-model:locale`、工具栏语言按钮、文档语言标签、日期与枚举值本地化，以及 Demo 的语言持久化。

### 修复

- 拆分库构建入口与类型声明入口，移除 `dist/index.d.ts` 中指向包外样式文件的引用。

## [0.1.0] - 2026-12-18

### 新增

- WBS 任务树表、月/日时间轴、任务条、阶段条、里程碑和依赖连线。
- 任务拖动改期、两端调整日期、拖动末端圆点创建 FS 依赖。
- 任务增删、升降级、WBS 重排、发布状态、右键菜单和 8 标签任务属性弹窗。
- 资源分配、计划/实际工作量、超负荷统计、`SS/SF/FS/FF` 前置依赖、循环依赖检测和关键路径。
- 进度过滤、任务搜索、今日定位、缩放适配、三套主题、JSON 导入、PNG 导出和只读模式。
- 桌面分栏与手机时间轴优先、任务抽屉布局。
- 中英双语文档、示例数据、单元测试、Playwright 端到端测试和组件库构建。
