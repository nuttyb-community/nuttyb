import { expect, test } from 'bun:test';

import { DEFAULT_CONFIGURATION } from '@/lib/command-generator/data/configuration';
import { listPresetSettings } from '@/lib/presets/preset-settings';

const MAIN_SETTINGS = [
    { label: 'Raptor queen count', value: '12' },
    { label: 'Raptor HP multiplier', value: '1.3' },
    { label: 'Queen HP multiplier', value: '1.3' },
    { label: 'Waves', value: 'Apex v2 tentacles' },
];

test('listPresetSettings always lists the main settings first', () => {
    // The defaults are the Normal preset, which then shows the same rows as
    // any other preset
    expect(listPresetSettings(DEFAULT_CONFIGURATION)).toEqual(MAIN_SETTINGS);
});

test('listPresetSettings then lists the other changed settings, labelled', () => {
    expect(
        listPresetSettings({
            ...DEFAULT_CONFIGURATION,
            queenCount: 6,
            waves: [],
            isMegaNuke: !DEFAULT_CONFIGURATION.isMegaNuke,
        })
    ).toEqual([
        { label: 'Raptor queen count', value: '6' },
        MAIN_SETTINGS[1],
        MAIN_SETTINGS[2],
        { label: 'Waves', value: 'None' },
        { label: 'Mega Nuke', value: 'Enabled' },
    ]);
});

test('listPresetSettings leaves out the settings that do not apply', () => {
    // T4 eco ticked on classic eco, then evolving eco chosen
    const labels = listPresetSettings({
        ...DEFAULT_CONFIGURATION,
        isT4Eco: true,
        ecoStyle: 'Evolving',
        ecoMaxTier: 6,
    }).map(({ label }) => label);

    expect(labels).toContain('Evolving eco max tier');
    expect(labels).not.toContain('T4 eco');
});
