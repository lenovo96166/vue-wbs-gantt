# 快速开始与演示

[简体中文](getting-started.md) | [English](getting-started.en.md)

本文说明如何在本地运行 Vue WBS Gantt、如何使用内置 Demo，以及如何执行构建和测试。返回 [文档首页](README.md)。

## 环境要求

- Node.js 22.12 或更高版本
- npm 10 或更高版本
- 端到端测试默认使用本机已安装的 Chrome；CI 使用 Playwright Chromium，可通过 `PLAYWRIGHT_CHANNEL` 指定其他浏览器通道

## 本地运行

在项目根目录执行：

```powershell
cd vue-wbs-gantt
npm install
npm run dev
```

浏览器打开 `http://127.0.0.1:4173`。开发服务默认监听 `127.0.0.1:4173`，配置见 `vite.config.ts`。

## 可用脚本

| 命令                    | 用途                                                           |
| ----------------------- | -------------------------------------------------------------- |
| `npm run dev`           | 启动 Vite 开发服务，默认地址 `http://127.0.0.1:4173`           |
| `npm run build`         | 依次构建 Demo（`dist-demo/`）和 npm 组件库（`dist/`）          |
| `npm run build:demo`    | 只构建 Demo 到 `dist-demo/`                                    |
| `npm run build:lib`     | 只构建组件库、样式和类型声明到 `dist/`                         |
| `npm run preview`       | 预览 `dist-demo/` 中的 Demo 生产构建                           |
| `npm run typecheck`     | 运行 `vue-tsc --noEmit` 类型检查                               |
| `npm run lint`          | 运行 ESLint                                                    |
| `npm run format`        | 使用 Prettier 格式化仓库                                       |
| `npm run format:check`  | 检查 Prettier 格式                                             |
| `npm test`              | 运行 Vitest 单元测试，只收集 `tests/**/*.test.ts`              |
| `npm run test:watch`    | 监听模式运行单元测试                                           |
| `npm run test:coverage` | 运行单元测试并检查 `src/utils` 覆盖率阈值                      |
| `npm run test:e2e`      | 运行 Playwright 端到端测试，使用本机 Chrome                    |
| `npm run audit`         | 使用 npm 官方源审计依赖                                        |
| `npm run check:package` | 校验 `npm pack` 输出中的必需文件与禁止文件，需先执行构建       |
| `npm run verify`        | 依次执行格式、Lint、类型、覆盖率、构建、包内容检查、E2E 与审计 |
| `npm run audit:visual`  | 可选：启动开发服务后生成桌面和手机视觉审计截图到 `artifacts/`  |

`npm run preview` 默认也使用 `4173` 端口。开发服务仍在运行时，可以停止开发服务，或显式指定其他端口：

```powershell
npx vite preview --port 4174
```

## 本地 Demo

仓库自带完整可操作的本地 Demo，不需要额外启动后端。

- 演示壳位于 `src/App.vue`，提供页面顶部的项目概览、负责人/只读模式切换和“重置演示”。
- 演示数据位于 `src/data/demo.ts`，包含 27 个虚构任务、8 名资源和 20 条依赖。
- 顶部“中 / EN”会同时切换界面语言与演示数据；任务、资源姓名与角色、工作产品、评审和评价对象都会本地化，用户自定义内容保持不变。
- 任务、依赖和资源三份模型会写入浏览器 `localStorage`，键名为 `vue-wbs-gantt:demo:v1`。
- 首次打开、本地数据不存在或解析失败时，自动加载初始演示数据。
- 点击顶部“重置演示”并确认后，恢复初始演示数据。
- Demo 只负责演示数据与保存逻辑；搜索、过滤、换肤、JSON 导入、PNG 导出和任务属性编辑都在甘特图组件内部完成。

仓库包含 `.github/workflows/pages.yml`，推送到 `main` 并在 GitHub 仓库 Settings → Pages 中选择 GitHub Actions 后，会自动构建并发布 `dist-demo/`。未启用 Pages 时仍可直接运行本地 Demo。

![Vue WBS Gantt 桌面端预览](preview.png)

## Demo 中可以直接试用

1. 双击左侧任务行或右侧任务条，打开任务属性弹窗，切换 8 个标签并保存。
2. 拖动任务条主体调整计划周期，拖动任务条左右边缘调整开始或结束日期。
3. 选中叶子任务后，从任务条右侧圆点拖到另一个任务，创建一条 `FS` 依赖。
4. 右键任务打开插入、删除、属性和发布菜单。
5. 使用工具条搜索任务、过滤进度小于 30% 的任务、切换主题、导入 JSON 或导出 PNG。
6. 在顶部切换“只读”模式，确认编辑入口被禁用而浏览、搜索和导出仍可用。
7. 点击顶部“中 / EN”或甘特图工具条的语言按钮切换界面语言；刷新页面后仍会保留上次选择。

完整功能列表和操作细节见根目录 [README](../README.md)。

## 验证命令

提交修改前执行完整发布门禁：

```powershell
npm run verify
```

该命令依次运行以下检查，也可以按需单独执行：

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

当前单元测试覆盖日期与双语格式、界面词条、WBS 树汇总与重排、关键路径与循环依赖检测，并配置了最低覆盖率阈值；端到端测试覆盖任务增删、属性保存、拖拽改期、拖点创建依赖、只读模式、手机抽屉和中英文切换等流程。
