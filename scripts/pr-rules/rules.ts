/**
 * Pull request and commit rules from docs/CONTRIBUTING.md.
 * Used by the commit-msg hook and the PR rules CI workflow.
 */

import { readFileSync } from 'node:fs';

export const MAX_CHANGED_LINES = 500;
export const LARGE_CHANGE_LABEL = 'large-change';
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

/** Reads a file with one {filename, additions, deletions} object per line, as the workflows write it. */
export function readChangedFiles(path: string): ChangedFile[] {
    return readFileSync(path, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line));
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

// Upper bound of changed lines for each size label; size/XL is over the PR limit
const SIZE_LABELS: [string, number][] = [
    ['size/XS', 10],
    ['size/S', 100],
    ['size/M', 250],
    ['size/L', MAX_CHANGED_LINES],
];

export function sizeLabel(changedLines: number): string {
    return SIZE_LABELS.find(([, max]) => changedLines <= max)?.[0] ?? 'size/XL';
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
    const text = body.replaceAll(/<!--[\s\S]*?-->/g, '').replaceAll('\r', '');
    return REQUIRED_SECTIONS.filter((name) => {
        const heading = text.match(
            new RegExp(`^(#{2,3})\\s*${name}\\s*$`, 'im')
        );
        if (heading?.index === undefined) return true;
        const rest = text.slice(heading.index + heading[0].length);
        // The section ends at the next heading of the same or a higher level; subheadings belong to it
        const end = new RegExp(`^#{1,${heading[1].length}}\\s`, 'm');
        return !rest.split(end)[0].replaceAll(/^#.*$/gm, '').trim();
    });
}
