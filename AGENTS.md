# LLM Context Guide

This file provides guidance to LLM agents when working with code in this repository.

## Project Overview

NuttyB CE is a monorepo containing:

- Lua tweaks for the NuttyB mod for Beyond All Reason (BAR) game (`lua/` directory)
- A Next.js web application (Configurator) that generates custom mod configurations (`src/` directory)

The Configurator allows players to select game tweaks and generates lobby commands + base64-encoded Lua bundles.

## Development Commands

### Setup

```bash
bun install
```

### Web Development

```bash
bun dev                    # Start Next.js dev server at localhost:3000
bun build                  # Build for production
bun start                  # Start production server
```

### Lua Sync

```bash
bun run sync -p .          # Sync Lua files from local path
bun run sync --help        # See all sync options
```

The sync script generates the Lua bundle (`public/data/lua-bundle.json`) that Configurator uses. Run this after modifying Lua tweak files.

### Quality Checks

```bash
bun test                   # Run tests (required before commits)
bun lint                   # Biome lint + format check (bun format to fix)
bun knip                   # Detect unused files and dependencies
```

There is a pre-commit hook that automatically runs required checks automatically before committing.

## Project Skills

Task-specific guides for coding agents live in `.claude/skills/` (Claude Code loads them automatically; other agents should read the relevant `SKILL.md` before starting):

- **`lua-tweaks`** — creating/modifying Lua tweak files: edit→sync→test workflow, wiring files into the configurator, and BAR engine gotchas (load order, `table.merge`/buildoptions semantics, slot limits).
- **`configurator-data`** — adding/changing configurator settings and built-in presets: the cross-file checklist and a map of the command-generation pipeline.
- **`ponytail`** — how to write code here: the smallest change that fully solves the task, reusing existing helpers before adding code or dependencies.
- **`ponytail-review`** — reviewing a change (diff, commit, branch or PR): correctness, safety, tests, then lean code, with numbered plain-English findings.
- **`code-quality-review`** — an extremely strict maintainability review: abstractions, files growing past 1000 lines, spaghetti conditionals.
- **`pull-request`** — scope, commit messages, PR titles and descriptions: one topic and at most 500 changed lines per pull request.

When to use them:

- Follow `pull-request` before you start a task that may grow large, before every commit, and before you open a pull request. If a task needs more than one topic or more than 500 changed lines, stop and propose a split to the user before writing code.
- Follow `ponytail` on every coding task (code, tests, scripts, Lua).
- When asked to review code, use `ponytail-review`. Before opening a pull request, run it on your own diff and fix its **Must fix** findings.
- Use `code-quality-review` only when asked for a code quality, deep or strict review. Its restructuring ideas are proposals: report them, and change code only when the user agrees.

## Architecture

### Key Directories

- `docs/`: Documentation, including the contributing rules (`docs/CONTRIBUTING.md`)
- `lua/`: Lua sources code for NuttyB tweaks
    - `waves/`: One file per extra wave; the README explains wave timing
    - `launchers/`: Unit launchers; the README explains their cost and design
    - `commanders/`: Commander tweaks, including XP sharing
- `src/app/`: Next.js 16 App Router pages
    - `/`: Landing page
    - `/configurator`: Main configuration interface, including custom tweaks
    - `/tools/base64`: Base64 encoder and decoder for Lua
    - `/tools/editor`: Lua bundle editor
- `src/components/`: React components (uses Mantine UI library)
- `src/lib/`: Common reusable business logic
    - `command-generator/`: Generates lobby commands and bundles
    - `presets/`: Reads, checks and orders presets
    - `waves/`: Builds the wave timeline
    - `changelog/`: Reads `CHANGELOG.md` for the About page; it ignores `###` headings, so keep entries as flat bullet lists
    - `lua-utils/`: Lua file parsing and manipulation
    - `encoders/`: Base64 encoding utilities
    - `configuration-storage/`: Browser storage for user configs
- `src/hooks/`: Custom React hooks
- `src/types/`: Reusable TypeScript type definitions
- `scripts/`: Utility scripts: Lua sync, changelog draft, PR rule checks (`pr-rules/`)
- `tests/`: Unit and integration tests

### Lua Tweaks System

Two types of Lua files in the `lua/` directory:

1. **Tweakunits**: Plain Lua tables (no return statement) that modify unit properties
2. **Tweakdefs**: Executable code wrapped in `do...end` blocks for complex logic

**Critical**: Tweakdefs MUST wrap code in `do...end` blocks to prevent variable namespace pollution when files are merged.

Example Tweakdef structure:

```lua
-- Feature description
-- Authors: Name
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs = UnitDefs or {}
    -- Logic here
end
```

## Important Conventions

### Lua Files

- Tweakdefs MUST use `do...end` blocks for proper scoping
- Include header with feature name, authors, GitHub URL
- Use local variable aliasing for performance: `local unitDefs = UnitDefs or {}`
- Always check unit existence before build options modification
- Stylua for formatting (will not work for tweakunits and template Lua files)

### TypeScript/React

- Avoid `any` types - Use proper TypeScript, reuse existing types
- Use functional React components with hooks
- Use Mantine components for UI consistency
- Avoid inline styles; use Mantine props
- Extract business logic from components into utilities/hooks
- Follow existing folder structure and naming conventions
- Biome formats and lints (import order, React hooks, Next.js rules)
- Knip detects unused exports and dependencies

### Git

- LF line endings only

## Commits and Pull Requests

The rules for contributors are in [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md); follow the `pull-request` skill to meet them. In short: one topic and at most 500 changed lines per pull request, `type(scope): summary` for every commit message and PR title, and every section of `.github/PULL_REQUEST_TEMPLATE.md` filled in. The `commit-msg` hook and the **PR rules** CI check enforce this. Read the template file itself rather than relying on a cached copy.

## Platform-Specific Instructions

- **[CLAUDE.md](CLAUDE.md)** - For Claude/Anthropic tools
- **[.github/copilot-instructions.md](.github/copilot-instructions.md)** - For GitHub Copilot
- **[GEMINI.md](GEMINI.md)** - For Google Gemini tools
- **[GPT.md](GPT.md)** - For OpenAI/ChatGPT tools
- **[.cursor/rules/dev-standard.mdc](.cursor/rules/dev-standard.mdc)** - For Cursor editor

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
