# 🧠 Skills

> A curated collection of AI agent skills for code generation, architecture enforcement, and developer workflow automation.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Skills](https://img.shields.io/badge/Skills-4-brightgreen.svg)](#-skill-catalog)
[![Reference Docs](https://img.shields.io/badge/Reference%20Docs-50-orange.svg)](#-skill-catalog)

---

## 📖 What is this?

**Skills** are modular instruction sets that teach AI coding agents how to generate, refactor, and review code following specific standards and conventions. Each skill is a self-contained `SKILL.md` file with optional reference documents that provide deep, context-specific guidance.

They are **agent-agnostic** — designed to work with any AI assistant that supports skill/instruction loading (OpenCode, Copilot, Cursor, etc.).

---

## ✨ Features

- 🏗️ **Composable** — Skills reference and complement each other
- 📐 **Opinionated** — Battle-tested conventions, not vague guidelines
- 🎯 **Context-aware** — Load only what's relevant to the task at hand
- 🪶 **Token-efficient** — Reference docs are loaded on demand, not all at once
- 🔓 **Open** — MIT licensed, use and adapt freely

---

## 📦 Skill Catalog

| Skill | Description | References |
|-------|-------------|:----------:|
| 🅰️ [angular-standards](./angular-standards/) | Angular layer that **extends `typescript-standards`** — components, signals, forms, DI, routing, SSR, a11y, animations, styling (BEM/SCSS, Tailwind), testing (TestBed, harnesses, Cypress). Condensed references: full docs only for new APIs and house conventions | 21 docs |
| 🟦 [typescript-standards](./typescript-standards/) | **Base layer for all TypeScript work** — typing decisions, domain modeling, architecture (SOLID, GoF, KISS, YAGNI, LIFT), modules & boundaries, ESLint/Prettier baseline. Framework skills extend it | 24 docs |
| 🔍 [sonarqube-audit](./sonarqube-audit/) | Codebase audit powered by a real SonarQube Community (Docker) — generates a Markdown report with phased action plan and issue diff between runs. Falls back to an approximate JS/TS-only mode without Docker | scripts |
| 📝 [git-commit](./git-commit/) | Conventional Commits pipeline — repo context (commitlint, scopes, branch issue), preflight (secrets, conflict markers, debug), confirmed plan that splits commits only when the diff mixes concerns, validated messages, optional OpenSpec archive in its own commit. Stops at the commit | 4 docs |

---

## 🔗 How They Compose

Skills are designed to work together. The diagram below shows how they interact:

```mermaid
graph TD
    SQ["🔍 sonarqube-audit<br/><i>real SonarQube (Docker) · full audit report</i>"]
    TS["🟦 typescript-standards<br/><i>base layer · typing · contracts · design principles</i>"]
    AG["🅰️ angular-standards<br/><i>extends TS · components · signals · forms · routing</i>"]
    FW["⚛️ react · vue · node.js<br/><i>planned · each extends TS</i>"]
    GC["📝 git-commit<br/><i>preflight · split plan · validated commits</i>"]
    OS["📋 OpenSpec<br/><i>optional · archive after commit</i>"]

    SQ -. "generates report" .-> AG
    SQ -. "generates report" .-> TS
    AG -- "extends" --> TS
    FW -. "will extend" .-> TS
    AG -- "delegates commits" --> GC
    GC -. "asks to archive" .-> OS

    style SQ fill:#1a1a2e,stroke:#e94560,color:#fff
    style AG fill:#1a1a2e,stroke:#dd2476,color:#fff
    style TS fill:#1a1a2e,stroke:#3498db,color:#fff
    style FW fill:#1a1a2e,stroke:#7f8c8d,color:#fff,stroke-dasharray: 5 5
    style GC fill:#1a1a2e,stroke:#2ecc71,color:#fff
    style OS fill:#1a1a2e,stroke:#f1c40f,color:#fff
```

> **Layering:** 🟦 `typescript-standards` is the base layer, loaded with any TypeScript work. Specialized skills (🅰️ `angular-standards` today; React, Vue and Node.js later) **extend** it: each opens with an "Extends `typescript-standards`" declaration and adds only its own ecosystem rules, never restating TypeScript ones. Inside an extension point (resource organization, DI, state, test tooling, folder structure) the specialized skill wins; everywhere else the base wins.
>
> **Workflow:** 🅰️ `angular-standards` delegates commits to 📝 `git-commit`
>
> **Audit:** 🔍 `sonarqube-audit` is standalone — audits any project independently (needs `docker` + `node`; without Docker it runs an approximate JS/TS-only mode)

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/hebertpaziam/skills.git
```

### 2. Copy the skills you need

Copy the desired skill folder(s) into your agent's skill directory. The exact location depends on your tool:

```bash
# Example: copy angular-standards to your project
cp -r skills/angular-standards /path/to/your/skills-directory/
```

### 3. Reference in your agent config

Point your AI agent to the skill's `SKILL.md` file. Each agent has its own config format — refer to your tool's documentation.

---

## 📁 Repository Structure

```
skills/
├── 🅰️ angular-standards/
│   ├── SKILL.md                    # Skill definition & rules
│   └── references/                 # 21 reference documents
│       ├── components.md
│       ├── signals-overview.md
│       ├── forms-legacy.md
│       ├── tailwind-css.md
│       └── ...
├── 🟦 typescript-standards/
│   ├── SKILL.md
│   └── references/                 # 24 reference documents
│       ├── principles-design.md
│       ├── types-generics.md
│       ├── architecture-api-design.md
│       └── ...
├── 🔍 sonarqube-audit/
│   ├── SKILL.md
│   ├── scripts/                    # audit.mjs + lib/ (Docker, Sonar API, diff, render)
│   └── references/
│       └── report-template.md
├── 📝 git-commit/
│   ├── SKILL.md
│   └── references/                 # message-rules, preflight, splitting, integrations/openspec
├── LICENSE
└── README.md
```

---

## 🧩 Anatomy of a Skill

Each skill follows a simple structure:

```
my-skill/
├── SKILL.md           # Required — skill definition with YAML frontmatter
└── references/        # Optional — detailed reference documents
    ├── topic-a.md
    └── topic-b.md
```

### `SKILL.md` Frontmatter

```yaml
---
name: my-skill
description: 'Short description of what the skill does and when to trigger it.'
---
```

The body of `SKILL.md` contains:
- **When to load** — Conditions that trigger the skill
- **Rules & conventions** — The standards the agent must follow
- **Reference loading strategy** — Which docs to load and when
- **Composition** — How this skill relates to others

---

## 🤝 Contributing

Contributions are welcome! Here's how you can help:

1. **🐛 Report issues** — Found a rule that doesn't work well? Open an issue.
2. **💡 Suggest skills** — Have an idea for a new skill? Let's discuss it.
3. **📝 Improve references** — Add examples, fix inaccuracies, expand coverage.
4. **🔧 Submit a new skill** — Follow the [anatomy](#-anatomy-of-a-skill) above and open a PR.

### Guidelines

- Keep skills **focused** — one concern per skill
- Reference docs should be **token-efficient** — concise, no fluff
- Use **YAML frontmatter** with `name` and `description`
- Test your skill with at least one AI agent before submitting

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<p align="center">
  Made with 🧠 by <a href="https://github.com/hebertpaziam">@hebertpaziam</a>
</p>
