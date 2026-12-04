import {
    type Configuration,
    DEFAULT_CONFIGURATION,
    isSameSettingValue,
} from '@/lib/command-generator/data/configuration';
import { CONFIGURATION_MAPPING } from '@/lib/command-generator/data/configuration-mapping';
import { WAVES } from '@/lib/command-generator/data/waves';

/** A setting's value as the preset details show it */
function formatValue(value: Configuration[keyof Configuration]): string {
    if (typeof value === 'boolean') return value ? 'Enabled' : 'Disabled';
    if (Array.isArray(value)) {
        // The extra waves, by name
        const names = WAVES.filter((wave) => value.includes(wave.id)).map(
            (wave) => wave.name
        );
        return names.length > 0 ? names.join(', ') : 'None';
    }
    return String(value);
}

export interface ConfigDiff {
    label: string;
    value: string;
}

/** Shown for every preset, first, so presets compare at a glance */
const MAIN_SETTINGS: readonly (keyof Configuration)[] = [
    'queenCount',
    'raptorHpMult',
    'queenHpMult',
    'waves',
];

/**
 * A preset's settings as the preset popover and form list them: the main
 * settings, then any other setting that differs from the defaults (the Normal
 * preset), labelled with the mapping descriptions.
 */
export function computeConfigDiff(config: Configuration): ConfigDiff[] {
    const defaultKeys = Object.keys(DEFAULT_CONFIGURATION) as Array<
        keyof typeof DEFAULT_CONFIGURATION
    >;
    const changedKeys = defaultKeys.filter(
        (key) =>
            !MAIN_SETTINGS.includes(key) &&
            !isSameSettingValue(config[key], DEFAULT_CONFIGURATION[key])
    );
    return [...MAIN_SETTINGS, ...changedKeys].map((key) => ({
        label: CONFIGURATION_MAPPING[key].description,
        value: formatValue(config[key]),
    }));
}
