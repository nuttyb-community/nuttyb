import { readFileSync } from 'node:fs';

import { checkCommitMessage } from './rules';

// Run by .husky/commit-msg with the path of the commit message file
const error = checkCommitMessage(readFileSync(process.argv[2], 'utf8'));
if (error) {
    console.error(`Commit message: ${error}\nSee docs/CONTRIBUTING.md.`);
    process.exit(1);
}
