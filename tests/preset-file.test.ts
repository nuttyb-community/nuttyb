import { describe, expect, test } from 'bun:test';

import { DEFAULT_CONFIGURATION } from '@/lib/command-generator/data/configuration';
import { sanitizeConfiguration } from '@/lib/configuration-storage/storage';
import {
    importPresetFiles,
    parsePresetFile,
    parsePresetsFile,
    parseSavedPreset,
    serializePreset,
    serializePresets,
    toNewPresets,
} from '@/lib/presets/preset-file';
import { type Preset, parseBuiltInPresets } from '@/lib/presets/registry';

describe('parsePresetFile', () => {
    test('reads a valid preset and sanitizes its settings', () => {
        const result = parsePresetFile(
            JSON.stringify({
                name: 'Mine',
                configuration: { queenCount: 6, unknownKey: true },
                presetTweaks: [
                    {
                        description: 'T3 eco',
                        type: 'tweakdefs',
                        path: 'lua/eco-t3.lua',
                    },
                ],
            })
        );

        expect(result).toEqual({
            preset: {
                name: 'Mine',
                description: '',
                configuration: { ...DEFAULT_CONFIGURATION, queenCount: 6 },
                presetTweaks: [
                    {
                        description: 'T3 eco',
                        type: 'tweakdefs',
                        path: 'lua/eco-t3.lua',
                    },
                ],
            },
        });
    });

    test('rejects broken JSON, nameless files and untrusted hosts', () => {
        expect(parsePresetFile('{')).toEqual({
            error: 'The file is damaged or not a preset file.',
        });
        expect(parsePresetFile('{}')).toEqual({
            error: 'The file has no preset name, so it is not a preset.',
        });
        expect(
            parsePresetFile(
                JSON.stringify({
                    name: 'Evil',
                    presetTweaks: [{ path: 'https://evil.example.com/x.lua' }],
                })
            )
        ).toEqual({
            error: '"Evil" loads a custom tweak from a host that is not allowed. Use a raw GitHub or Gist link (https).',
        });
    });
});

const saved: Preset[] = [
    {
        id: 'a',
        name: 'Mine',
        description: 'Six queens',
        configuration: { ...DEFAULT_CONFIGURATION, queenCount: 6 },
        presetTweaks: [
            {
                description: 'T3 eco',
                type: 'tweakdefs',
                path: 'lua/eco-t3.lua',
                replaces: ['lua/eco-t3.lua'],
            },
        ],
    },
    {
        id: 'b',
        name: 'Other',
        description: '',
        configuration: { ...DEFAULT_CONFIGURATION, isT4Eco: true },
        presetTweaks: [],
    },
];

let nextId = 0;
const createId = () => `new-${++nextId}`;

describe('Preset files', () => {
    test('all saved presets round-trip through one file', () => {
        const result = parsePresetsFile(serializePresets(saved));
        if ('error' in result) throw new Error(result.error);

        const { presets, skipped } = toNewPresets(result.presets, [], createId);
        expect(skipped).toBe(0);
        expect(presets.map(({ id: _, ...rest }) => rest)).toEqual(
            saved.map(({ id: _, ...rest }) => rest)
        );
        // New ids, so they never clash with saved presets
        expect(presets.map((p) => p.id)).not.toContain('a');
    });

    test('a single preset file imports as one preset', () => {
        const result = parsePresetsFile(serializePreset(saved[0]));
        expect(result).toEqual({
            presets: [
                {
                    name: 'Mine',
                    description: 'Six queens',
                    configuration: saved[0].configuration,
                    presetTweaks: saved[0].presetTweaks ?? [],
                },
            ],
        });
    });

    test('a saved preset counts as saved whatever its settings order', () => {
        const reordered = {
            ...saved[1],
            configuration: Object.fromEntries(
                Object.entries(saved[1].configuration).toReversed()
            ),
        } as Preset;
        const result = parsePresetsFile(serializePresets([saved[1]]));
        if ('error' in result) throw new Error(result.error);

        expect(
            toNewPresets(result.presets, [reordered], createId).skipped
        ).toBe(1);
    });

    test('presets already saved, or listed twice, are skipped', () => {
        const result = parsePresetsFile(
            serializePresets([saved[0], saved[1], saved[1]])
        );
        if ('error' in result) throw new Error(result.error);

        const { presets, skipped } = toNewPresets(
            result.presets,
            [saved[0]],
            createId
        );
        expect(presets.map((p) => p.name)).toEqual(['Other']);
        expect(skipped).toBe(2);
    });

    test('a preset without settings gets the default configuration', () => {
        const result = parsePresetsFile(JSON.stringify({ name: 'Bare' }));
        if ('error' in result) throw new Error(result.error);

        const [preset] = toNewPresets(result.presets, [], createId).presets;
        expect(preset.configuration).toEqual(DEFAULT_CONFIGURATION);
        expect(preset.presetTweaks).toEqual([]);
    });

    test('tweaks are cleaned up: types, trimmed paths and empty replaces', () => {
        const result = parsePresetsFile(
            JSON.stringify({
                name: 'Messy',
                presetTweaks: [
                    { type: 'bogus', path: ' lua/eco-t3.lua ', replaces: '' },
                    {
                        type: 'tweakunits',
                        path: 'lua/main-units.lua',
                        replaces: ['', 'lua/main-units.lua'],
                    },
                    {
                        path: 'lua/main-defs.lua',
                        replaces: 'lua/main-defs.lua',
                    },
                ],
            })
        );
        expect(result).toEqual({
            presets: [
                {
                    name: 'Messy',
                    description: '',
                    configuration: undefined,
                    presetTweaks: [
                        {
                            description: '',
                            type: 'tweakdefs',
                            path: 'lua/eco-t3.lua',
                        },
                        {
                            description: '',
                            type: 'tweakunits',
                            path: 'lua/main-units.lua',
                            replaces: ['lua/main-units.lua'],
                        },
                        {
                            description: '',
                            type: 'tweakdefs',
                            path: 'lua/main-defs.lua',
                            replaces: ['lua/main-defs.lua'],
                        },
                    ],
                },
            ],
        });
    });

    test('rejects the whole file when any preset in it is broken', () => {
        expect(parsePresetsFile('{')).toEqual({
            error: 'The file is damaged or not a preset file.',
        });
        expect(parsePresetsFile('{"presets": []}')).toEqual({
            error: 'The file has no presets.',
        });
        expect(parsePresetsFile('{}')).toEqual({
            error: 'The file has no preset name, so it is not a preset.',
        });
        expect(
            parsePresetsFile(
                JSON.stringify({ presets: [{ name: 'Fine' }, { name: '' }] })
            )
        ).toEqual({ error: 'Preset 2 has no name.' });
        expect(
            parsePresetsFile(
                JSON.stringify({
                    presets: [
                        {
                            name: 'Evil',
                            presetTweaks: [
                                { path: 'https://evil.example.com/x.lua' },
                            ],
                        },
                    ],
                })
            )
        ).toEqual({
            error: '"Evil" loads a custom tweak from a host that is not allowed. Use a raw GitHub or Gist link (https).',
        });
        expect(
            parsePresetsFile(
                JSON.stringify({ name: 'Pathless', presetTweaks: [{}] })
            )
        ).toEqual({ error: '"Pathless" has a custom tweak with no path.' });
    });

    test('the preset form points a file of several presets to Import', () => {
        const error = {
            error: 'This file has several presets. To add them all, use Import next to New preset.',
        };
        expect(parsePresetFile(serializePresets(saved))).toEqual(error);
        // A list of one is just that preset
        expect(parsePresetFile(serializePresets([saved[0]]))).toEqual(
            parsePresetFile(serializePreset(saved[0]))
        );
    });
});

describe('importPresetFiles', () => {
    test('adds new presets, skips saved ones and names broken files', () => {
        const files = [
            { name: 'all.json', text: serializePresets(saved) },
            { name: 'broken.json', text: '{' },
        ];
        const { presets, summary } = importPresetFiles(
            files,
            [saved[0]],
            createId
        );

        expect(presets.map((p) => p.name)).toEqual(['Other']);
        expect(summary).toEqual({
            added: 1,
            skipped: 1,
            errors: ['broken.json: The file is damaged or not a preset file.'],
        });
        // One file needs no name in its error
        expect(
            importPresetFiles([files[1]], [], createId).summary.errors
        ).toEqual(['The file is damaged or not a preset file.']);
    });
});

describe('parseSavedPreset', () => {
    test('updates old settings, drops scripts that cannot load, never built in', () => {
        const stored = {
            id: 'old',
            name: 'Old',
            description: '',
            configuration: { challenges: 'Mini Bosses' },
            presetTweaks: [
                {
                    description: 'Kept',
                    type: 'tweakdefs',
                    path: 'lua/eco-t3.lua',
                    replaces: 'lua/eco-t3.lua',
                },
                { description: 'No path' },
                { path: 'https://evil.example.com/x.lua' },
            ],
            isBuiltIn: true,
        } as unknown as Preset;

        const preset = parseSavedPreset(stored);

        expect(preset.configuration).toEqual(
            sanitizeConfiguration({ challenges: 'Mini Bosses' })
        );
        expect(preset.configuration.waves).toContain('matrona');
        expect(preset.presetTweaks).toEqual([
            {
                description: 'Kept',
                type: 'tweakdefs',
                path: 'lua/eco-t3.lua',
                replaces: ['lua/eco-t3.lua'],
            },
        ]);
        expect(preset.isBuiltIn).toBe(false);
    });
});

describe('parseBuiltInPresets', () => {
    const file = (folder: string, preset: object) => ({
        path: `public/presets/${folder}/config.json`,
        data: JSON.stringify(preset),
    });

    test('names presets by folder, difficulty ones first, the rest by name', () => {
        const presets = parseBuiltInPresets([
            file('zeta', { name: 'Zeta', configuration: {} }),
            file('hard', { name: 'Hard', configuration: { queenCount: 20 } }),
            file('alpha', { name: 'Alpha', configuration: {} }),
            file('default', { name: 'Normal', configuration: {} }),
            file('hidden', { name: 'Hidden', status: 'disabled' }),
            file('broken', { configuration: {} }),
            { path: 'lua/main-defs.lua', data: '-- not a preset' },
        ]);

        expect(presets.map(({ id }) => id)).toEqual([
            'default',
            'hard',
            'alpha',
            'zeta',
        ]);
        expect(presets[1].configuration).toEqual({
            ...DEFAULT_CONFIGURATION,
            queenCount: 20,
        });
        expect(presets.every((preset) => preset.isBuiltIn)).toBe(true);
    });
});
