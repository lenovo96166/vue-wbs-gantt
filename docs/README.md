# Vue WBS Gantt 文档

[简体中文](README.md) | [English](README.en.md)

这里是 Vue WBS Gantt 的项目文档入口。项目根目录的 [README](../README.md) 提供功能概览、数据结构、操作说明和开源来源说明。

## 文档目录

| 文档                                                  | 内容                                                                                             |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [快速开始与演示](getting-started.md)                  | 环境要求、安装与启动、可用脚本、本地 Demo 的数据和操作方式、测试命令                             |
| [集成指南](integration.md)                            | npm 包与源码两种接入方式、依赖清单、样式与布局要求、组件 API、后端保存和安全边界                 |
| [项目管理口径与指标公式](project-management-model.md) | 概念清单、日期与工期、WBS 汇总、进度状态、依赖冲突、关键路径、资源负荷、项目概览指标和未实现边界 |
| [界面预览](preview.png)                               | 桌面端甘特图工作台截图                                                                           |

## 包状态与集成方式

仓库已配置 Vite library mode、ESM 入口、类型声明、独立组件样式、`exports` 和 `files` 白名单，可以通过 `npm run build:lib` 与 `npm pack` 生成可安装的 npm 包。发布包包含编译产物、双语文档和社区文件，并由 `npm run check:package` 自动校验；`npm publish` 前会通过 `prepublishOnly` 运行完整的 `npm run verify` 门禁。当前版本尚未实际发布到 npm；发布前可在宿主项目安装本地 `.tgz`，也可以继续使用源码集成。详见 [集成指南](integration.md)。

## 赞助支持

项目持续维护依靠赞助支持。如果这个项目帮到了你，欢迎扫码赞赏；也欢迎通过 Star、分享项目和提交 Issue 支持项目。

<img src="sponsor-qr.jpg" alt="晴方好的赞赏码" width="320" />

赞赏是自愿支持，不构成定制开发、技术支持或交付承诺。

## 相关入口

- [功能列表](../README.md#功能)
- [数据结构](../README.md#数据结构)
- [操作说明](../README.md#操作说明)
- [授权与来源说明](../README.md#授权与来源说明)
- [赞助支持](../README.md#赞助支持)
- [第三方许可声明](../THIRD_PARTY_NOTICES.md)
- [参与贡献](../CONTRIBUTING.md)
- [行为准则](../CODE_OF_CONDUCT.md)
- [安全策略](../SECURITY.md)
- [更新日志](../CHANGELOG.md)
