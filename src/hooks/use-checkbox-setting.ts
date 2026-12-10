import type React from 'react';

import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import type { Configuration } from '@/lib/command-generator/data/configuration';

type BooleanKey = {
    [K in keyof Configuration]: Configuration[K] extends boolean ? K : never;
}[keyof Configuration];

/** Checked state and onChange for a boolean setting's Checkbox. */
export function useCheckboxSetting(field: BooleanKey) {
    const { configuration, setProperty } = useConfiguratorContext();

    return {
        checked: configuration[field],
        onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
            setProperty(field, event.currentTarget.checked),
    };
}
