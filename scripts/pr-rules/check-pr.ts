import { readFileSync } from 'node:fs';

import {
    type ChangedFile,
    checkTitle,
    countChangedLines,
    findEmptySections,
    LARGE_CHANGE_LABEL,
    MAX_CHANGED_LINES,
} from './rules';

/**
 * Checks a pull request's title, size and description (see .github/workflows/pr-rules.yml).
 * Usage: PR_TITLE=... PR_BODY=... PR_LABELS='["label"]' bun run scripts/pr-rules/check-pr.ts files.jsonl
 * files.jsonl holds one {filename, additions, deletions} object per line.
 */

const files: ChangedFile[] = readFileSync(process.argv[2], 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
const labels: string[] = JSON.parse(process.env.PR_LABELS || '[]');
const errors: string[] = [];

const titleError = checkTitle(process.env.PR_TITLE ?? '');
if (titleError) errors.push(`Title: ${titleError}`);

const changedLines = countChangedLines(files);
if (changedLines > MAX_CHANGED_LINES && !labels.includes(LARGE_CHANGE_LABEL)) {
    errors.push(
        `Size: this PR changes ${changedLines} lines; the limit is ${MAX_CHANGED_LINES} (bun.lock and tests do not count). Split it into smaller PRs, or ask a maintainer to add the "${LARGE_CHANGE_LABEL}" label.`
    );
}

const emptySections = findEmptySections(process.env.PR_BODY ?? '');
if (emptySections.length) {
    errors.push(
        `Description: fill in these sections of the PR template: ${emptySections.join(', ')}.`
    );
}

for (const error of errors) console.log(`::error::${error}`);
console.log(
    errors.length
        ? 'See docs/CONTRIBUTING.md for the rules. After you fix the title or description, the check runs again.'
        : `PR rules passed (${changedLines} changed lines).`
);
process.exit(errors.length ? 1 : 0);
