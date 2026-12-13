import { countChangedLines, readChangedFiles, sizeLabel } from './rules';

// Prints the size label for a PR; see .github/workflows/pr-size-label.yml
console.log(sizeLabel(countChangedLines(readChangedFiles(process.argv[2]))));
