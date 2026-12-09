/**
 * E2E tests for lobby command generation.
 */

import { describe, expect, test } from 'bun:test';

import {
    cleanLuaPath,
    type EnabledCustomTweak,
    generateCommands,
} from '@/lib/command-generator/command-generator';
import { interpolateCommands } from '@/lib/command-generator/command-template';
import { getMappedData } from '@/lib/command-generator/configuration/mapper';
import {
    MAX_SLOT_SIZE,
    MAX_SLOTS_PER_TYPE,
} from '@/lib/command-generator/constants';
import {
    type Configuration,
    DEFAULT_CONFIGURATION,
    type EcoStyle,
    type EnabledMilitaryTiers,
} from '@/lib/command-generator/data/configuration';
import {
    BASE_COMMANDS,
    BASE_TWEAKS,
    CONFIGURATION_MAPPING,
    DEFAULT_LUA_PRIORITY,
    LUA_PRIORITIES,
} from '@/lib/command-generator/data/configuration-mapping';
import {
    getWaveFile,
    WAVE_IDS,
    WAVES,
    type WaveId,
} from '@/lib/command-generator/data/waves';
import { type LuaSource, packLuaSources } from '@/lib/command-generator/packer';
import { decode, encode } from '@/lib/encoders/base64';
import {
    extractSourceManifest,
    parseSourceManifest,
} from '@/lib/lua-utils/comment-handler';
import type { Preset } from '@/lib/presets/registry';
import { resolvePresetTweaks } from '@/lib/presets/resolver';
import type { TweakValue } from '@/types/types';

import { getBundle } from './utils/bundle';

const bundle = getBundle();
if (!bundle) {
    throw new Error('Bundle should exist. Run bun run sync to generate it.');
}
const luaFiles = bundle.files;

/**
 * Helper function to map configuration settings to expected commands and Lua files.
 * @param configuration Target configuration
 * @returns The list of expected commands and Lua file paths
 */
function mapSettingsToConfig(configuration: Configuration): string[] {
    // Interpolate any command templates in BASE_COMMANDS
    const interpolatedBaseCommands = interpolateCommands(
        BASE_COMMANDS,
        configuration
    );

    const mapped: string[] = [
        ...interpolatedBaseCommands,
        ...BASE_TWEAKS.tweakdefs,
        ...BASE_TWEAKS.tweakunits,
    ];

    // Include always-enabled base tweaks

    for (const configKey in configuration) {
        const configValue = configuration[configKey as keyof Configuration];
        const mapping = CONFIGURATION_MAPPING[configKey as keyof Configuration];
        const tweakValue = mapping.values[
            `${configValue}` as keyof typeof mapping.values
        ] as TweakValue | undefined;

        if (!tweakValue) continue;

        // Process commands
        const commands = tweakValue.command;
        if (commands && commands.length > 0) {
            mapped.push(...commands);
        }

        // Process Lua files (tweakdefs and tweakunits)
        for (const paths of [tweakValue.tweakdefs, tweakValue.tweakunits]) {
            if (paths && paths.length > 0) {
                mapped.push(...paths);
            }
        }
    }

    return mapped;
}

/**
 * Validates that Lua sources are ordered by priority group (relative order).
 * Ensures dependencies load before dependent code.
 *
 * @param sources Array of source paths extracted from commands
 */
function validatePriorityOrder(sources: string[]): void {
    let maxPriority = -1;

    for (const sourceRef of sources) {
        const cleanedPath = cleanLuaPath(sourceRef);
        const priority = LUA_PRIORITIES[cleanedPath] ?? DEFAULT_LUA_PRIORITY;

        // Priority should never decrease (monotonic non-decreasing)
        expect(priority).toBeGreaterThanOrEqual(maxPriority);
        maxPriority = Math.max(maxPriority, priority);
    }
}
describe('Configuration data integrity', () => {
    test('LUA_PRIORITIES keys are clean paths (no ~ prefix or template suffix)', () => {
        for (const key of Object.keys(LUA_PRIORITIES)) {
            expect(key).toBe(cleanLuaPath(key));
        }
    });

    test('raptor HP costs load before the fixed raptor costs that override them', () => {
        // Each wraps Spring.GetModOptions, and the last one loaded runs last
        const hpPriority = LUA_PRIORITIES['lua/raptor-hp.template.lua'];
        const fixedCostFiles = luaFiles
            .filter(
                (file) =>
                    file.data.includes('GetModOptions = function') &&
                    file.path !== 'lua/raptor-hp.template.lua'
            )
            .map((file) => file.path);

        expect(fixedCostFiles).toContain('lua/main-defs.lua');
        for (const path of fixedCostFiles) {
            expect(LUA_PRIORITIES[path]).toBeGreaterThan(hpPriority);
        }
    });

    test('every referenced Lua file has an explicit priority', () => {
        const refs = [
            ...BASE_TWEAKS.tweakdefs,
            ...BASE_TWEAKS.tweakunits,
            ...Object.values(CONFIGURATION_MAPPING).flatMap((mapping) =>
                Object.values(mapping.values).flatMap((tweakValue) => [
                    ...(tweakValue?.tweakdefs ?? []),
                    ...(tweakValue?.tweakunits ?? []),
                ])
            ),
        ];

        expect(refs.length).toBeGreaterThan(0);
        for (const ref of refs) {
            expect(LUA_PRIORITIES[cleanLuaPath(ref)]).toBeDefined();
        }
    });

    test('every tweakunits file is a plain table', () => {
        // BAR loads a tweakunits slot as `return <slot>`, so code such as a
        // do...end block fails to parse and the whole slot is skipped
        const unitRefs = [
            ...BASE_TWEAKS.tweakunits,
            ...Object.values(CONFIGURATION_MAPPING).flatMap((mapping) =>
                Object.values(mapping.values).flatMap(
                    (tweakValue) => tweakValue?.tweakunits ?? []
                )
            ),
        ];

        for (const ref of unitRefs) {
            const path = cleanLuaPath(ref);
            const code = luaFiles
                .find((file) => file.path === path)
                ?.data.replaceAll(/^(\s*--[^\n]*\n)*/g, '')
                .trimStart();
            expect({ path, start: code?.[0] }).toEqual({ path, start: '{' });
        }
    });

    test('no interpolated command contains a stray $', () => {
        const allCommands = [
            ...BASE_COMMANDS,
            ...Object.values(CONFIGURATION_MAPPING).flatMap((mapping) =>
                Object.values(mapping.values).flatMap(
                    (tweakValue) => tweakValue?.command ?? []
                )
            ),
        ];

        const interpolated = interpolateCommands(
            allCommands,
            DEFAULT_CONFIGURATION
        );
        for (const cmd of interpolated) {
            // A leading $ is a valid lobby command prefix (e.g. $welcome-message);
            // any other $ is an unconsumed template variable or a typo.
            expect(cmd.slice(1)).not.toContain('$');
        }
    });
});

describe('Command generation', () => {
    test('Default configuration generates expected commands', () => {
        const config = DEFAULT_CONFIGURATION;
        const result = generateCommands(config, luaFiles);

        // Validate slot usage statistics
        expect(result.slotUsage.tweakdefs).toBeLessThanOrEqual(
            MAX_SLOTS_PER_TYPE
        );
        expect(result.slotUsage.tweakunits).toBeLessThanOrEqual(
            MAX_SLOTS_PER_TYPE
        );

        // Derive the command text block from structured commands
        const generatedTweaks = result.commands.map((cmd) => cmd.command);

        // Decode generated tweaks to extract source references
        const tweaks = [];
        const tweakdefsSources = [];
        const tweakunitsSources = [];
        let tweakdefsCnt = 0;
        let tweakunitsCnt = 0;
        for (const generatedTweak of generatedTweaks) {
            if (!/^!bset tweakdefs|^!bset tweakunits/.test(generatedTweak)) {
                tweaks.push(generatedTweak);
                continue;
            }

            const isTweakdefs = generatedTweak.startsWith('!bset tweakdefs');
            const isTweakunits = generatedTweak.startsWith('!bset tweakunits');

            if (isTweakdefs) tweakdefsCnt++;
            if (isTweakunits) tweakunitsCnt++;
            const base64 = generatedTweak.replace(
                /^!bset tweakdefs\d* |^!bset tweakunits\d* /,
                ''
            );

            // Each command must fit within MAX_SLOT_SIZE
            expect(generatedTweak.length).toBeLessThanOrEqual(MAX_SLOT_SIZE);

            const decoded = decode(base64);
            const manifest = extractSourceManifest(decoded);
            const sourceRefs = manifest ? parseSourceManifest(manifest) : [];

            // Separate by slot type for priority validation
            if (isTweakdefs) tweakdefsSources.push(...sourceRefs);
            if (isTweakunits) tweakunitsSources.push(...sourceRefs);

            tweaks.push(...sourceRefs);
        }

        // Verify slot counts are within limits
        expect(tweakdefsCnt).toBeLessThanOrEqual(MAX_SLOTS_PER_TYPE);
        expect(tweakunitsCnt).toBeLessThanOrEqual(MAX_SLOTS_PER_TYPE);

        // Validate priority ordering (dependencies load before dependents)
        validatePriorityOrder(tweakdefsSources);
        validatePriorityOrder(tweakunitsSources);

        const expectedTweaks = mapSettingsToConfig(config);
        for (const expectedTweak of expectedTweaks) {
            expect(tweaks).toContain(expectedTweak);
        }
    });
});

describe('HP multipliers', () => {
    test('fill the HP template parameters', () => {
        const { tweakdefs } = getMappedData({
            ...DEFAULT_CONFIGURATION,
            raptorHpMult: 3,
            queenHpMult: 2.5,
        });

        expect(tweakdefs).toContain(
            'lua/raptor-hp.template.lua{HP_MULTIPLIER=3}'
        );
        expect(tweakdefs).toContain(
            'lua/queen-hp.template.lua{HP_MULTIPLIER=2.5}'
        );
    });
});

describe('T3 aide cap', () => {
    test('fills the builders template parameter', () => {
        const { tweakdefs } = getMappedData({
            ...DEFAULT_CONFIGURATION,
            t3AideCap: 40,
        });

        expect(tweakdefs).toContain(
            'lua/builders-t3.template.lua{T3_AIDE_CAP=40}'
        );
    });
});

const ecoTweaks = (ecoStyle: EcoStyle, ecoMaxTier: number, isT4Eco = false) =>
    getMappedData({
        ...DEFAULT_CONFIGURATION,
        ecoStyle,
        ecoMaxTier,
        isT4Eco,
    }).tweakdefs.filter((path) =>
        /^lua\/eco-(t3|t4|evo\.template)\.lua/.test(path)
    );

describe('Economy style', () => {
    test('T4 eco is off by default', () => {
        expect(DEFAULT_CONFIGURATION.isT4Eco).toBe(false);
    });

    test('classic uses T3 eco, and T4 eco only when it is ticked', () => {
        expect(ecoTweaks('Classic', 6)).toEqual(['lua/eco-t3.lua']);
        // Load order comes from LUA_PRIORITIES, not from this list
        expect(ecoTweaks('Classic', 6, true).sort()).toEqual([
            'lua/eco-t3.lua',
            'lua/eco-t4.lua',
        ]);
    });

    test('evolving replaces T3 and T4 eco, at the chosen max tier', () => {
        expect(ecoTweaks('Evolving', 6)).toEqual([
            'lua/eco-evo.template.lua{MAX_TIER=6}',
        ]);
        expect(ecoTweaks('Evolving', 11, true)).toEqual([
            'lua/eco-evo.template.lua{MAX_TIER=11}',
        ]);
    });
});

describe('Commander XP sharing', () => {
    const xpTweaks = (configuration: Partial<Configuration>) =>
        getMappedData({ ...DEFAULT_CONFIGURATION, ...configuration })
            .tweakdefs.filter((path) => path.includes('commander-xp-'))
            .sort();

    test('is on for Armada and off for Cortex and Legion by default', () => {
        expect(xpTweaks({})).toEqual(['lua/commanders/commander-xp-arm.lua']);
    });

    test('loads each faction file only when it is ticked', () => {
        expect(xpTweaks({ isArmComXp: false })).toEqual([]);
        expect(
            xpTweaks({ isArmComXp: true, isCorComXp: true, isLegComXp: true })
        ).toEqual([
            'lua/commanders/commander-xp-arm.lua',
            'lua/commanders/commander-xp-cor.lua',
            'lua/commanders/commander-xp-leg.lua',
        ]);
    });
});

describe('Enabled military tiers', () => {
    const militaryTemplate = 'lua/military-units.template.lua';

    test('fill the lowest enabled tier, or leave the file out when all are enabled', () => {
        const references = (enabledMilitaryTiers: EnabledMilitaryTiers) =>
            getMappedData({
                ...DEFAULT_CONFIGURATION,
                enabledMilitaryTiers,
            }).tweakdefs.filter((path) => path.startsWith(militaryTemplate));

        expect(references('T1-T3')).toEqual([]);
        expect(references('None')).toEqual([`${militaryTemplate}{MIN_TIER=4}`]);
    });

    test('load before every other tweak, so later tweaks keep the units they add', () => {
        expect(LUA_PRIORITIES[militaryTemplate]).toBe(
            Math.min(...Object.values(LUA_PRIORITIES))
        );
    });
});

describe('Extra waves', () => {
    const waveFiles = (waves: readonly WaveId[]) =>
        getMappedData({ ...DEFAULT_CONFIGURATION, waves }).tweakdefs.filter(
            (path) => path.startsWith('lua/waves/')
        );

    test('load the file of each chosen wave, and no others', () => {
        expect(waveFiles([])).toEqual([]);
        expect(waveFiles(['matrona', 'apex-tentacles-v2'])).toEqual([
            'lua/waves/matrona.lua',
            'lua/waves/apex-tentacles-v2.lua',
        ]);
        expect(waveFiles(WAVE_IDS)).toHaveLength(WAVE_IDS.length);
    });

    test('Queen Degenerative brings the Cortex disintegrator change, and only it does', () => {
        const disintegrator = 'lua/commanders/commander-disintegrator-cor.lua';
        const hasDisintegrator = (waves: readonly WaveId[]) =>
            getMappedData({
                ...DEFAULT_CONFIGURATION,
                waves,
            }).tweakdefs.includes(disintegrator);

        expect(hasDisintegrator(['queen-degenerative'])).toBe(true);
        expect(
            hasDisintegrator(
                WAVE_IDS.filter((id) => id !== 'queen-degenerative')
            )
        ).toBe(false);
    });

    test('each have a file in the bundle', () => {
        const paths = new Set(luaFiles.map((file) => file.path));
        expect(WAVES.map((wave) => wave.id)).toEqual([...WAVE_IDS]);
        for (const id of WAVE_IDS) {
            expect(paths.has(getWaveFile(id))).toBe(true);
        }
    });

    test('Apex v2 tentacles load after main-defs, which gives them a build limit of 0', () => {
        expect(
            LUA_PRIORITIES[getWaveFile('apex-tentacles-v2')]
        ).toBeGreaterThan(LUA_PRIORITIES['lua/main-defs.lua']);
    });

    const isWave = (path: string) => path.startsWith('lua/waves/');
    const tweakdefsSlots = (
        waves: readonly WaveId[],
        customTweaks?: EnabledCustomTweak[]
    ) =>
        generateCommands(
            { ...DEFAULT_CONFIGURATION, waves },
            luaFiles,
            customTweaks
        ).commands.flatMap((command) =>
            command.type === 'tweakdefs' && command.slot
                ? [command.slot.sources.map(cleanLuaPath)]
                : []
        );
    const performance = [
        'lua/effects-reduction.template.lua',
        'lua/death-effects-reduction.lua',
    ];

    test('get slots of their own, above the last slot of performance options', () => {
        const slots = tweakdefsSlots(WAVE_IDS);
        expect(slots.at(-1)).toEqual(performance);
        const waveSlots = slots.filter((sources) => sources.some(isWave));
        expect(waveSlots.flat()).toEqual(WAVE_IDS.map(getWaveFile));
        // Contiguous, right above the last slot
        expect(slots.slice(-1 - waveSlots.length, -1)).toEqual(waveSlots);

        expect(tweakdefsSlots([]).at(-1)).toEqual(performance);
    });

    test('come before preset tweaks that replace nothing and custom tweaks, so those can change wave units', () => {
        const tweak = (
            source: EnabledCustomTweak['source'],
            description: string
        ): EnabledCustomTweak => ({
            id: source === 'preset' ? 1 : 2,
            description,
            type: 'tweakdefs',
            code: encode(
                `-- ${description}\ndo\n    UnitDefs.raptor_consort.health = 1\nend`
            ),
            priority: 0,
            source,
            enabled: true,
        });

        const slots = tweakdefsSlots(WAVE_IDS, [
            tweak('preset', 'Preset tweak'),
            tweak('user', 'Custom tweak'),
        ]);
        expect(slots.slice(-3)).toEqual([
            ['preset:Preset tweak'],
            ['custom:Custom tweak'],
            performance,
        ]);
        expect(slots.at(-4)?.every(isWave)).toBe(true);
    });

    test('the packer starts a new slot at each slot break, even when the file fits', () => {
        const sources: LuaSource[] = [1, 15, 15, 20, 21].map((priority, i) => ({
            path: `lua/file${i}.lua`,
            content: `do\n    local x${i} = ${i}\nend`,
            priority,
        }));
        const slotSources = (slotBreaks?: number[]) =>
            packLuaSources(sources, 'tweakdefs', slotBreaks).commands.map(
                (command) => command.slot?.sources
            );

        expect(slotSources()).toEqual([sources.map((source) => source.path)]);
        expect(slotSources([15, 20])).toEqual([
            ['lua/file0.lua'],
            ['lua/file1.lua', 'lua/file2.lua'],
            ['lua/file3.lua', 'lua/file4.lua'],
        ]);
        // A break no file sits at starts a slot at the next file past it
        expect(slotSources([10, 30])).toEqual([
            ['lua/file0.lua'],
            [
                'lua/file1.lua',
                'lua/file2.lua',
                'lua/file3.lua',
                'lua/file4.lua',
            ],
        ]);
    });

    test('all of them together still fit the tweak slots', () => {
        const result = generateCommands(
            { ...DEFAULT_CONFIGURATION, waves: WAVE_IDS },
            luaFiles
        );
        expect(result.slotUsage.tweakdefs).toBeLessThanOrEqual(
            MAX_SLOTS_PER_TYPE
        );
    });
});

describe('Tweakunits plain table isolation', () => {
    test('Plain table tweakunits files get separate slots', () => {
        // Plain table format - starts with { after comments
        const plainTable1: LuaSource = {
            path: 'lua/commanders/evocom-arm.lua',
            content: `--NuttyB Armada Com
{
    armcom = { health = 5000 }
}`,
            priority: 1,
        };

        const plainTable2: LuaSource = {
            path: 'lua/commanders/evocom-cor.lua',
            content: `--NuttyB Cortex Com
return {
    corcom = { health = 5000 }
}`,
            priority: 1,
        };

        const result = packLuaSources([plainTable1, plainTable2], 'tweakunits');

        // Each plain table should get its own slot
        expect(result.commands.length).toBe(2);
        expect(result.slotUsage.used).toBe(2);
    });

    test('Executable code tweakunits files can be merged', () => {
        // Executable code format - uses do...end block
        const execCode1: LuaSource = {
            path: 'lua/lrpc-rebalance.lua',
            content: `--NuttyB LRPC
do
    local unitDefs = UnitDefs or {}
    table.mergeInPlace(unitDefs.armbrtha, { health = 13000 })
end`,
            priority: 6,
        };

        const execCode2: LuaSource = {
            path: 'lua/air-rework-t4.lua',
            content: `--NuttyB T4 Air
do
    local unitDefs = UnitDefs or {}
    table.mergeInPlace(unitDefs.armfepoch, { speed = 100 })
end`,
            priority: 7,
        };

        const result = packLuaSources([execCode1, execCode2], 'tweakunits');

        // Executable code files can be merged into one slot
        expect(result.commands.length).toBe(1);
        expect(result.slotUsage.used).toBe(1);
    });

    test('Mixed plain table and executable code get proper isolation', () => {
        const plainTable: LuaSource = {
            path: 'lua/main-units.lua',
            content: `--NuttyB Main Units
{
    cortron = { health = 12000 }
}`,
            priority: 0,
        };

        const execCode: LuaSource = {
            path: 'lua/lrpc-rebalance.lua',
            content: `--NuttyB LRPC
do
    local unitDefs = UnitDefs or {}
    table.mergeInPlace(unitDefs.armbrtha, { health = 13000 })
end`,
            priority: 6,
        };

        const result = packLuaSources([plainTable, execCode], 'tweakunits');

        // Plain table gets its own slot, exec code gets another
        expect(result.commands.length).toBe(2);
        expect(result.slotUsage.used).toBe(2);
    });

    test('Tweakdefs files are not affected by plain table isolation', () => {
        // Even if content looks like a plain table, tweakdefs should merge normally
        const defs1: LuaSource = {
            path: 'lua/defs1.lua',
            content: `--Defs 1
{
    somedef = { value = 1 }
}`,
            priority: 1,
        };

        const defs2: LuaSource = {
            path: 'lua/defs2.lua',
            content: `--Defs 2
{
    otherdef = { value = 2 }
}`,
            priority: 1,
        };

        const result = packLuaSources([defs1, defs2], 'tweakdefs');

        // Tweakdefs should merge regardless of format
        expect(result.commands.length).toBe(1);
        expect(result.slotUsage.used).toBe(1);
    });
});

describe('Slot comment preservation', () => {
    test('Preserves the first comment line and inserts source manifest right after it', () => {
        const source: LuaSource = {
            path: 'lua/raptor-hp.template.lua',
            content:
                '\n\n-- Raptor HP multiplier\n-- Authors: Name\ndo\n    local hp = 1.5\nend',
            priority: 1,
        };

        const result = packLuaSources([source], 'tweakdefs');
        expect(result.commands.length).toBe(1);

        const base64 = result.commands[0].command.replace(
            /^!bset tweakdefs\d* /,
            ''
        );
        const decoded = decode(base64);

        const lines = decoded.split('\n');
        expect(lines[0]).toBe('-- Raptor HP multiplier');
        expect(lines[1]).toBe('-- Source: ["lua/raptor-hp.template.lua"]');
        expect(lines[2]).toContain('local'); // Should contain minified remaining code
    });

    test('Works correctly when there is no comment line at the top', () => {
        const source: LuaSource = {
            path: 'lua/main-defs.lua',
            content: 'do\n    local x = 1\nend',
            priority: 1,
        };

        const result = packLuaSources([source], 'tweakdefs');
        expect(result.commands.length).toBe(1);

        const base64 = result.commands[0].command.replace(
            /^!bset tweakdefs\d* /,
            ''
        );
        const decoded = decode(base64);

        const lines = decoded.split('\n');
        expect(lines[0]).toBe('-- Source: ["lua/main-defs.lua"]');
        expect(lines[1]).toContain('local');
    });

    test('Merges first comment lines of multiple tweaks into a single comment line', () => {
        const source1: LuaSource = {
            path: 'lua/air-rework-t4.lua',
            content:
                '-- Air Rework T4\n-- Authors: BackBash\ndo\n    local speed = 100\nend',
            priority: 1,
        };

        const source2: LuaSource = {
            path: 'lua/lrpc-rebalance.lua',
            content: '\n\n-- LRPC Rebalance\ndo\n    local hp = 100\nend',
            priority: 2,
        };

        const result = packLuaSources([source1, source2], 'tweakdefs');
        expect(result.commands.length).toBe(1);

        const base64 = result.commands[0].command.replace(
            /^!bset tweakdefs\d* /,
            ''
        );
        const decoded = decode(base64);

        const lines = decoded.split('\n');
        expect(lines[0]).toBe('-- Air Rework T4-LRPC Rebalance');
        expect(lines[1]).toBe(
            '-- Source: ["lua/air-rework-t4.lua","lua/lrpc-rebalance.lua"]'
        );
        expect(lines[2]).toContain('local');
    });
});

describe('Command-centric structure (generateCommands)', () => {
    test('generateCommands returns properly structured commands', () => {
        const config = DEFAULT_CONFIGURATION;
        const result = generateCommands(config, luaFiles);
        const allCommands = result.commands;

        // Validate command structure contract
        for (const cmd of allCommands) {
            expect(['tweakdefs', 'tweakunits', 'command']).toContain(cmd.type);
            expect(typeof cmd.command).toBe('string');
            expect(cmd.command.length).toBeGreaterThan(0);

            // Slot presence follows type rules
            if (cmd.type === 'command') {
                expect(cmd.slot).toBeUndefined();
            } else {
                expect(cmd.slot).toBeDefined();
                expect(typeof cmd.slot!.index).toBe('number');
                expect(Array.isArray(cmd.slot!.sources)).toBe(true);
                expect(typeof cmd.slot!.content).toBe('string');
            }
        }

        // Validate slot usage counts
        const tweakdefsCmds = allCommands.filter((c) => c.type === 'tweakdefs');
        const tweakunitsCmds = allCommands.filter(
            (c) => c.type === 'tweakunits'
        );
        expect(result.slotUsage.tweakdefs).toBe(tweakdefsCmds.length);
        expect(result.slotUsage.tweakunits).toBe(tweakunitsCmds.length);
    });
});

describe('Command size validation', () => {
    test('Oversized custom tweaks are dropped gracefully', () => {
        const config = DEFAULT_CONFIGURATION;

        // Create a custom tweak with base64 code that results in command > MAX_SLOT_SIZE
        const oversizedCode = 'A'.repeat(MAX_SLOT_SIZE + 1000);
        const customTweaks: EnabledCustomTweak[] = [
            {
                id: 1,
                description: 'Oversized Tweak',
                type: 'tweakdefs',
                code: oversizedCode,
                priority: 0,
                enabled: true,
                source: 'user',
            },
        ];

        const result = generateCommands(config, luaFiles, customTweaks);

        // Should be dropped, not cause error
        expect(result.droppedCustomTweaks.length).toBe(1);
        expect(result.droppedCustomTweaks[0].description).toBe(
            'Oversized Tweak'
        );

        // All commands should still be valid
        for (const cmd of result.commands) {
            expect(cmd.command.length).toBeLessThanOrEqual(MAX_SLOT_SIZE);
        }
    });

    test('Custom tweaks fill slots up to the per-type limit', () => {
        const code = encode('-- Small tweak\nlocal x = 1');
        // More tweaks than there are slots, so the last ones must be dropped
        const customTweaks: EnabledCustomTweak[] = Array.from(
            { length: MAX_SLOTS_PER_TYPE },
            (_, i) => ({
                id: i,
                description: `Tweak ${i}`,
                type: 'tweakdefs' as const,
                code,
                priority: i,
                enabled: true,
                source: 'user' as const,
            })
        );

        const result = generateCommands(
            DEFAULT_CONFIGURATION,
            luaFiles,
            customTweaks
        );
        const slotIndices = result.commands
            .filter((cmd) => cmd.type === 'tweakdefs')
            .map((cmd) => cmd.slot!.index);

        expect(Math.max(...slotIndices)).toBe(MAX_SLOTS_PER_TYPE - 1);
        expect(new Set(slotIndices).size).toBe(MAX_SLOTS_PER_TYPE);
        expect(result.droppedCustomTweaks.length).toBeGreaterThan(0);

        // The performance options keep the last slot
        const lastSlot = result.commands.find(
            (cmd) =>
                cmd.type === 'tweakdefs' &&
                cmd.slot?.index === MAX_SLOTS_PER_TYPE - 1
        );
        expect(lastSlot?.slot?.sources.map(cleanLuaPath)).toEqual([
            'lua/effects-reduction.template.lua',
            'lua/death-effects-reduction.lua',
        ]);
        expect(lastSlot?.command).toStartWith(
            `!bset tweakdefs${MAX_SLOTS_PER_TYPE - 1} `
        );
    });

    test('Valid custom tweaks are allocated while oversized ones are dropped', () => {
        const config = DEFAULT_CONFIGURATION;
        const validCode = encode('-- Valid tweak\nlocal x = 1');
        const oversizedCode = 'A'.repeat(MAX_SLOT_SIZE + 1000);

        const customTweaks: EnabledCustomTweak[] = [
            {
                id: 1,
                description: 'Valid',
                type: 'tweakdefs',
                code: validCode,
                priority: 0,
                enabled: true,
                source: 'user',
            },
            {
                id: 2,
                description: 'Oversized',
                type: 'tweakdefs',
                code: oversizedCode,
                priority: 0,
                enabled: true,
                source: 'user',
            },
            {
                id: 3,
                description: 'Also Valid',
                type: 'tweakunits',
                code: validCode,
                priority: 0,
                enabled: true,
                source: 'user',
            },
        ];

        const result = generateCommands(config, luaFiles, customTweaks);

        expect(result.droppedCustomTweaks.length).toBe(1);
        expect(result.droppedCustomTweaks[0].description).toBe('Oversized');

        // Valid tweaks should be in the generated commands
        const allCommands = result.commands;
        const customCommands = allCommands.filter((cmd) =>
            cmd.slot?.sources.some((s) => s.startsWith('custom:'))
        );
        expect(customCommands.length).toBe(2);
    });
});

describe('Preset replacement tweaks', () => {
    test('dynamically filters out replaced built-in files based on active configuration', () => {
        // 1. Get active paths for DEFAULT_CONFIGURATION
        const activePaths = mapSettingsToConfig(DEFAULT_CONFIGURATION)
            .map((p) => cleanLuaPath(p))
            .filter((p) => p.endsWith('.lua'));

        expect(activePaths.length).toBeGreaterThanOrEqual(2);

        const singleTarget = activePaths[0];
        const multiTarget1 = activePaths[0];
        const multiTarget2 = activePaths[1];

        // 2. Dynamically construct a Preset config
        const mockPreset: Preset = {
            id: 'mock-preset',
            name: 'Mock Preset',
            description: 'Mock',
            configuration: DEFAULT_CONFIGURATION,
            presetTweaks: [
                {
                    description: 'Dynamic Single Replacement',
                    type: 'tweakdefs',
                    path: singleTarget,
                    replaces: singleTarget,
                },
                {
                    description: 'Dynamic Multi Replacement',
                    type: 'tweakdefs',
                    path: multiTarget1,
                    replaces: [multiTarget1, multiTarget2],
                },
            ],
        };

        const presetTweaks = resolvePresetTweaks(mockPreset, luaFiles);

        const result = generateCommands(
            DEFAULT_CONFIGURATION,
            luaFiles,
            presetTweaks
        );
        const allCommands = result.commands;
        const sources = allCommands.flatMap((c) => c.slot?.sources || []);

        // Assert single target is filtered out and replacement is included
        expect(sources.some((s) => cleanLuaPath(s) === singleTarget)).toBe(
            false
        );
        expect(sources.includes('preset:Dynamic Single Replacement')).toBe(
            true
        );

        // Assert multi targets are filtered out and replacement is included
        expect(sources.some((s) => cleanLuaPath(s) === multiTarget1)).toBe(
            false
        );
        expect(sources.some((s) => cleanLuaPath(s) === multiTarget2)).toBe(
            false
        );
        expect(sources.includes('preset:Dynamic Multi Replacement')).toBe(true);
    });

    test('filters out actual replaced files from dynamic preset configs', () => {
        const configs = luaFiles.filter((f) =>
            /^public\/presets\/[^/]+\/config\.json$/.test(f.path)
        );

        // Get the active paths under DEFAULT_CONFIGURATION, templates included
        const { tweakdefs, tweakunits } = getMappedData(DEFAULT_CONFIGURATION);
        const activePaths = new Set(
            [...tweakdefs, ...tweakunits].map((p) => cleanLuaPath(p))
        );

        for (const config of configs) {
            const parsed = JSON.parse(config.data) as Preset;
            const mockRemoteFiles: Record<string, string> = {};
            for (const tweak of parsed.presetTweaks || []) {
                if (tweak.path.startsWith('https://')) {
                    mockRemoteFiles[tweak.path] = '-- Mock remote code';
                }
            }
            const presetTweaks = resolvePresetTweaks(
                parsed,
                luaFiles,
                mockRemoteFiles
            );

            const result = generateCommands(
                DEFAULT_CONFIGURATION,
                luaFiles,
                presetTweaks
            );

            const allCommands = result.commands;
            const sources = allCommands.flatMap((c) => c.slot?.sources || []);

            // Assert correctness dynamically for each preset tweak
            for (const tweak of presetTweaks) {
                if (tweak.replaces) {
                    const targets = Array.isArray(tweak.replaces)
                        ? tweak.replaces
                        : [tweak.replaces];
                    const cleanTargets = targets.map((t) => cleanLuaPath(t));
                    const allTargetsActive = cleanTargets.every((t) =>
                        activePaths.has(t)
                    );

                    if (allTargetsActive) {
                        // The preset should be enabled and present
                        const hasPresetSource = sources.includes(
                            `preset:${tweak.description}`
                        );
                        expect(hasPresetSource).toBe(true);

                        // The replaced files should be filtered out
                        for (const target of cleanTargets) {
                            const hasOriginal = sources.some(
                                (s) => cleanLuaPath(s) === target
                            );
                            expect(hasOriginal).toBe(false);
                        }
                    } else {
                        // The preset should NOT be enabled/present
                        const hasPresetSource = sources.includes(
                            `preset:${tweak.description}`
                        );
                        expect(hasPresetSource).toBe(false);
                    }
                }
            }
        }
    });

    test('an empty replaces value replaces nothing', () => {
        const slotOf = (replaces?: string | string[]) => {
            const result = generateCommands(DEFAULT_CONFIGURATION, luaFiles, [
                {
                    id: 1,
                    description: 'Standalone',
                    type: 'tweakdefs',
                    code: encode('-- Standalone\ndo end'),
                    priority: 0,
                    source: 'preset',
                    enabled: true,
                    replaces,
                },
            ]);
            return result.commands.find((command) =>
                command.slot?.sources.includes('preset:Standalone')
            )?.slot;
        };

        const standalone = slotOf(undefined);
        expect(standalone?.sources).toEqual(['preset:Standalone']);
        for (const replaces of ['', [], ['']]) {
            expect(slotOf(replaces)).toEqual(standalone);
        }
    });
});
