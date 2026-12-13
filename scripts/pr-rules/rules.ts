/**
 * Pull request and commit rules from docs/CONTRIBUTING.md, as pure functions.
 * Used by the commit-msg hook and by check-pr.ts in the PR rules workflow.
 */

const MAX_CHANGED_LINES = 500;
const LARGE_CHANGE_LABEL = 'large-change';
const REQUIRED_SECTIONS = ['Summary', 'Testing', 'AI use'];

const COMMIT_TYPES = [
    'feat',
    'fix',
    'docs',
    'style',
    'refactor',
    'perf',
    'test',
    'build',
    'ci',
    'chore',
    'revert',
];
const CONVENTIONAL = new RegExp(
    `^(${COMMIT_TYPES.join('|')})(\\([a-z0-9-]+\\))?!?: \\S`
);
// Messages git writes itself; they never reach main because PRs are squash-merged
const GIT_GENERATED = /^(Merge |Revert "|fixup! |squash! |amend! )/;

export interface ChangedFile {
    filename: string;
    additions: number;
    deletions: number;
}

export interface PullRequest {
    title: string;
    body: string;
    labels: string[];
}

/** Checks a pull request against every rule and picks its size label. */
export function checkPullRequest(pr: PullRequest, files: ChangedFile[]) {
    const changedLines = countChangedLines(files);
    const errors: string[] = [];

    const titleError = checkTitle(pr.title);
    if (titleError) errors.push(`Title: ${titleError}`);

    if (
        changedLines > MAX_CHANGED_LINES &&
        !pr.labels.includes(LARGE_CHANGE_LABEL)
    ) {
        errors.push(
            `Size: this PR changes ${changedLines} lines; the limit is ${MAX_CHANGED_LINES} (bun.lock and tests do not count). Split it into smaller PRs, or ask a maintainer to add the "${LARGE_CHANGE_LABEL}" label.`
        );
    }

    const emptySections = findEmptySections(pr.body);
    if (emptySections.length) {
        errors.push(
            `Description: fill in these sections of the PR template: ${emptySections.join(', ')}.`
        );
    }

    return { changedLines, errors, sizeLabel: sizeLabel(changedLines) };
}

/** Size labels to add and remove so that the pull request ends up with exactly `wanted`. */
export function sizeLabelChanges(labels: string[], wanted: string) {
    return {
        add: labels.includes(wanted) ? [] : [wanted],
        remove: labels.filter(
            (label) =>
                label !== wanted &&
                SIZE_LABELS.some(([sizeLabel]) => sizeLabel === label)
        ),
    };
}

/** Returns an error message, or undefined when the title is a conventional commit. */
export function checkTitle(title: string): string | undefined {
    if (CONVENTIONAL.test(title)) return;
    return `"${title}" does not follow the commit format "type(scope): summary", for example "fix(lua): stop T3 con turrets from jittering". Allowed types: ${COMMIT_TYPES.join(', ')}.`;
}

/** Checks the first line of a commit message file, skipping git's comment lines. */
export function checkCommitMessage(message: string): string | undefined {
    const subject =
        message
            .split('\n')
            .find((line) => line.trim() && !line.startsWith('#'))
            ?.trim() ?? '';
    if (GIT_GENERATED.test(subject)) return;
    return checkTitle(subject);
}

// Every size label with the most changed lines it allows; size/XL is over the PR limit
const SIZE_LABELS: [label: string, maxLines: number][] = [
    ['size/XS', 10],
    ['size/S', 100],
    ['size/M', 250],
    ['size/L', MAX_CHANGED_LINES],
    ['size/XL', Number.POSITIVE_INFINITY],
];

export function sizeLabel(changedLines: number): string {
    // The last entry allows any number of lines, so find() always matches
    return SIZE_LABELS.find(([, maxLines]) => changedLines <= maxLines)![0];
}

/** Reads `git diff --numstat` output into the shape GitHub's API reports. */
export function parseNumstat(output: string): ChangedFile[] {
    return output
        .split('\n')
        .filter(Boolean)
        .map((line) => {
            const [additions, deletions, path] = line.split('\t');
            return {
                // Renames read "old => new" or "dir/{old => new}"; GitHub reports the new path
                filename: path
                    .replace(/\{[^}]* => ([^}]*)\}/, '$1')
                    .replace(/^.* => /, ''),
                // Binary files read "-"; GitHub counts them as 0
                additions: Number(additions) || 0,
                deletions: Number(deletions) || 0,
            };
        });
}

/** Counts added and deleted lines. The lockfile and tests do not count. */
export function countChangedLines(files: ChangedFile[]): number {
    return files
        .filter(
            ({ filename }) =>
                filename !== 'bun.lock' &&
                !filename.startsWith('tests/') &&
                !filename.endsWith('.test.ts')
        )
        .reduce((sum, file) => sum + file.additions + file.deletions, 0);
}

/** Lists required template sections that are missing or hold only template comments. */
export function findEmptySections(body: string): string[] {
    // Template sections are "## " headings; deeper headings belong to the section above them
    const sections = new Map(
        body
            .replaceAll(/<!--[\s\S]*?-->/g, '')
            .split(/^## /m)
            .slice(1)
            .map((section) => {
                const [heading, ...lines] = section.split('\n');
                const text = lines.filter((line) => !line.startsWith('#'));
                return [heading.trim().toLowerCase(), text.join('').trim()];
            })
    );
    return REQUIRED_SECTIONS.filter(
        (name) => !sections.get(name.toLowerCase())
    );
}
