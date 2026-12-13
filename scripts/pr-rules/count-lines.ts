import { execFileSync } from 'node:child_process';

import { countChangedLines, parseNumstat, sizeLabel } from './rules';

/**
 * Counts the committed changes of the current branch the way the PR rules check does.
 * Usage: bun run pr-size [base], where base defaults to origin/main (use upstream/main in a fork).
 */

const base = process.argv[2] ?? 'origin/main';
const files = parseNumstat(
    execFileSync('git', ['diff', '--numstat', `${base}...HEAD`], {
        encoding: 'utf8',
    })
);
const changedLines = countChangedLines(files);
console.log(
    `${changedLines} changed lines against ${base}: ${sizeLabel(changedLines)}`
);
