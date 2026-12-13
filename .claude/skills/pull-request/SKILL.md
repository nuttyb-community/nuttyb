---
name: pull-request
description: Use before you start a task that may grow large, before every commit, and before you open or update a pull request in this repository. Keeps each pull request to one topic and within the size limit, and writes commit messages, PR titles and PR descriptions that pass the commit-msg hook and the PR rules check.
---

# Commits and pull requests

The rules are in `docs/CONTRIBUTING.md`. Read the sections named below before you act. This skill adds only what an agent must do on top of them. The `commit-msg` hook and the **PR rules** check (`scripts/pr-rules/`) enforce the rules, so work that ignores them fails.

## 1. Before you write code: check the scope

Read "Before you start" and "Keep pull requests small".

- Estimate the size of the task before you start. If it needs more than one topic or would go over the size limit, **stop and propose a split to the user**: list the pull requests in merge order, each with its title and rough size. Start only on the first one once the user agrees.
- If the task needs a maintainer's agreement first and the user has none, say so before you start.
- Do not fix, rename or reformat unrelated code on the way. Mention it to the user as a separate follow-up instead.

## 2. Commit messages

Follow "Write commit messages". In addition:

- Keep the summary to about 72 characters. Say what changes for the user, not which files changed.
- Never bypass the hooks with `--no-verify`. If a hook fails, fix the cause.

## 3. Before you open the pull request

1. Commit your work and run `bun run pr-size` (in a fork: `bun run pr-size upstream/main`). `size/XL` means over the limit: go back to step 1 and split. Never add the `large-change` label yourself; only a maintainer may.
2. Run `bun lint`, `bun knip` and `bun test`. All must pass.
3. Review your own diff with the `ponytail-review` skill and fix every **Must fix** finding.
4. Update `CHANGELOG.md` as "Changelog" describes.

## 4. The pull request

Follow "Open a pull request" and fill in `.github/PULL_REQUEST_TEMPLATE.md`. In addition:

- **Testing:** write only what was actually run, and by whom. Do not claim manual or in-game testing that you did not do; list it as a step for the user instead.
- **AI use:** name the agent and what it did, for example "Written with Claude Code; reviewed and tested by the author." Ask the user to confirm that they reviewed and tested it.
- **Checklist:** tick only what is true.
- Do not open the pull request, push or comment on GitHub unless the user asked you to.
