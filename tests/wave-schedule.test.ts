import { describe, expect, test } from 'bun:test';

import { BASE_COMMANDS } from '@/lib/command-generator/data/configuration-mapping';
import { WAVES, type WaveId } from '@/lib/command-generator/data/waves';
import {
    formatWindow,
    getQueenArrivalAnger,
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

const NO_RUSH: ScheduleSettings = {
    start: 'No rush',
    incomeMult: 1,
    queenCount: 12,
    queenHpMult: 1.5,
};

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

        const zeroGrace: ScheduleSettings = { ...NO_RUSH, start: 'Zero grace' };
        expect(windows('mini-queen', zeroGrace)[2]).toBe('116–134');
        expect(windows('matrona', zeroGrace)[0]).toBe('55–92');
    });

    // Expected values from running lua/waves/doombringer.lua with these settings
    test('times the Doombringer after the queens, by count and health', () => {
        expect(windows('doombringer', NO_RUSH)).toEqual(['193+']);
        expect(windows('doombringer', { ...NO_RUSH, queenCount: 42 })).toEqual([
            '213+',
        ]);
        const zeroGrace: ScheduleSettings = {
            start: 'Zero grace',
            incomeMult: 1,
            queenCount: 30,
            queenHpMult: 2,
        };
        expect(windows('doombringer', zeroGrace)).toEqual(['223+']);
    });

    test('moves the Doombringer with income, as the queens move', () => {
        // Insane's queens and health
        const insane = { ...NO_RUSH, queenCount: 100, queenHpMult: 2 };
        expect(windows('doombringer', insane)).toEqual(['243+']);
        expect(windows('doombringer', { ...insane, incomeMult: 10 })).toEqual([
            '664+',
        ]);
        expect(
            windows('doombringer', {
                start: 'Zero grace',
                incomeMult: 5,
                queenCount: 30,
                queenHpMult: 2,
            })
        ).toEqual(['396+']);
    });

    test('keeps the Doombringer within the anger BAR reaches', () => {
        expect(
            windows('doombringer', {
                start: 'No rush',
                incomeMult: 10,
                queenCount: 100,
                queenHpMult: 10,
            })
        ).toEqual(['999+']);
    });

    // Expected values from stepping raptor_spawner_defense.lua's anger update
    test('places the queens where BAR hatches them', () => {
        // The queen marker assumes Epic difficulty
        expect(BASE_COMMANDS).toContain('!raptor_difficulty epic');

        expect(getQueenArrivalAnger('No rush', 1)).toBe(137);
        expect(getQueenArrivalAnger('No rush solo', 1)).toBe(137);
        expect(getQueenArrivalAnger('Zero grace', 1)).toBe(144);
    });

    test('moves the queens to a higher anger with more income', () => {
        expect(getQueenArrivalAnger('No rush', 2)).toBe(164);
        expect(getQueenArrivalAnger('No rush', 5)).toBe(243);
        expect(getQueenArrivalAnger('No rush', 10)).toBe(375);
        expect(getQueenArrivalAnger('Zero grace', 10)).toBe(395);
    });
});
