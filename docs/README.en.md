# Vue WBS Gantt Documentation

[简体中文](README.md) | [English](README.en.md)

Welcome to the Vue WBS Gantt documentation. The project [README](../README.en.md) provides the feature overview, data model, usage notes, and open-source provenance statement.

## Documentation Index

| Document                                                   | Contents                                                                                                                                                                         |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Getting Started and Demo](getting-started.en.md)          | Requirements, installation and startup, available scripts, local demo data and usage, test commands                                                                              |
| [Integration Guide](integration.en.md)                     | npm package and source integration into an existing Vue 3 project, dependency list, styling and layout requirements, component API, backend persistence, and security boundaries |
| [Project Management Model](project-management-model.en.md) | Concept inventory, dates and duration, WBS rollups, progress and state, dependency violations, critical path, resource load, overview metrics, and current boundaries            |
| [UI Preview](preview.png)                                  | Screenshot of the desktop Gantt workbench                                                                                                                                        |

## Package Status and Integration Modes

The repository configures Vite library mode, an ESM entry, type declarations, standalone component styles, `exports`, and a `files` allowlist. `npm run build:lib` and `npm pack` produce an installable npm package. The tarball contains build artifacts, bilingual documentation, and community files, and `npm run check:package` validates it automatically. `npm publish` first runs the full `npm run verify` gate through `prepublishOnly`. The release has not yet been published to npm; until then, install the local `.tgz` in the host project or use source integration. See the [Integration Guide](integration.en.md) for details.

## Sponsorship

Ongoing maintenance relies on sponsorship. If this project helps you, you can scan the code below to support it. You can also support the project by starring it, sharing it, or reporting issues.

<img src="sponsor-qr.jpg" alt="Qingfanghao's sponsorship QR code" width="320" />

Sponsorship is voluntary and does not constitute custom development, technical support, or a delivery commitment.

## Related Links

- [Features](../README.en.md#features)
- [Data Model](../README.en.md#data-model)
- [Usage](../README.en.md#usage)
- [License and Provenance](../README.en.md#license-and-provenance)
- [Sponsorship](../README.en.md#sponsorship)
- [Third-Party Notices](../THIRD_PARTY_NOTICES.md)
- [Contributing](../CONTRIBUTING.en.md)
- [Code of Conduct](../CODE_OF_CONDUCT.en.md)
- [Security Policy](../SECURITY.en.md)
- [Changelog](../CHANGELOG.en.md)
