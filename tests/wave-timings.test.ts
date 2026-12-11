/**
 * Runs each wave file from the bundle in a Lua VM, with the lobby settings the
 * configurator generates, and checks that the anger windows it gives its
 * units are the ones the Extra Waves section shows.
 */

import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';

import { LuaFactory } from 'wasmoon';

import { generateCommands } from '@/lib/command-generator/command-generator';
import { getMappedData } from '@/lib/command-generator/configuration/mapper';
import {
    type Configuration,
    DEFAULT_CONFIGURATION,
    NUMBER_RANGES,
    START_OPTIONS,
} from '@/lib/command-generator/data/configuration';
import {
    getWaveFile,
    WAVE_IDS,
    WAVES,
    type WaveId,
} from '@/lib/command-generator/data/waves';
import { resolveLuaReference } from '@/lib/command-generator/interpolator';
import { sanitizeConfiguration } from '@/lib/configuration-storage/storage';
import { formatWindow, resolveWindow } from '@/lib/waves/schedule';

import { getBundle } from './utils/bundle';

const bundle = getBundle();
if (!bundle) {
    throw new Error('Bundle should exist. Run bun run sync to generate it.');
}
const luaFileMap = new Map(bundle.files.map((file) => [file.path, file.data]));
const luaFactory = new LuaFactory();

/**
 * Whether a wave file sets its own anger windows. One that doesn't leaves the
 * timing to BAR, like the Apex tentacles, which BAR's turret spawner places.
 */
const setsAnger = (id: WaveId) =>
    luaFileMap.get(getWaveFile(id))?.includes('squadminanger') ?? false;

/** BAR's table helpers, its units as the wave files see them, and a runner */
const HARNESS = `
function table.copy(t)
    local copy = {}
    for k, v in pairs(t) do
        copy[k] = type(v) == 'table' and table.copy(v) or v
    end
    return copy
end

function table.merge(target, data)
    local new = table.copy(target)
    for k, v in pairs(data) do
        if type(new[k]) == 'table' and type(v) == 'table' then
            new[k] = table.merge(new[k], v)
        else
            new[k] = type(v) == 'table' and table.copy(v) or v
        end
    end
    return new
end

function table.mergeInPlace(target, data)
    for k, v in pairs(data) do
        if type(v) == 'table' and type(target[k]) == 'table' then
            table.mergeInPlace(target[k], v)
        else
            target[k] = v
        end
    end
    return target
end

-- A table that makes an entry the first time one is read
local function autoTable(newEntry)
    return setmetatable({}, {
        __index = function(t, key)
            local entry = newEntry()
            rawset(t, key, entry)
            return entry
        end,
    })
end

-- Any unit a wave file reads exists, with any weapon, so new waves need
-- nothing added here
local function newUnitDef()
    return {
        health = 1000,
        metalcost = 100,
        customparams = {},
        weapondefs = autoTable(function() return {} end),
        weapons = {},
    }
end

-- BAR values the timing depends on: doombringer.lua reads the queen HP
-- multiplier off the Epic queen's health, which is BAR's times the queen HP
-- tweak's
local BAR_HEALTH = {
    raptor_queen_epic = 1875000,
}

-- 12 players, Gaia and the raptors
local TEAMS = {}
for i = 1, 14 do
    TEAMS[i] = i - 1
end

-- BAR's globals, as a tweakdefs file sees them in a Raptors game
local function setUpGame(modOptions, unitDefs)
    local gametype = {
        IsRaptors = function() return true end,
        IsScavengers = function() return false end,
    }
    Spring = {
        GetModOptions = function() return modOptions end,
        GetTeamList = function() return TEAMS end,
        Utilities = { Gametype = gametype },
    }
    BAR = { Utilities = { Gametype = gametype } }
    UnitDefs = unitDefs
end

-- Runs a wave file in a game without any units, and counts the units it adds
function countUnitsAddedWithoutBarUnits(waveSource)
    setUpGame({}, {})
    assert(load(waveSource, '=wave'))()
    local count = 0
    for _ in pairs(UnitDefs) do
        count = count + 1
    end
    return count
end

-- Runs the queen HP tweak and a wave file on fresh units, and lists the
-- anger windows of the raptor squads they set up as "min:max"
function runWave(queenHpSource, waveSource, modOptions)
    setUpGame(modOptions, autoTable(newUnitDef))
    for name, health in pairs(BAR_HEALTH) do
        UnitDefs[name].health = health
    end

    assert(load(queenHpSource, '=queen-hp'))()
    assert(load(waveSource, '=wave'))()

    local windows = {}
    for _, def in pairs(UnitDefs) do
        local params = def.customparams or {}
        if params.raptorcustomsquad then
            windows[#windows + 1] = string.format(
                '%d:%d',
                params.raptorsquadminanger,
                params.raptorsquadmaxanger
            )
        end
    end
    return table.concat(windows, ' ')
end
`;

/** The lobby settings the configurator's commands set, as a Lua table */
function getModOptions(configuration: Configuration): string {
    const options = new Map<string, string>();
    const { commands } = generateCommands(configuration, bundle?.files ?? []);
    for (const { command } of commands) {
        const words = command.split(' ');
        if (!words[0]?.startsWith('!')) continue;
        if (words[0].toLowerCase() === '!bset') words.shift();
        else words[0] = words[0].slice(1);

        const [name, value] = words;
        if (!name || value === undefined || name.startsWith('tweak')) continue;
        // Later commands win, as in the lobby
        if (/^\w+$/.test(name) && /^[\w.-]+$/.test(value)) {
            options.set(name, value);
        }
    }
    const fields = [...options].map(([name, value]) => `${name} = '${value}'`);
    return `{ ${fields.join(', ')} }`;
}

/** A wave's windows as "matrona 55–89", "matrona 60+", sorted, once each */
const toWindowList = (
    id: WaveId,
    windows: { from: number; to: number | null }[]
) => [
    ...new Set(
        windows.map(
            (window) => `${id} ${formatWindow({ label: '', ...window })}`
        )
    ),
];

/** Every wave's windows as its Lua file sets them */
async function getLuaWindows(configuration: Configuration): Promise<string[]> {
    const queenHpReference = getMappedData(configuration).tweakdefs.find(
        (reference) => reference.startsWith('lua/queen-hp.template.lua')
    );
    if (!queenHpReference) throw new Error('No queen HP tweak');

    const lua = await luaFactory.createEngine();
    try {
        await lua.doString(HARNESS);
        lua.global.set(
            'QUEEN_HP_SOURCE',
            resolveLuaReference(queenHpReference, luaFileMap)
        );
        const modOptions = getModOptions(configuration);

        const result: string[] = [];
        for (const wave of WAVES) {
            const source = luaFileMap.get(getWaveFile(wave.id));
            if (!source) throw new Error(`${getWaveFile(wave.id)} not found`);
            lua.global.set('WAVE_SOURCE', source);
            const list = (await lua.doString(
                `return runWave(QUEEN_HP_SOURCE, WAVE_SOURCE, ${modOptions})`
            )) as string;
            const windows = toWindowList(
                wave.id,
                list
                    .split(' ')
                    .filter(Boolean)
                    .map((window) => {
                        const [from, to] = window.split(':').map(Number);
                        // BAR treats 1000 as no end: anger stops at 999
                        return { from, to: to >= 1000 ? null : to };
                    })
            );
            result.push(...windows.sort());
        }
        return result;
    } finally {
        lua.global.close();
    }
}

/** Every wave's windows as the Extra Waves section shows them */
function getConfiguratorWindows(configuration: Configuration): string[] {
    return WAVES.filter((wave) => setsAnger(wave.id)).flatMap((wave) =>
        toWindowList(
            wave.id,
            wave.windows.map((window) => resolveWindow(window, configuration))
        ).sort()
    );
}

const PRESETS_DIR = './public/presets';

const presetCases: [string, Configuration][] = fs
    .readdirSync(PRESETS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
        const preset = JSON.parse(
            fs.readFileSync(
                path.join(PRESETS_DIR, entry.name, 'config.json'),
                'utf8'
            )
        ) as { configuration?: unknown };
        return [
            `${entry.name} preset`,
            sanitizeConfiguration(preset.configuration),
        ];
    });

// The ends of each setting's range, for every start
const rangeCases: [string, Configuration][] = START_OPTIONS.flatMap(
    (start): [string, Configuration][] => [
        [
            `${start}, lowest income, one weak queen`,
            {
                ...DEFAULT_CONFIGURATION,
                start,
                incomeMult: NUMBER_RANGES.incomeMult.min,
                queenCount: NUMBER_RANGES.queenCount.min,
                queenHpMult: NUMBER_RANGES.queenHpMult.min,
            },
        ],
        [
            `${start}, income 2.5, 30 queens at 2x health`,
            {
                ...DEFAULT_CONFIGURATION,
                start,
                incomeMult: 2.5,
                queenCount: 30,
                queenHpMult: 2,
            },
        ],
        [
            `${start}, highest income, 100 strongest queens`,
            {
                ...DEFAULT_CONFIGURATION,
                start,
                incomeMult: NUMBER_RANGES.incomeMult.max,
                queenCount: NUMBER_RANGES.queenCount.max,
                queenHpMult: NUMBER_RANGES.queenHpMult.max,
            },
        ],
    ]
);

describe('Wave timings', () => {
    test('every wave file is in the Extra Waves list', () => {
        const waveFiles = bundle.files
            .map((file) => file.path)
            .filter((filePath) => /^lua\/waves\/[^/]+\.lua$/.test(filePath));
        expect(waveFiles.sort()).toEqual(
            WAVES.map((wave) => getWaveFile(wave.id)).sort()
        );
    });

    // Matrona copies BAR's electric matriarch, and Matriarchs removes its EMP
    // goo; waves load in WAVE_IDS order
    test('the Matrona wave loads before the Matriarchs wave', () => {
        expect(WAVE_IDS.indexOf('matrona')).toBeLessThan(
            WAVE_IDS.indexOf('matriarchs')
        );
    });

    // Waves share tweakdefs slots, so an error in one would stop the others
    test.each(WAVES.map((wave) => wave.id))(
        '%s skips the units BAR does not have, without an error',
        async (id) => {
            const lua = await luaFactory.createEngine();
            try {
                await lua.doString(HARNESS);
                lua.global.set('WAVE_SOURCE', luaFileMap.get(getWaveFile(id)));
                expect(
                    await lua.doString(
                        'return countUnitsAddedWithoutBarUnits(WAVE_SOURCE)'
                    )
                ).toBe(0);
            } finally {
                lua.global.close();
            }
        }
    );

    test.each([...presetCases, ...rangeCases])(
        'the configurator shows the windows the wave files set: %s',
        async (_, configuration) => {
            expect(await getLuaWindows(configuration)).toEqual(
                getConfiguratorWindows(configuration)
            );
        }
    );
});
