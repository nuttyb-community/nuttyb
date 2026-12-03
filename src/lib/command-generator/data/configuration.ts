import { CHALLENGE_WAVES, MINI_BOSSES_WAVES, type WaveId } from './waves';

export const MAPS = [
    'Full Metal Plate (12P)',
    'Raptor Crater (16P)',
    'Raptor Crater Inverted (16P)',
    'Special Hotstepper (16P)',
    'To Kill The Middle (12P)',
    'Ancient Bastion Remake (8P)',
    'Ancient Vault (12P)',
    'Bismuth Valley (8P)',
    'Darkside (12P)',
    'Flats and Forests (12P)',
    'Special Creek (12P)',
    'Starwatcher (8P)',
] as const;
export const START_OPTIONS = [
    'No rush',
    'No rush solo',
    'Zero grace',
    'Surrounded',
] as const;
export const ENABLED_MILITARY_TIERS = ['None', 'T3', 'T2-T3', 'T1-T3'] as const;
export const EFFECTS_REDUCTION_LEVELS = [
    'Off',
    'Light',
    'Medium',
    'Heavy',
] as const;
export const ECO_STYLES = ['Classic', 'Evolving'] as const;
// v1: launchers on the Epic Commando; v2: the single T3 unit launcher
export const T3_UNIT_LAUNCHERS = ['Off', 'v1', 'v2'] as const;
// Evolving eco's max tier
export const ECO_MAX_TIERS = [4, 5, 6, 7, 8, 9, 10, 11] as const;

export type GameMap = (typeof MAPS)[number];
export type StartOption = (typeof START_OPTIONS)[number];
export type EnabledMilitaryTiers = (typeof ENABLED_MILITARY_TIERS)[number];
export type EffectsReductionLevel = (typeof EFFECTS_REDUCTION_LEVELS)[number];
export type EcoStyle = (typeof ECO_STYLES)[number];
export type T3UnitLauncher = (typeof T3_UNIT_LAUNCHERS)[number];

export interface Configuration {
    /** Extra waves, in the order WAVE_IDS lists them */
    waves: readonly WaveId[];
    gameMap: GameMap;
    start: StartOption;
    lobbyName: string;
    enabledMilitaryTiers: EnabledMilitaryTiers;
    ecoStyle: EcoStyle;
    /** Classic eco only: T4 fusion reactors and energy converters */
    isT4Eco: boolean;
    isRFLRPCRebalance: boolean;
    isRFLRPCT4: boolean;
    isMegaNuke: boolean;
    isT3GeoWalls: boolean;
    isCrossFactionT2: boolean;
    isDefencesT4: boolean;
    t3UnitLauncher: T3UnitLauncher;
    isTumbleweedLauncher: boolean;
    isCorComXp: boolean;
    isLegComXp: boolean;
    effectsReduction: EffectsReductionLevel;
    isReducedDeathEffects: boolean;
    // Numeric multipliers
    raptorHpMult: number;
    queenHpMult: number;
    incomeMult: number;
    buildDistMult: number;
    buildPowerMult: number;
    queenCount: number;
    t3AideCap: number;
    ecoMaxTier: number;
}

export const DEFAULT_CONFIGURATION: Configuration = {
    waves: MINI_BOSSES_WAVES,
    gameMap: 'Full Metal Plate (12P)',
    start: 'No rush',
    lobbyName: '',
    enabledMilitaryTiers: 'T3',
    ecoStyle: 'Classic',
    isT4Eco: false,
    isRFLRPCRebalance: true,
    isRFLRPCT4: true,
    isMegaNuke: false,
    isT3GeoWalls: false,
    isCrossFactionT2: true,
    isDefencesT4: true,
    t3UnitLauncher: 'v2',
    isTumbleweedLauncher: false,
    isCorComXp: false,
    isLegComXp: false,
    effectsReduction: 'Light',
    isReducedDeathEffects: true,
    // Numeric multipliers
    raptorHpMult: 1.5,
    queenHpMult: 1.5,
    incomeMult: 1,
    buildDistMult: 1.5,
    buildPowerMult: 1,
    queenCount: 12,
    t3AideCap: 10,
    ecoMaxTier: 4,
};

/**
 * Whether two values of a setting match. Lists match when they hold the same
 * items in the same order.
 */
export function isSameSettingValue(a: unknown, b: unknown): boolean {
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((item, i) => item === b[i]);
    }
    return a === b;
}

/** Lobby name tags for the wave sets of the former Challenges setting */
const WAVE_TAGS: readonly [readonly WaveId[], string][] = [
    [CHALLENGE_WAVES['Mini Bosses'], ' [Mini Bosses]'],
    [CHALLENGE_WAVES['Mini Bosses Extended'], ' [Mini Bosses Ext]'],
    [CHALLENGE_WAVES['Experimental Wave Challenge'], ' [Expo Waves]'],
];

/**
 * Generates the default lobby name tag from the extra waves and the active
 * preset's name. Without a preset, the preset part is left out.
 */
export function getDefaultLobbyNameTag(
    config: { waves: readonly WaveId[] },
    presetName?: string
): string {
    let wavesTag = config.waves.length > 0 ? ' [Extra Waves]' : '';
    for (const [waves, tag] of WAVE_TAGS) {
        if (isSameSettingValue(waves, config.waves)) wavesTag = tag;
    }

    const presetTag = presetName ? `[${presetName}]` : '';

    return `Raptors${wavesTag}${presetTag}[No Mex]`;
}
