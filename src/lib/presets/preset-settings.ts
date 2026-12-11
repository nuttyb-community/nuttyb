import {
    type Configuration,
    changedSettings,
    DEFAULT_CONFIGURATION,
} from '@/lib/command-generator/data/configuration';
import { CONFIGURATION_MAPPING } from '@/lib/command-generator/data/configuration-mapping';
import { WAVES } from '@/lib/command-generator/data/waves';

/** A setting's value as the preset details show it */
function formatValue(config: Configuration, key: keyof Configuration): string {
    if (key === 'waves') {
        const names = WAVES.filter((wave) =>
            config.waves.includes(wave.id)
        ).map((wave) => wave.name);
        return names.length > 0 ? names.join(', ') : 'None';
    }
    const value = config[key];
    if (typeof value === 'boolean') return value ? 'Enabled' : 'Disabled';
    return String(value);
}

export interface SettingRow {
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
 * preset), labelled with the mapping descriptions. A setting that doesn't
 * apply, like T4 eco with evolving eco, is left out.
 */
export function listPresetSettings(config: Configuration): SettingRow[] {
    const changedKeys = changedSettings(config, DEFAULT_CONFIGURATION).filter(
        (key) =>
            !MAIN_SETTINGS.includes(key) &&
            CONFIGURATION_MAPPING[key].appliesWhen?.(config) !== false
    );
    return [...MAIN_SETTINGS, ...changedKeys].map((key) => ({
        label: CONFIGURATION_MAPPING[key].description,
        value: formatValue(config, key),
    }));
}
