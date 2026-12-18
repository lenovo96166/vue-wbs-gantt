# Contributing

[简体中文](CONTRIBUTING.md) | [English](CONTRIBUTING.en.md)

感谢参与 Vue WBS Gantt。

参与本项目即表示你同意遵守 [行为准则](CODE_OF_CONDUCT.md)。安全问题请按 [安全策略](SECURITY.md) 私下报告。

## 开发流程

1. 使用 Node.js 22.12+ 和 npm 10+。
2. 执行 `npm install`。
3. 执行 `npm run dev` 启动演示环境。
4. 完成修改后运行完整发布门禁：

   ```bash
   npm run verify
   ```

   该命令依次执行格式检查、Lint、类型检查、单元测试与覆盖率、Demo 与组件库构建、包内容检查、端到端测试和官方源依赖审计。也可以按需运行其中单项脚本。

5. 提交 Pull Request 时说明变更目标、用户可见行为和测试结果，并填写 PR 模板。

## 代码约定

- 使用 Vue 3 `<script setup lang="ts">` 和严格 TypeScript。
- 日期继续使用 `YYYY-MM-DD` 本地日历格式，统一复用 `src/utils/date.ts`。
- 树结构、汇总、关键路径算法放在 `src/utils/`，避免写进展示模板。
- 新交互优先补充 Playwright 用例；算法修改必须补充 Vitest 用例。
- 工具函数修改后运行 `npm run test:coverage`，不得低于 `vite.config.ts` 中配置的覆盖率阈值。
- 组件样式写入 `src/styles/component.css`，仅服务 Demo 的样式写入 `src/styles/demo.css`；不要在 `component.css` 中加入全局标签选择器。
- 保持企业工作台的高信息密度，避免把功能区域改成营销式卡片或装饰性内容。
- 不在组件内部写死具体后端地址，数据请求通过 `v-model` 和宿主应用适配。

## 开源边界

- 不提交任何来源不明的商业组件源码、授权文件、字体、图标或截图。
- 不复制原业务系统的公司名称、项目数据、用户信息或内部接口地址。
- 新增依赖必须使用 OSI 认可的开源许可证，并同步更新 `THIRD_PARTY_NOTICES.md` 与 README 的来源说明。
- 默认演示数据必须是虚构数据。
- 发布前检查 `CHANGELOG.md`、版本号与 Git 标签一致，并确认 `npm pack --dry-run` 只包含预期文件。

## 提交问题

报告缺陷时请提供：

- 浏览器和版本。
- 桌面或手机视口尺寸。
- 复现步骤。
- 预期结果与实际结果。
- 是否处于只读模式。
