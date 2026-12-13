import { execFileSync } from 'node:child_process';

import { type ChangedFile, checkPullRequest, sizeLabelChanges } from './rules';

/**
 * Checks a pull request's title, size and description, then sets its size label.
 * Run by .github/workflows/pr-rules.yml. To run it locally (needs write access, as it sets the label):
 * bun run scripts/pr-rules/check-pr.ts <pr-number>
 */

const prNumber = process.argv[2];
if (!prNumber) {
    console.error('Usage: bun run scripts/pr-rules/check-pr.ts <pr-number>');
    process.exit(1);
}

const gh = (...args: string[]) =>
    execFileSync('gh', args, { encoding: 'utf8' });

// gh returns GitHub's API data; these are the only fields the rules read
const view: { title: string; body: string; labels: { name: string }[] } =
    JSON.parse(gh('pr', 'view', prNumber, '--json', 'title,body,labels'));
// One object per line and no patch text, so a huge PR cannot overflow the output buffer
const files: ChangedFile[] = gh(
    'api',
    '--paginate',
    `repos/{owner}/{repo}/pulls/${prNumber}/files`,
    '--jq',
    '.[] | {filename, additions, deletions}'
)
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

const labels = view.labels.map(({ name }) => name);
const result = checkPullRequest({ ...view, labels }, files);

for (const error of result.errors) console.log(`::error::${error}`);
console.log(
    result.errors.length
        ? 'See docs/CONTRIBUTING.md for the rules. After you fix the title or description, the check runs again.'
        : `PR rules passed (${result.changedLines} changed lines).`
);

const { add, remove } = sizeLabelChanges(labels, result.sizeLabel);
const edits = [
    ...add.flatMap((label) => ['--add-label', label]),
    ...remove.flatMap((label) => ['--remove-label', label]),
];
// The label is a convenience: failing to set it must not fail the merge check
try {
    if (edits.length) gh('pr', 'edit', prNumber, ...edits);
} catch (error) {
    console.log(`::warning::Could not set the size label: ${error}`);
}

process.exit(result.errors.length ? 1 : 0);
