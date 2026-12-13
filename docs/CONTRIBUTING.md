# Contributing to NuttyB CE

This guide is for anyone who wants to change the NuttyB tweaks or the configurator website. It tells you what to do before, during and after your change, so that we can review and merge it quickly.

These are the rules. Our checks enforce most of them, and we close pull requests that break them.

## The short version

1. **Talk to us first** about anything bigger than a small fix.
2. **One pull request does one thing.**
3. **A pull request changes at most 500 lines.** The lockfile and tests do not count.
4. **Every commit message and pull request title** uses the format `type(scope): summary`.
5. **Fill in every section** of the pull request template.
6. **You are responsible for every line**, including lines that an AI tool wrote for you.

## Contents

- [Before you start](#before-you-start)
- [Set up your computer](#set-up-your-computer)
- [Make your change](#make-your-change)
- [Keep pull requests small](#keep-pull-requests-small)
- [Write commit messages](#write-commit-messages)
- [Open a pull request](#open-a-pull-request)
- [Use AI tools responsibly](#use-ai-tools-responsibly)
- [Review and merge](#review-and-merge)
- [Licences](#licences)
- [Deployment](#deployment)

## Before you start

Open an issue, or post in the BAR Discord server (#modding-discussion, NuttyB Mod Discussion thread), **before** you work on:

- a new tweak, or a change to an existing tweak
- a balance change
- a new configurator feature
- a refactor (a change to how code is organised that does not change what it does)

Wait until a maintainer agrees. This saves you from work that we cannot merge. We aim to keep the tweaks organised, easy to manage and fun for a broad audience.

You do not need to ask first for bug fixes, typo fixes or small documentation fixes.

## Set up your computer

1. Install [Git](https://git-scm.com/) and set it to use LF line endings. Without this, commits fail on Windows.

    ```bash
    git config --global core.autocrlf input
    ```

2. Install [Bun](https://bun.sh/).
3. Fork the repository on GitHub, then clone your fork with its submodules:

    ```bash
    git clone --recurse-submodules <your-fork-url>
    ```

4. Install the dependencies. This also installs the git hooks that check your commits.

    ```bash
    bun install
    ```

5. Build the Lua bundle that the configurator uses:

    ```bash
    bun run sync -p .
    ```

If you use VS Code, install the extensions it suggests.

## Make your change

Work on a new branch in your fork, not on `main`.

### Game tweaks

- The tweaks live in the `lua` folder. Read [lua/CONTRIBUTING.md](../lua/CONTRIBUTING.md) for how to write them.
- Configurator options are defined in `src/lib/command-generator/data/configuration.ts`.
- `CONFIGURATION_MAPPING` in `src/lib/command-generator/data/configuration-mapping.ts` connects options to tweak files. The order of tweaks matters: check `LUA_PRIORITIES` in the same file.
- The configurator sections are in `src/components/tabs/configurator/sections`.
- Name tweak files so that the name says what the tweak does.

To try your change, rebuild the bundle and start the website:

```bash
bun run sync -p .
bun dev
```

### The configurator website

The website is in the `src` folder. It uses [Next.js](https://nextjs.org/) and the [Mantine](https://mantine.dev/) component library.

- Use Mantine components and their props. Do not use inline styles.
- Reuse existing components, hooks and helpers. Do not copy code.
- Keep business logic out of components. Put it in `src/lib` or in a hook.
- Follow the existing folder structure and names.

### Tests

- New logic needs a test in the `tests` folder. Logic means a condition, a loop, a parser or a calculation.
- A bug fix needs a test that fails without the fix, if one is possible.
- For a balance change, describe in the pull request what you tested in a game.

Run all checks before you push:

```bash
bun lint     # code style (bun format fixes most problems)
bun knip     # unused files, exports and dependencies
bun test     # tests
```

The pre-commit hook runs these checks for you on every commit.

### Changelog

If players will notice your change, add it to `CHANGELOG.md`. The newest date comes first, and the configurator's About page shows it too. To draft entries from your commits, run:

```bash
bun run changelog-draft
```

Then remove internal changes and write each entry for players. Use `--dry-run` to preview without writing to the file.

## Keep pull requests small

A small pull request is reviewed faster and is less likely to break the game.

- **One topic.** A pull request fixes one bug, adds one feature or changes one area of balance. Do not mix in unrelated fixes, renames or formatting.
- **At most 500 changed lines.** Changed lines are added lines plus deleted lines. `bun.lock` and test files do not count. A check fails when a pull request is larger.
- **Size labels.** The **PR rules** check labels each pull request by its changed lines: `size/XS` (up to 10), `size/S` (up to 100), `size/M` (up to 250), `size/L` (up to 500) and `size/XL` (over the limit).
- **Check before you open it.** Commit your work and run `bun run pr-size`. It counts your branch the same way the check does. In a fork, run `bun run pr-size upstream/main`.
- **Too big? Split it.** Merge the groundwork first, for example a refactor, then the feature in a second pull request. You can open the second pull request from the branch of the first one. Say in its description that it depends on the first.
- **Larger is possible only by agreement.** If a change cannot be split, explain why in the issue. A maintainer can then add the `large-change` label, which turns the size check off for that pull request.

## Write commit messages

Every commit message starts with a line in this format, called a [conventional commit](https://www.conventionalcommits.org/en/v1.0.0/):

```text
type(scope): summary
```

- **type** says what kind of change it is. Use one of these:

    | Type       | Use it for                                        |
    | ---------- | ------------------------------------------------- |
    | `feat`     | a new feature or tweak                            |
    | `fix`      | a bug fix                                         |
    | `docs`     | documentation only                                |
    | `style`    | formatting only, with no change in behaviour      |
    | `refactor` | reorganised code, with no change in behaviour     |
    | `perf`     | faster code                                       |
    | `test`     | tests only                                        |
    | `build`    | the build setup or the Lua bundle scripts         |
    | `ci`       | GitHub workflows and git hooks                    |
    | `chore`    | other maintenance, such as dependency upgrades    |
    | `revert`   | undoing an earlier commit                         |

- **scope** (optional) says which part of the project changed. Use lowercase letters, numbers and hyphens. Common scopes: `lua`, `waves`, `launchers`, `presets`, `configurator`, `ui`, `editor`, `lobby`, `about`, `changelog`, `deps`, `agents`.
- **summary** says what the change does. Start with a verb, write in lowercase and leave out the full stop.
- Add `!` after the scope if the change breaks saved presets or other existing behaviour, for example `feat(presets)!: drop version 1 files`.
- After a blank line you can add a body that explains **why** you made the change.

Examples:

```text
fix(lua): stop T3 con turrets from jumping and jittering
feat(ui): add update notification
chore(deps): upgrade Next to 16.5.1 and other packages
```

The `commit-msg` hook rejects messages in any other format.

## Open a pull request

1. Push your branch to your fork and open a pull request against `main`.
2. **Title:** use the commit format above. We squash-merge pull requests, so the title becomes the commit on `main`.
3. **Description:** fill in every section of the template:
    - **Summary:** what the pull request changes and why. Link the issue, for example `Closes #12`.
    - **Testing:** how you checked that it works, as steps someone else can repeat.
    - **Screenshots:** before and after, for changes that you can see. Delete this section otherwise.
    - **AI use:** see [Use AI tools responsibly](#use-ai-tools-responsibly).
4. Open a draft pull request if your work is not ready for review.

The **PR rules** check fails when the title does not use the commit format, when the pull request is too large, or when a required section is empty. It runs again when you edit the title or description. It always uses the rules on `main`, so changes to `scripts/pr-rules` in your pull request do not change how it is checked. The **CI** check runs lint, type checks, knip, Lua checks and tests. Both checks must pass before we can merge.

## Use AI tools responsibly

You may use AI tools, such as Claude, ChatGPT or Copilot, to write code or text. The same rules apply as for any other change, and these too:

- **Say so.** In the **AI use** section, name the tool and what it did. If you did not use one, write "None".
- **Understand every line.** You must be able to explain any line in your pull request. If you cannot, remove it.
- **Test it yourself.** Run the change. Do not rely on the tool's claim that it works.
- **Keep it small.** AI tools make large changes easily. The 500-line limit still applies, so ask the tool for one small step at a time.
- **No unrelated changes.** Remove anything the tool changed that your pull request does not need.

If you use a coding agent, it can follow these rules for you. [AGENTS.md](../AGENTS.md) and the skills in `.claude/skills` explain them to agents.

## Review and merge

- At least one maintainer must approve a pull request before it can be merged.
- Reviewers check that the change is correct, safe, tested, small enough and consistent with the existing code.
- Answer review comments by pushing more commits. Do not force-push after a review has started, so that reviewers can see what changed.
- To update your branch with the latest `main`, merge `main` into it. Squash-merging removes the extra merge commits later.
- We may close a pull request without review if it breaks these rules, or if it has had no activity for 30 days after we asked for changes. You can reopen it when it is ready.

## Licences

The project uses two licences:

- The Lua tweaks in `lua` are under the [MIT License](licenses/LICENSE-NuttyB.md).
- The configurator and everything else are under the [Apache License 2.0](licenses/LICENSE-Configurator.md).

When you open a pull request, you agree that your contribution is published under the licence of the part that it changes.

## Deployment

This section is for maintainers. GitHub Actions builds the website and deploys it to GitHub Pages on every push to `main`. The base path is the repository name. To use another base path, set the `BASE_PATH` repository variable, without a leading slash.
