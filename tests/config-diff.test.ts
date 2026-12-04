import { expect, test } from 'bun:test';

import { DEFAULT_CONFIGURATION } from '@/lib/command-generator/data/configuration';
import { computeConfigDiff } from '@/lib/presets/config-diff';

const MAIN_SETTINGS = [
    { label: 'Raptor queen count', value: '12' },
    { label: 'Raptor HP multiplier', value: '1.3' },
    { label: 'Queen HP multiplier', value: '1.3' },
    { label: 'Extra waves', value: 'Apex v2 tentacles' },
];

test('computeConfigDiff always lists the main settings first', () => {
    // The defaults are the Normal preset, which then shows the same rows as
    // any other preset
    expect(computeConfigDiff(DEFAULT_CONFIGURATION)).toEqual(MAIN_SETTINGS);
});

test('computeConfigDiff then lists the other changed settings, labelled', () => {
    expect(
        computeConfigDiff({
            ...DEFAULT_CONFIGURATION,
            queenCount: 6,
            waves: [],
            isMegaNuke: !DEFAULT_CONFIGURATION.isMegaNuke,
        })
    ).toEqual([
        { label: 'Raptor queen count', value: '6' },
        MAIN_SETTINGS[1],
        MAIN_SETTINGS[2],
        { label: 'Extra waves', value: 'None' },
        { label: 'Mega Nuke', value: 'Enabled' },
    ]);
});
