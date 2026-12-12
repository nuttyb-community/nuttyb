import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import {
    clampSetting,
    DEFAULT_CONFIGURATION,
    NUMBER_RANGES,
    type NumberRange,
    type NumberSetting,
} from '@/lib/command-generator/data/configuration';

/** Value, clamping onChange and range for a number setting's NumberInput. */
export function useNumberSetting(field: NumberSetting) {
    const { configuration, setProperty } = useConfiguratorContext();
    const { min, max, integer }: NumberRange = NUMBER_RANGES[field];

    return {
        value: configuration[field],
        // Out of range clamps; a cleared box falls back to the default
        onChange: (value: string | number) => {
            const number = Number(value);
            setProperty(
                field,
                value === '' || !Number.isFinite(number)
                    ? DEFAULT_CONFIGURATION[field]
                    : clampSetting(field, number)
            );
        },
        min,
        max,
        allowDecimal: !integer,
    };
}
