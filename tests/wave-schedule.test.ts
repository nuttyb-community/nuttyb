import { describe, expect, test } from 'bun:test';

import { WAVES, type WaveId } from '@/lib/command-generator/data/waves';
import {
    formatWindow,
    getQueenTimeMult,
    resolveWindow,
    type ScheduleSettings,
} from '@/lib/waves/schedule';

/** A wave's windows as the configurator shows them */
function windows(id: WaveId, settings: ScheduleSettings): string[] {
    const wave = WAVES.find((candidate) => candidate.id === id);
    if (!wave) throw new Error(`No wave ${id}`);
    return wave.windows.map((window) =>
        formatWindow(resolveWindow(window, settings))
    );
}

const NO_RUSH = { queenTimeMult: 1.3, queenCount: 12, queenHpMult: 1.5 };

describe('Wave schedule', () => {
    test('reads the queen time from the start option', () => {
        expect(getQueenTimeMult('No rush')).toBe(1.3);
        expect(getQueenTimeMult('Zero grace')).toBe(1.4);
    });

    test('shows fixed and open-ended windows', () => {
        expect(windows('land-assault-raptor', NO_RUSH)).toEqual([
            '33–50',
            '51–64',
        ]);
        expect(windows('arm-com-boss', NO_RUSH)).toEqual(['70+']);
    });

    // Expected values worked out with the formulas in the wave files
    test('stretches queen-timed windows with a longer queen time', () => {
        expect(windows('mini-queen', NO_RUSH)).toEqual([
            '70–85',
            '90–105',
            '110–125',
        ]);
        expect(windows('matrona', NO_RUSH)[0]).toBe('55–89');

        const zeroGrace = { ...NO_RUSH, queenTimeMult: 1.4 };
        expect(windows('mini-queen', zeroGrace)[2]).toBe('116–134');
        expect(windows('matrona', zeroGrace)[0]).toBe('55–92');
    });

    test('times the Doombringer from queen time, count and health', () => {
        expect(windows('doombringer', NO_RUSH)).toEqual(['184+']);
        expect(windows('doombringer', { ...NO_RUSH, queenCount: 42 })).toEqual([
            '203+',
        ]);
        expect(
            windows('doombringer', {
                queenTimeMult: 1.4,
                queenCount: 30,
                queenHpMult: 2,
            })
        ).toEqual(['216+']);
    });
});
