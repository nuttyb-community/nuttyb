import type { WaveId } from './waves';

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
// Evolving eco's max tier
export const ECO_MAX_TIERS = [4, 5, 6, 7, 8, 9, 10, 11] as const;

export type GameMap = (typeof MAPS)[number];
export type StartOption = (typeof START_OPTIONS)[number];
export type EnabledMilitaryTiers = (typeof ENABLED_MILITARY_TIERS)[number];
export type EffectsReductionLevel = (typeof EFFECTS_REDUCTION_LEVELS)[number];
export type EcoStyle = (typeof ECO_STYLES)[number];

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
    isT3UnitLauncher: boolean;
    isTumbleweedLauncher: boolean;
    isArmComXp: boolean;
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

/** The Normal preset's settings (public/presets/default), on a common map */
export const DEFAULT_CONFIGURATION: Configuration = {
    waves: ['apex-tentacles-v2'],
    gameMap: 'Full Metal Plate (12P)',
    start: 'No rush',
    lobbyName: '',
    enabledMilitaryTiers: 'T2-T3',
    ecoStyle: 'Classic',
    isT4Eco: false,
    isRFLRPCRebalance: true,
    isRFLRPCT4: false,
    isMegaNuke: false,
    isT3GeoWalls: false,
    isCrossFactionT2: true,
    isDefencesT4: false,
    isT3UnitLauncher: true,
    isTumbleweedLauncher: false,
    isArmComXp: true,
    isCorComXp: false,
    isLegComXp: false,
    effectsReduction: 'Light',
    isReducedDeathEffects: true,
    // Numeric multipliers
    raptorHpMult: 1.3,
    queenHpMult: 1.3,
    incomeMult: 1,
    buildDistMult: 1.5,
    buildPowerMult: 1,
    queenCount: 12,
    t3AideCap: 1,
    ecoMaxTier: 4,
};

/** The values each choice setting allows */
export const ENUM_SETTINGS = {
    gameMap: MAPS,
    start: START_OPTIONS,
    enabledMilitaryTiers: ENABLED_MILITARY_TIERS,
    ecoStyle: ECO_STYLES,
    effectsReduction: EFFECTS_REDUCTION_LEVELS,
    ecoMaxTier: ECO_MAX_TIERS,
} satisfies { [K in keyof Configuration]?: readonly Configuration[K][] };

export interface NumberRange {
    min: number;
    max: number;
    /** Whole numbers only */
    integer?: boolean;
}

/** The range of each number setting, as the inputs and preset files allow */
export const NUMBER_RANGES = {
    queenCount: { min: 1, max: 100, integer: true },
    raptorHpMult: { min: 0.1, max: 10 },
    queenHpMult: { min: 0.1, max: 10 },
    incomeMult: { min: 0.1, max: 10 },
    buildDistMult: { min: 0.5, max: 10 },
    buildPowerMult: { min: 0.1, max: 10 },
    t3AideCap: { min: 1, max: 100, integer: true },
} satisfies Partial<Record<keyof Configuration, NumberRange>>;

export type NumberSetting = keyof typeof NUMBER_RANGES;

/** A number brought into a setting's range, rounded if it takes whole numbers */
export function clampSetting(key: NumberSetting, value: number): number {
    const { min, max, integer }: NumberRange = NUMBER_RANGES[key];
    const clamped = Math.min(max, Math.max(min, value));
    return integer ? Math.round(clamped) : clamped;
}

/**
 * Whether two values of a setting match. Lists match when they hold the same
 * items in the same order.
 */
function isSameSettingValue(a: unknown, b: unknown): boolean {
    if (Array.isArray(a) && Array.isArray(b)) {
        return a.length === b.length && a.every((item, i) => item === b[i]);
    }
    return a === b;
}

/** The settings whose values differ between two configurations */
export function changedSettings(
    a: Configuration,
    b: Configuration
): (keyof Configuration)[] {
    return (
        Object.keys(DEFAULT_CONFIGURATION) as (keyof Configuration)[]
    ).filter((key) => !isSameSettingValue(a[key], b[key]));
}

/** Settings that leave the game as hard as it was */
const NON_DIFFICULTY_SETTINGS: ReadonlySet<keyof Configuration> = new Set([
    'gameMap',
    'lobbyName',
    'effectsReduction',
    'isReducedDeathEffects',
]);

/**
 * Whether a configuration plays like a preset's: every setting matches except
 * the map, the name tag and the visual effects options.
 */
export function isSameDifficulty(
    configuration: Configuration,
    presetConfiguration: Configuration
): boolean {
    return changedSettings(configuration, presetConfiguration).every((key) =>
        NON_DIFFICULTY_SETTINGS.has(key)
    );
}

/**
 * The lobby name after "NuttyB CE", e.g. "[Chill][Normal][1_3x QHP 1_3x HP]":
 * the name tag if there is one, the preset, or Custom once its settings
 * change, and the HP multipliers. BAR adds "Raptors" itself.
 *
 * @param presetName The active preset's name, while its settings are unchanged
 */
export function getLobbyName(
    config: Pick<Configuration, 'lobbyName' | 'queenHpMult' | 'raptorHpMult'>,
    presetName?: string
): string {
    // A name tag that brings its own brackets is kept as typed
    const tag = config.lobbyName?.trim() ?? '';
    const tagPart = !tag || tag.startsWith('[') ? tag : `[${tag}]`;
    // Lobby names have no dots: 1.5 reads 1_5
    const mult = (value: number) => String(value).replace('.', '_');
    return `${tagPart}[${presetName ?? 'Custom'}][${mult(config.queenHpMult)}x QHP ${mult(config.raptorHpMult)}x HP]`;
}
