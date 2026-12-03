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

/**
 * Settings that differ from the defaults, labelled with the mapping
 * descriptions. Shown in the preset popover and form.
 */
export function computeConfigDiff(config: Configuration): ConfigDiff[] {
    const defaultKeys = Object.keys(DEFAULT_CONFIGURATION) as Array<
        keyof typeof DEFAULT_CONFIGURATION
    >;
    return defaultKeys
        .filter(
            (key) =>
                !isSameSettingValue(config[key], DEFAULT_CONFIGURATION[key])
        )
        .map((key) => ({
            label: CONFIGURATION_MAPPING[key].description,
            value: formatValue(config[key]),
        }));
}
