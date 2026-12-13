---
name: pull-request
description: Use before you start a task that may grow large, before every commit, and before you open or update a pull request in this repository. Keeps work to one topic and 500 changed lines, and writes conventional commit messages, PR titles and PR descriptions that pass the commit-msg hook and the PR rules check.
---

# Commits and pull requests

The rules are in `docs/CONTRIBUTING.md`. This skill is the procedure an agent follows to meet them. The `commit-msg` hook and the **PR rules** CI check (`scripts/pr-rules/`) enforce them, so work that ignores them fails.

## 1. Before you write code: check the scope

- A pull request does **one** thing and changes at most **500 lines** (added plus deleted; `bun.lock`, `tests/` and `*.test.ts` do not count).
- Estimate the size of the task before you start. If it needs more than one topic or more than 500 lines, **stop and propose a split to the user**: list the pull requests in merge order, each with its title and rough size. Start only on the first one once the user agrees.
- New tweaks, balance changes, new features and refactors need a maintainer's agreement in an issue first. If the user has none, say so before you start.
- Do not fix, rename or reformat unrelated code on the way. Mention it to the user as a separate follow-up instead.

## 2. Commit messages

Format: `type(scope): summary`

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Scope: lowercase, optional. Prefer one that history already uses: `lua`, `waves`, `launchers`, `presets`, `configurator`, `ui`, `editor`, `lobby`, `about`, `changelog`, `deps`, `agents`.
- Summary: starts with a verb, lowercase, no full stop, at most about 72 characters. Say what changes for the user, not which files changed.
- Add `!` after the scope when saved presets or existing behaviour break.
- Use the body, after a blank line, for the reason behind the change.
- Never bypass the hooks with `--no-verify`. If a hook fails, fix the cause.

## 3. Before you open the pull request

1. Commit your work, then count the changed lines against the branch the pull request targets: `origin/main`, or `upstream/main` in a fork. The command works in Bash and PowerShell:

    ```bash
    git diff --shortstat origin/main...HEAD -- . ':!bun.lock' ':!tests' ':!*.test.ts'
    ```

    Changed lines = insertions + deletions. Over 500: go back to step 1 and split. Never add the `large-change` label yourself; only a maintainer may.

2. Run `bun lint`, `bun knip` and `bun test`. All must pass.
3. Review your own diff with the `ponytail-review` skill and fix every **Must fix** finding.
4. If players will notice the change, add an entry to `CHANGELOG.md` (see `docs/CONTRIBUTING.md`).

## 4. The pull request

- **Title:** the commit format from step 2. The pull request is squash-merged, so the title becomes the commit on `main`.
- **Description:** use `.github/PULL_REQUEST_TEMPLATE.md` and fill in every section in plain language:
    - **Summary:** what changes and why, and `Closes #<issue>` when there is one.
    - **Testing:** only what was actually run, by whom. Do not claim manual or in-game testing that you did not do; list it as a step for the user instead.
    - **Screenshots:** delete the section when nothing visible changed.
    - **AI use:** name the agent and what it did, for example "Written with Claude Code; reviewed and tested by the author." The user must confirm they reviewed and tested it.
    - **Checklist:** tick only what is true.
- Do not open the pull request, push or comment on GitHub unless the user asked you to.
