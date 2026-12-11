import {
    type Configuration,
    clampSetting,
    DEFAULT_CONFIGURATION,
    ECO_MAX_TIERS,
    ECO_STYLES,
    EFFECTS_REDUCTION_LEVELS,
    ENABLED_MILITARY_TIERS,
    MAPS,
    NUMBER_RANGES,
    type NumberSetting,
    START_OPTIONS,
} from '@/lib/command-generator/data/configuration';
import {
    MINI_BOSSES_WAVES,
    toWaveIds,
    type WaveId,
} from '@/lib/command-generator/data/waves';

/** Enum fields mapped to their allowed value sets, for sanitization. */
const ENUM_FIELDS: {
    [K in
        | 'gameMap'
        | 'start'
        | 'enabledMilitaryTiers'
        | 'ecoStyle'
        | 'effectsReduction'
        | 'ecoMaxTier']: readonly Configuration[K][];
} = {
    gameMap: MAPS,
    start: START_OPTIONS,
    enabledMilitaryTiers: ENABLED_MILITARY_TIERS,
    ecoStyle: ECO_STYLES,
    effectsReduction: EFFECTS_REDUCTION_LEVELS,
    ecoMaxTier: ECO_MAX_TIERS,
};

/**
 * The waves each option of the former Challenges setting turned on, so
 * configurations saved with it keep their waves.
 */
const CHALLENGE_WAVES: Readonly<Record<string, readonly WaveId[]>> = {
    None: [],
    'Mini Bosses': MINI_BOSSES_WAVES,
    'Mini Bosses Extended': toWaveIds([...MINI_BOSSES_WAVES, 'arm-com-boss']),
    'Experimental Wave Challenge': toWaveIds([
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

/**
 * Rewrites a configuration saved before the extra waves and the T4 eco option
 * into today's settings. Only old data has `challenges` or `isEcoT4`, so a
 * sparse new configuration is never mistaken for one.
 */
function migrateLegacyConfiguration(
    input: Record<string, unknown>
): Record<string, unknown> {
    const { challenges, isEcoT4, ...rest } = input;
    if (challenges === undefined && isEcoT4 === undefined) return input;
    return {
        // T4 eco came with classic eco, and before that had its own setting
        isT4Eco:
            typeof isEcoT4 === 'boolean'
                ? isEcoT4
                : input.ecoStyle === 'Classic',
        // The extra waves replaced the Challenges setting
        ...(typeof challenges === 'string' &&
            Object.hasOwn(CHALLENGE_WAVES, challenges) && {
                waves: CHALLENGE_WAVES[challenges],
            }),
        // Settings saved alongside the old ones win
        ...rest,
    };
}

/**
 * Sanitizes an untrusted/unknown value into a complete, valid Configuration.
 * Unknown keys are dropped, enum fields fall back to defaults when the value
 * isn't in the allowed set, the extra waves keep only known waves, and
 * primitive fields fall back to defaults when the type doesn't match (or the
 * number isn't finite).
 *
 * @param partial Untrusted candidate configuration (e.g. parsed JSON)
 * @returns A complete, valid Configuration
 */
export function sanitizeConfiguration(partial: unknown): Configuration {
    if (
        typeof partial !== 'object' ||
        partial === null ||
        Array.isArray(partial)
    ) {
        return { ...DEFAULT_CONFIGURATION };
    }

    const input = migrateLegacyConfiguration(
        partial as Record<string, unknown>
    );
    const result = { ...DEFAULT_CONFIGURATION };
    const validKeys = Object.keys(
        DEFAULT_CONFIGURATION
    ) as (keyof Configuration)[];

    for (const key of validKeys) {
        if (!(key in input)) continue;
        const value = input[key];
        const defaultValue = DEFAULT_CONFIGURATION[key];

        if (key === 'waves') {
            if (Array.isArray(value)) {
                result.waves = toWaveIds(value);
            }
            continue;
        }

        if (key in ENUM_FIELDS) {
            const allowedValues = ENUM_FIELDS[key as keyof typeof ENUM_FIELDS];
            if ((allowedValues as readonly unknown[]).includes(value)) {
                (result as unknown as Record<string, unknown>)[key] = value;
            }
            continue;
        }

        if (typeof value !== typeof defaultValue) {
            continue;
        }

        if (typeof value === 'number' && !Number.isFinite(value)) {
            continue;
        }

        (result as unknown as Record<string, unknown>)[key] =
            key in NUMBER_RANGES
                ? clampSetting(key as NumberSetting, value as number)
                : value;
    }

    return result;
}

/**
 * Structure stored in localStorage for configuration.
 * Includes Git SHA for version tracking.
 */
export interface StoredConfiguration {
    /** The user's saved configuration */
    configuration: Configuration;
    /** Git SHA of the app version when config was saved */
    gitSha: string;
}

/**
 * Get the current Git SHA from environment.
 * Returns 'development' if not set (local dev without git).
 */
function getCurrentGitSha(): string {
    return process.env.NEXT_PUBLIC_GIT_SHA ?? 'development';
}

/**
 * Default stored configuration with current Git SHA.
 */
export function getDefaultStoredConfiguration(): StoredConfiguration {
    return {
        configuration: DEFAULT_CONFIGURATION,
        gitSha: getCurrentGitSha(),
    };
}

/**
 * Validates stored configuration against current app version.
 * Merges stored config with defaults to ensure all fields exist.
 *
 * @param stored The stored configuration from localStorage
 * @returns The stored configuration merged with defaults, or null if invalid
 */
export function validateStoredConfiguration(
    stored: StoredConfiguration
): StoredConfiguration | null {
    // Ensure configuration object exists
    if (!stored.configuration || typeof stored.configuration !== 'object') {
        return null;
    }

    return {
        configuration: sanitizeConfiguration(stored.configuration),
        gitSha: getCurrentGitSha(),
    };
}

/**
 * Creates a StoredConfiguration object with the current Git SHA.
 *
 * @param configuration The configuration to wrap
 * @returns StoredConfiguration ready for persistence
 */
export function createStoredConfiguration(
    configuration: Configuration
): StoredConfiguration {
    return {
        configuration,
        gitSha: getCurrentGitSha(),
    };
}
