# Security Policy

[简体中文](SECURITY.md) | [English](SECURITY.en.md)

## Supported Versions

Security fixes are provided for the latest published minor release only.

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |

## Reporting a Vulnerability

Please do not report security vulnerabilities through public issues.

Prefer GitHub's private vulnerability reporting: open the repository's **Security → Report a vulnerability**. If private reporting is not yet available, contact the maintainer privately using the contact method listed on their GitHub profile. In the first message, describe only the impact and ask for a private channel; do not include exploitation details in public content.

Please include as much of the following as possible:

- Affected version and runtime environment.
- Vulnerability type and potential impact.
- Minimal reproduction steps or proof of concept, without real secrets, personal information, or production data.
- Suggested remediation if known.

The maintainer will assess the report and prepare a fix after confirmation. Keep the report private until a fix is released.

## Scope

This project is a frontend component and does not provide backend APIs or authentication. The following are in scope:

- Code execution, cross-site scripting, or data exposure risks in components, utilities, or dependencies.
- Supply-chain risks in the published npm package or GitHub Actions workflows.
- Security issues in JSON import, export, or file upload path handling.

Server-side authentication, authorization, API vulnerabilities, and production configuration belong to the host application.
