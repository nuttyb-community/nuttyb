/**
 * Which commands and Lua files each setting maps to.
 */

import { describe, expect, test } from 'bun:test';

import { getMappedData } from '@/lib/command-generator/configuration/mapper';
import {
    type Configuration,
    DEFAULT_CONFIGURATION,
    type EcoStyle,
    type EnabledMilitaryTiers,
} from '@/lib/command-generator/data/configuration';
import { LUA_PRIORITIES } from '@/lib/command-generator/data/configuration-mapping';
import { WAVE_IDS, type WaveId } from '@/lib/command-generator/data/waves';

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
});
