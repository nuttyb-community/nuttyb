import type { TweakValue } from '@/types/types';

import type { Configuration } from '../data/configuration';
import {
    BASE_COMMANDS,
    BASE_TWEAKS,
    CONFIGURATION_MAPPING,
} from '../data/configuration-mapping';

/**
 * Maps configuration settings to expected commands and Lua files.
 * @param configuration Target configuration
 * @returns The list of expected commands and Lua file paths
 */
export function getMappedData(configuration: Configuration): {
    commands: string[];
    tweakunits: string[];
    tweakdefs: string[];
} {
    const commands: string[] = [...BASE_COMMANDS];
    const tweakunits: string[] = [...BASE_TWEAKS.tweakunits];
    const tweakdefs: string[] = [
        ...BASE_TWEAKS.tweakdefs,
        // Numbers can't be value-mapped, so they fill the templates directly
        `lua/raptor-hp.template.lua{HP_MULTIPLIER=${configuration.raptorHpMult}}`,
        `lua/queen-hp.template.lua{HP_MULTIPLIER=${configuration.queenHpMult}}`,
        `lua/builders-t3.template.lua{T3_AIDE_CAP=${configuration.t3AideCap}}`,
        ...getEcoTweakdefs(configuration),
    ];

    for (const configKey in configuration) {
        const configValue = configuration[configKey as keyof Configuration];
        const mapping = CONFIGURATION_MAPPING[configKey as keyof Configuration];
        if (!mapping) continue;
        // A list setting (the extra waves) maps each of its items
        const values: readonly unknown[] = Array.isArray(configValue)
            ? configValue
            : [configValue];
        for (const value of values) {
            const tweakValue = mapping.values[
                `${value}` as keyof typeof mapping.values
            ] as TweakValue | undefined;

            commands.push(...(tweakValue?.command ?? []));
            tweakunits.push(...(tweakValue?.tweakunits ?? []));
            tweakdefs.push(...(tweakValue?.tweakdefs ?? []));
        }
    }

    return { commands, tweakunits, tweakdefs };
}

/** Eco files that can't be value-mapped, as they depend on the eco style */
function getEcoTweakdefs(configuration: Configuration): string[] {
    if (configuration.ecoStyle === 'Evolving') {
        return [
            `lua/eco-evo.template.lua{MAX_TIER=${configuration.ecoMaxTier}}`,
        ];
    }
    return configuration.isT4Eco ? ['lua/eco-t4.lua'] : [];
}
