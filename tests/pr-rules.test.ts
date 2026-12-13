/**
 * Tests for the commit and pull request rules.
 */

import { describe, expect, test } from 'bun:test';

import {
    checkCommitMessage,
    checkTitle,
    countChangedLines,
    findEmptySections,
    sizeLabel,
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
