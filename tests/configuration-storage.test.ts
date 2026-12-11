/**
 * Tests for configuration sanitization against untrusted/unknown input.
 */

import { describe, expect, test } from 'bun:test';

import { getMappedData } from '@/lib/command-generator/configuration/mapper';
import {
    type Configuration,
    DEFAULT_CONFIGURATION,
} from '@/lib/command-generator/data/configuration';
import { sanitizeConfiguration } from '@/lib/configuration-storage/storage';

describe('sanitizeConfiguration', () => {
    test('returns defaults for null', () => {
        expect(sanitizeConfiguration(null)).toEqual(DEFAULT_CONFIGURATION);
    });

    test('returns defaults for undefined', () => {
        expect(sanitizeConfiguration(undefined)).toEqual(DEFAULT_CONFIGURATION);
    });

    test('returns defaults for a string', () => {
        expect(sanitizeConfiguration('not an object')).toEqual(
            DEFAULT_CONFIGURATION
        );
    });

    test('returns defaults for an array', () => {
        expect(sanitizeConfiguration([1, 2, 3])).toEqual(DEFAULT_CONFIGURATION);
    });

    test('drops unknown keys and keeps known valid ones', () => {
        const result = sanitizeConfiguration({
            // Removed in favour of the HP and difficulty-tweak settings
            presetDifficulty: 'Hard',
            raptorHpMult: 3,
            bogusKey: 42,
        });

        expect(result).not.toHaveProperty('bogusKey');
        expect(result).not.toHaveProperty('presetDifficulty');
        expect(result).toEqual({
            ...DEFAULT_CONFIGURATION,
            raptorHpMult: 3,
        });
    });

    test('replaces invalid enum values with the default', () => {
        const result = sanitizeConfiguration({
            gameMap: 'Not A Map',
            enabledMilitaryTiers: 'T4',
            ecoStyle: 'Hybrid',
            effectsReduction: 'Max',
            // Valid before the evolving tiers started at T4
            ecoMaxTier: 0,
        });
        expect(result).toEqual(DEFAULT_CONFIGURATION);
    });

    test('replaces wrong-typed values with the default', () => {
        const result = sanitizeConfiguration({ queenCount: 'twelve' });
        expect(result.queenCount).toBe(DEFAULT_CONFIGURATION.queenCount);
    });

    test('brings numbers into their range, whole where they must be', () => {
        expect(
            sanitizeConfiguration({
                queenCount: 1000,
                raptorHpMult: -5,
                incomeMult: 0,
                t3AideCap: 2.4,
            })
        ).toEqual({
            ...DEFAULT_CONFIGURATION,
            queenCount: 100,
            raptorHpMult: 0.1,
            incomeMult: 0.1,
            t3AideCap: 2,
        });
    });

    test('passes a fully valid config through unchanged', () => {
        const validConfig: Configuration = {
            ...DEFAULT_CONFIGURATION,
            waves: ['matrona', 'apex-tentacles-v2', 'doombringer'],
            gameMap: 'Darkside (12P)',
            start: 'Zero grace',
            lobbyName: 'Custom Lobby',
            ecoStyle: 'Evolving',
            ecoMaxTier: 6,
            isRFLRPCRebalance: false,
            isRFLRPCT4: false,
            isMegaNuke: true,
            isT3GeoWalls: true,
            isCrossFactionT2: false,
            isDefencesT4: false,
            raptorHpMult: 3,
            queenHpMult: 2.5,
            incomeMult: 2,
            buildDistMult: 3,
            buildPowerMult: 4,
            queenCount: 20,
        };

        expect(sanitizeConfiguration(validConfig)).toEqual(validConfig);
    });

    test('keeps only known waves, once each, in schedule order', () => {
        expect(
            sanitizeConfiguration({
                waves: ['doombringer', 'unknown', 'matrona', 'doombringer', 3],
            }).waves
        ).toEqual(['matrona', 'doombringer']);
        expect(sanitizeConfiguration({ waves: 'matrona' }).waves).toEqual(
            DEFAULT_CONFIGURATION.waves
        );
    });

    test('turns a saved challenge into its waves', () => {
        expect(sanitizeConfiguration({ challenges: 'None' }).waves).toEqual([]);
        expect(
            sanitizeConfiguration({ challenges: 'Mini Bosses Extended' }).waves
        ).toEqual([
            'land-assault-raptor',
            'matrona',
            'mini-queen',
            'arm-com-boss',
            'consort',
            'doombringer',
        ]);
        expect(
            sanitizeConfiguration({ challenges: 'Experimental Wave Challenge' })
                .waves
        ).toEqual([
            'hive-assault-basic',
            'land-swarmer-t3',
            'air-scout-t2',
            'evolved-motort4',
            'hive-assault-heavy',
            'queen-degenerative',
            'hive-assault-superheavy',
            'air-kamikaze-t2',
            'matriarchs',
        ]);
        // Waves saved alongside win, and unknown challenges change nothing
        expect(
            sanitizeConfiguration({ challenges: 'None', waves: ['consort'] })
                .waves
        ).toEqual(['consort']);
        expect(sanitizeConfiguration({ challenges: 'toString' }).waves).toEqual(
            DEFAULT_CONFIGURATION.waves
        );
    });

    test('keeps T4 eco for classic eco configs saved before it was an option', () => {
        // Classic eco loaded T4 eco; every config saved then has a challenge
        const old = { challenges: 'None' };
        expect(
            sanitizeConfiguration({ ...old, ecoStyle: 'Classic' }).isT4Eco
        ).toBe(true);
        expect(
            sanitizeConfiguration({ ...old, ecoStyle: 'Evolving' }).isT4Eco
        ).toBe(false);
        // Before the eco styles, T4 eco had its own on/off setting
        expect(sanitizeConfiguration({ isEcoT4: true }).isT4Eco).toBe(true);
        expect(sanitizeConfiguration({ isEcoT4: false }).isT4Eco).toBe(false);
        // The new setting wins, and a new sparse config isn't taken for an old one
        expect(
            sanitizeConfiguration({
                ...old,
                ecoStyle: 'Classic',
                isT4Eco: false,
            }).isT4Eco
        ).toBe(false);
        expect(sanitizeConfiguration({ ecoStyle: 'Classic' }).isT4Eco).toBe(
            DEFAULT_CONFIGURATION.isT4Eco
        );
        expect(sanitizeConfiguration({}).isT4Eco).toBe(
            DEFAULT_CONFIGURATION.isT4Eco
        );
    });
});

describe('getMappedData', () => {
    test('does not throw when given a configuration with an unknown extra key', () => {
        const configWithExtraKey = {
            ...DEFAULT_CONFIGURATION,
            bogusKey: 1,
        } as unknown as Configuration;

        expect(() => getMappedData(configWithExtraKey)).not.toThrow();
    });
});
