/**
 * Tests for the commit and pull request rules.
 */

import { describe, expect, test } from 'bun:test';

import {
    checkCommitMessage,
    checkPullRequest,
    checkTitle,
    countChangedLines,
    findEmptySections,
    parseNumstat,
    sizeLabel,
    sizeLabelChanges,
} from '../scripts/pr-rules/rules';

describe('checkTitle', () => {
    test('accepts conventional titles', () => {
        for (const title of [
            'fix(lua): stop T3 con turrets from jittering',
            'feat: add update notification',
            'chore(deps)!: drop Node 20',
        ]) {
            expect(checkTitle(title)).toBeUndefined();
        }
    });

    test('rejects other titles', () => {
        for (const title of [
            'Make NuttyB NuttyB',
            'Fix: typo',
            'fix(Lua): typo',
            'fix:typo',
            'feature(ui): new page',
            '',
        ]) {
            expect(checkTitle(title)).toBeString();
        }
    });
});

describe('checkCommitMessage', () => {
    test('checks the first line that is not a git comment', () => {
        expect(
            checkCommitMessage('# comment\n\nfix(ui): typo\n\nbody')
        ).toBeUndefined();
        expect(checkCommitMessage('update stuff\n')).toBeString();
    });

    test('lets git-generated messages through', () => {
        expect(
            checkCommitMessage("Merge branch 'main' into feat/x")
        ).toBeUndefined();
        expect(checkCommitMessage('fixup! fix(ui): typo')).toBeUndefined();
    });
});

describe('countChangedLines', () => {
    test('does not count the lockfile and tests', () => {
        expect(
            countChangedLines([
                { filename: 'src/a.ts', additions: 10, deletions: 5 },
                { filename: 'bun.lock', additions: 900, deletions: 900 },
                { filename: 'tests/a.test.ts', additions: 300, deletions: 0 },
                { filename: 'src/b.test.ts', additions: 40, deletions: 0 },
                { filename: 'lua/x.lua', additions: 1, deletions: 1 },
            ])
        ).toBe(17);
    });
});

describe('findEmptySections', () => {
    const filled = [
        '## Summary',
        '<!-- What and why -->',
        'Fixes the turret jitter. Closes #12.',
        '## Testing',
        'Built a T3 turret in a skirmish.',
        '## Screenshots',
        '<!-- optional -->',
        '## AI use',
        'None.',
    ].join('\r\n');

    test('passes a filled template', () => {
        expect(findEmptySections(filled)).toEqual([]);
    });

    test('reports sections that hold only template comments or are missing', () => {
        const body = filled
            .replace('Built a T3 turret in a skirmish.', '')
            .replace('## AI use\r\nNone.', '');
        expect(findEmptySections(body)).toEqual(['Testing', 'AI use']);
        expect(findEmptySections('')).toEqual(['Summary', 'Testing', 'AI use']);
    });

    test('counts subheadings as part of their section', () => {
        const body = filled.replace(
            '## Summary',
            '## Summary\r\n### Game balance'
        );
        expect(findEmptySections(body)).toEqual([]);
        expect(
            findEmptySections(
                '## Summary\n### Empty\n## Testing\nx\n## AI use\nNone'
            )
        ).toEqual(['Summary']);
    });
});

describe('sizeLabel', () => {
    test('picks the label by changed lines', () => {
        expect(sizeLabel(0)).toBe('size/XS');
        expect(sizeLabel(10)).toBe('size/XS');
        expect(sizeLabel(11)).toBe('size/S');
        expect(sizeLabel(250)).toBe('size/M');
        expect(sizeLabel(500)).toBe('size/L');
        expect(sizeLabel(501)).toBe('size/XL');
    });
});

describe('checkPullRequest', () => {
    const body = '## Summary\nx\n## Testing\nx\n## AI use\nNone';
    const files = (lines: number) => [
        { filename: 'src/a.ts', additions: lines, deletions: 0 },
    ];

    test('passes a pull request that follows the rules', () => {
        expect(
            checkPullRequest(
                { title: 'fix(ui): typo', body, labels: [] },
                files(12)
            )
        ).toEqual({ changedLines: 12, errors: [], sizeLabel: 'size/S' });
    });

    test('reports every broken rule', () => {
        const { errors, sizeLabel } = checkPullRequest(
            { title: 'Update', body: '', labels: [] },
            files(501)
        );
        expect(errors.map((error) => error.split(':')[0])).toEqual([
            'Title',
            'Size',
            'Description',
        ]);
        expect(sizeLabel).toBe('size/XL');
    });

    test('lets a large-change pull request through', () => {
        expect(
            checkPullRequest(
                { title: 'fix(ui): typo', body, labels: ['large-change'] },
                files(501)
            ).errors
        ).toEqual([]);
    });
});

describe('sizeLabelChanges', () => {
    test('changes nothing when the label is right', () => {
        expect(sizeLabelChanges(['bug', 'size/M'], 'size/M')).toEqual({
            add: [],
            remove: [],
        });
    });

    test('swaps an old size label for the new one', () => {
        expect(sizeLabelChanges(['bug', 'size/S'], 'size/M')).toEqual({
            add: ['size/M'],
            remove: ['size/S'],
        });
    });

    test('keeps the right label when a second size label was added by hand', () => {
        expect(sizeLabelChanges(['size/M', 'size/S'], 'size/M')).toEqual({
            add: [],
            remove: ['size/S'],
        });
    });

    test('leaves labels that only look like size labels', () => {
        expect(sizeLabelChanges(['size/huge', 'size/S'], 'size/M')).toEqual({
            add: ['size/M'],
            remove: ['size/S'],
        });
    });
});

describe('parseNumstat', () => {
    test('reads lines, renames and binary files like GitHub does', () => {
        expect(
            parseNumstat(
                [
                    '3\t1\tsrc/a.ts',
                    '1\t0\tsrc/a.ts => lib-a.ts',
                    '2\t2\tsrc/{move.test.ts => moved.test.ts}',
                    '-\t-\timg.bin',
                    '',
                ].join('\n')
            )
        ).toEqual([
            { filename: 'src/a.ts', additions: 3, deletions: 1 },
            { filename: 'lib-a.ts', additions: 1, deletions: 0 },
            { filename: 'src/moved.test.ts', additions: 2, deletions: 2 },
            { filename: 'img.bin', additions: 0, deletions: 0 },
        ]);
    });
});
