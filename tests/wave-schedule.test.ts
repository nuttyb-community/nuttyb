import { describe, expect, test } from 'bun:test';

import { START_OPTIONS } from '@/lib/command-generator/data/configuration';
import { BASE_COMMANDS } from '@/lib/command-generator/data/configuration-mapping';
import { WAVES, type WaveId } from '@/lib/command-generator/data/waves';
import {
    buildWaveTimeline,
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
    test('every start option sets the numbers the timeline reads', () => {
        for (const start of START_OPTIONS) {
            expect(() =>
                buildWaveTimeline({ ...NO_RUSH, start })
            ).not.toThrow();
        }
    });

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

        expect(getQueenArrivalAnger({ start: 'No rush', incomeMult: 1 })).toBe(
            137
        );
        expect(
            getQueenArrivalAnger({ start: 'No rush solo', incomeMult: 1 })
        ).toBe(137);
        expect(
            getQueenArrivalAnger({ start: 'Zero grace', incomeMult: 1 })
        ).toBe(144);
    });

    test('moves the queens to a higher anger with more income', () => {
        expect(getQueenArrivalAnger({ start: 'No rush', incomeMult: 2 })).toBe(
            164
        );
        expect(getQueenArrivalAnger({ start: 'No rush', incomeMult: 5 })).toBe(
            243
        );
        expect(getQueenArrivalAnger({ start: 'No rush', incomeMult: 10 })).toBe(
            375
        );
        expect(
            getQueenArrivalAnger({ start: 'Zero grace', incomeMult: 10 })
        ).toBe(395);
    });
});

describe('Wave timeline', () => {
    const lanes = (settings: ScheduleSettings, id: WaveId) =>
        buildWaveTimeline(settings).waves.find(({ wave }) => wave.id === id)
            ?.lanes;

    test('spans to 200 with ticks, and marks the queens', () => {
        const timeline = buildWaveTimeline(NO_RUSH);
        expect(timeline.ticks).toEqual([0, 50, 100, 150, 200]);
        expect(timeline.queenAt).toBe(137);
        expect(timeline.queenLeft).toBe(68.5);
    });

    test('widens past 200 when the queens arrive later', () => {
        const timeline = buildWaveTimeline({ ...NO_RUSH, incomeMult: 10 });
        expect(timeline.ticks.at(-1)).toBe(400);
    });

    test('gives each label a lane and shares one between unlabelled windows', () => {
        expect(lanes(NO_RUSH, 'matrona')?.map((lane) => lane.text)).toEqual([
            'Matrona, Pyro 55–89',
            'Acid 60+',
            'Paralyzing 65+',
        ]);
        const kamikaze = lanes(NO_RUSH, 'air-kamikaze-t2');
        expect(kamikaze?.map((lane) => lane.text)).toEqual([
            '100–105, 112–117, 124–129',
        ]);
        expect(kamikaze?.[0].bars).toHaveLength(3);
    });

    test('cuts a window that ends past the edge, and keeps it ending', () => {
        expect(lanes(NO_RUSH, 'evolved-motort4')?.[0].bars).toEqual([
            { left: 25, width: 75, ends: true },
        ]);
        expect(lanes(NO_RUSH, 'arm-com-boss')?.[0].bars).toEqual([
            { left: 35, width: 65, ends: false },
        ]);
    });

    test('draws no bar for a window that starts past the edge', () => {
        const doombringer = lanes({ ...NO_RUSH, incomeMult: 3 }, 'doombringer');
        expect(doombringer?.[0].text).toMatch(/^\d+\+$/);
        expect(doombringer?.[0].bars).toEqual([]);
    });
});
