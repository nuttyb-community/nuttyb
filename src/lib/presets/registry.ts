import type { Configuration } from '@/lib/command-generator/data/configuration';
import { sanitizeConfiguration } from '@/lib/configuration-storage/storage';
import type { LuaTweakType } from '@/types/types';

import { parseJson, parsePreset } from './preset-file';

export interface PresetTweak {
    description: string;
    type: LuaTweakType;
    path: string;
    /** Built-in files it replaces; preset files may give a single string */
    replaces?: string[];
}

export interface Preset {
    id: string;
    name: string;
    description: string;
    configuration: Configuration;
    presetTweaks: PresetTweak[];
    isBuiltIn?: boolean;
}

/** Difficulty presets from easiest (Normal is 'default'); the rest follow by name */
const PRESET_ORDER = [
    'very-easy',
    'easy',
    'default',
    'hard',
    'very-hard',
    'insane',
];

const presetRank = (id: string) => {
    const index = PRESET_ORDER.indexOf(id);
    return index === -1 ? PRESET_ORDER.length : index;
};

/**
 * The presets shipped in public/presets/<id>/config.json, in showcase order.
 * A disabled one is left out, and a broken one is logged and left out.
 */
export function parseBuiltInPresets(
    files: readonly { path: string; data: string }[]
): Preset[] {
    const presets: Preset[] = [];
    for (const file of files) {
        const folder = /^public\/presets\/([^/]+)\/config\.json$/.exec(
            file.path
        )?.[1];
        if (!folder) continue;

        const data = parseJson(file.data);
        const result = parsePreset(data);
        if ('error' in result) {
            console.error(`The preset in ${file.path} ${result.error}.`);
            continue;
        }
        // parsePreset only accepts an object
        if ((data as Record<string, unknown>).status === 'disabled') continue;
        presets.push({
            ...result.preset,
            id: folder,
            configuration:
                result.preset.configuration ?? sanitizeConfiguration({}),
            isBuiltIn: true,
        });
    }
    return presets.sort(
        (a, b) =>
            presetRank(a.id) - presetRank(b.id) || a.name.localeCompare(b.name)
    );
}
