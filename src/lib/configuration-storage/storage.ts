import {
    type Configuration,
    DEFAULT_CONFIGURATION,
    ECO_MAX_TIERS,
    ECO_STYLES,
    EFFECTS_REDUCTION_LEVELS,
    ENABLED_MILITARY_TIERS,
    MAPS,
    START_OPTIONS,
    T3_UNIT_LAUNCHERS,
} from '@/lib/command-generator/data/configuration';
import { CHALLENGE_WAVES, WAVE_IDS } from '@/lib/command-generator/data/waves';

/** Enum fields mapped to their allowed value sets, for sanitization. */
const ENUM_FIELDS: {
    [K in
        | 'gameMap'
        | 'start'
        | 'enabledMilitaryTiers'
        | 'ecoStyle'
        | 'effectsReduction'
        | 'ecoMaxTier'
        | 't3UnitLauncher']: readonly Configuration[K][];
} = {
    gameMap: MAPS,
    start: START_OPTIONS,
    enabledMilitaryTiers: ENABLED_MILITARY_TIERS,
    ecoStyle: ECO_STYLES,
    effectsReduction: EFFECTS_REDUCTION_LEVELS,
    ecoMaxTier: ECO_MAX_TIERS,
    t3UnitLauncher: T3_UNIT_LAUNCHERS,
};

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

    const input = partial as Record<string, unknown>;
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
                result.waves = WAVE_IDS.filter((id) => value.includes(id));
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

        (result as unknown as Record<string, unknown>)[key] = value;
    }

    // The T3 unit launcher used to be an on/off setting. On loaded the launcher
    // that is now v2, so configurations saved with it keep the same one.
    if (
        !('t3UnitLauncher' in input) &&
        typeof input.isT3UnitLauncher === 'boolean'
    ) {
        result.t3UnitLauncher = input.isT3UnitLauncher ? 'v2' : 'Off';
    }

    // T4 eco used to come with classic eco, and before that had its own
    // on/off setting; configurations saved then keep it
    if (!('isT4Eco' in input)) {
        if (typeof input.isEcoT4 === 'boolean') {
            result.isT4Eco = input.isEcoT4;
        } else if (input.ecoStyle === 'Classic') {
            result.isT4Eco = true;
        }
    }

    // The extra waves replaced the Challenges setting; keep the waves a saved
    // challenge turned on
    const { challenges } = input;
    if (
        !('waves' in input) &&
        typeof challenges === 'string' &&
        Object.hasOwn(CHALLENGE_WAVES, challenges)
    ) {
        result.waves = CHALLENGE_WAVES[challenges];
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
