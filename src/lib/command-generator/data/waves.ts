/**
 * Extra waves: one Lua file each in lua/waves/, listed by when they start.
 */
export const WAVE_IDS = [
    'hive-assault-basic',
    'land-swarmer-t3',
    'air-scout-t2',
    'land-assault-raptor',
    'evolved-motort4',
    'hive-assault-heavy',
    'matrona',
    'apex-tentacles-v2',
    'mini-queen',
    'arm-com-boss',
    'queen-degenerative',
    'hive-assault-superheavy',
    'consort',
    'air-kamikaze-t2',
    'matriarchs',
    'doombringer',
] as const;

export type WaveId = (typeof WAVE_IDS)[number];

/**
 * An anger value as a wave file sets it: a number is fixed; `{ q }` is
 * queen-timed and stretches with `raptor_queentimemult` (`minus` is taken off
 * after stretching); `'doom'` is the Doombringer's own formula.
 */
export type WaveBound = number | { q: number; minus?: number } | 'doom';

/** When a wave spawns. Without `to`, it lasts for the rest of the game. */
export interface WaveWindow {
    label?: string;
    from: WaveBound;
    to?: WaveBound;
}

export interface Wave {
    id: WaveId;
    name: string;
    description: string;
    windows: readonly WaveWindow[];
}

export const WAVES: readonly Wave[] = [
    {
        id: 'hive-assault-basic',
        name: 'Hive assault',
        description: 'Squads of 25 basic hive assault raptors',
        windows: [{ from: 0, to: 40 }],
    },
    {
        id: 'land-swarmer-t3',
        name: 'T3 swarmers',
        description: 'Squads of 25',
        windows: [{ from: 0, to: 40 }],
    },
    {
        id: 'air-scout-t2',
        name: 'T2 air scouts',
        description: 'Squads of 25, often picked',
        windows: [{ from: 20, to: 26 }],
    },
    {
        id: 'land-assault-raptor',
        name: 'T4 land assault raptors',
        description: 'T4 raiders: v2 one at a time, then v1 in pairs',
        windows: [
            { label: 'v2', from: 33, to: 50 },
            { label: 'v1', from: 51, to: 64 },
        ],
    },
    {
        id: 'evolved-motort4',
        name: 'T4 evolved artillery',
        description: 'Special squads of 12 that shell from 2500 away',
        windows: [{ from: 50, to: 300 }],
    },
    {
        id: 'hive-assault-heavy',
        name: 'Heavy hive assault',
        description: 'Squads of 25',
        windows: [{ from: 55, to: 70 }],
    },
    {
        id: 'matrona',
        name: 'Matronas',
        description: 'Stronger copies of the four matriarchs',
        windows: [
            { label: 'Matrona, Pyro', from: 55, to: { q: 90, minus: 1 } },
            { label: 'Acid', from: 60 },
            { label: 'Paralyzing', from: 65 },
        ],
    },
    {
        id: 'apex-tentacles-v2',
        name: 'Apex v2 tentacles',
        description:
            "BAR's high-arc Apex turrets, which NuttyB otherwise turns off. BAR places them, with its own stats. They can hit anywhere on the map.",
        windows: [
            { label: 'Basic', from: 60 },
            { label: 'Acid, EMP, brood', from: 75 },
        ],
    },
    {
        id: 'mini-queen',
        name: 'Queenlings',
        description: 'Three mini-queens that take turns',
        windows: [
            { label: 'Prima', from: 70, to: { q: 85 } },
            { label: 'Secunda', from: { q: 90 }, to: { q: 105 } },
            { label: 'Tertia', from: { q: 110 }, to: { q: 125 } },
        ],
    },
    {
        id: 'arm-com-boss',
        name: 'Arm Com Boss',
        description: 'An Armada boss commander that fights for the raptors',
        windows: [{ from: 70 }],
    },
    {
        id: 'queen-degenerative',
        name: 'Queen Degenerative',
        description:
            "Boss queens in pairs, up to 3 at once. Also changes the level 4 Cortex commander's disintegrator: less damage to queens, more to everything else.",
        windows: [{ from: 70, to: 150 }],
    },
    {
        id: 'hive-assault-superheavy',
        name: 'Superheavy hive assault',
        description: 'Squads of 25',
        windows: [{ from: 80, to: 85 }],
    },
    {
        id: 'consort',
        name: 'Raptor Consort',
        description: 'A penguin king with laser eyes and snowball barrages',
        windows: [{ from: { q: 85 } }],
    },
    {
        id: 'air-kamikaze-t2',
        name: 'T2 kamikaze flyers',
        description: 'Squads of 55',
        windows: [
            { from: 100, to: 105 },
            { from: 112, to: 117 },
            { from: 124, to: 129 },
        ],
    },
    {
        id: 'matriarchs',
        name: 'Matriarch squads',
        description:
            "Special squads of 30 of each of the four matriarchs. BAR's paralyzing matriarch loses its EMP goo everywhere.",
        windows: [{ from: 105, to: 135 }],
    },
    {
        id: 'doombringer',
        name: 'Doombringer',
        description:
            'Backs up the queens late in the game; comes sooner with fewer queens',
        windows: [{ from: 'doom' }],
    },
];

/** The Lua file that adds a wave */
export function getWaveFile(id: WaveId): string {
    return `lua/waves/${id}.lua`;
}

/** Puts waves in the order WAVE_IDS lists them, once each */
function sortWaves(ids: readonly WaveId[]): WaveId[] {
    return WAVE_IDS.filter((id) => ids.includes(id));
}

/** The five waves of the original Mini Bosses challenge */
export const MINI_BOSSES_WAVES: readonly WaveId[] = sortWaves([
    'land-assault-raptor',
    'matrona',
    'mini-queen',
    'consort',
    'doombringer',
]);

/**
 * The waves each option of the former Challenges setting turned on, so
 * configurations saved with it keep their waves.
 */
export const CHALLENGE_WAVES: Readonly<Record<string, readonly WaveId[]>> = {
    None: [],
    'Mini Bosses': MINI_BOSSES_WAVES,
    'Mini Bosses Extended': sortWaves([...MINI_BOSSES_WAVES, 'arm-com-boss']),
    'Experimental Wave Challenge': sortWaves([
        'hive-assault-basic',
        'land-swarmer-t3',
        'air-scout-t2',
        'evolved-motort4',
        'hive-assault-heavy',
        'hive-assault-superheavy',
        'air-kamikaze-t2',
        'matriarchs',
        'queen-degenerative',
    ]),
};
