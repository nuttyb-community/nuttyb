import type { Configuration } from '@/lib/command-generator/data/configuration';
import { sanitizeConfiguration } from '@/lib/configuration-storage/storage';

import type { Preset, PresetTweak } from './registry';
import { isValidTweakUrl } from './tweak-url';

/** Written into exported files, for future changes to their layout */
const PRESET_FILE_VERSION = 1;

/** An imported preset file, checked before it fills the preset form. */
export interface ImportedPreset {
    name: string;
    description: string;
    /** Missing when the file has no settings; the form keeps its own then */
    configuration?: Configuration;
    presetTweaks: PresetTweak[];
}

/** A preset as a file stores it. Without its id: importing gives it a new one. */
function toFileData(preset: Preset) {
    return {
        name: preset.name,
        description: preset.description,
        status: preset.status ?? 'enabled',
        configuration: preset.configuration,
        presetTweaks: preset.presetTweaks ?? [],
    };
}

/** The JSON file a single preset exports to. */
export function serializePreset(preset: Preset): string {
    return JSON.stringify(
        { version: PRESET_FILE_VERSION, ...toFileData(preset) },
        null,
        2
    );
}

/** The JSON file a list of presets exports to. */
export function serializePresets(presets: Preset[]): string {
    return JSON.stringify(
        { version: PRESET_FILE_VERSION, presets: presets.map(toFileData) },
        null,
        2
    );
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The parsed JSON, or undefined when the text isn't JSON */
export function parseJson(text: string): unknown {
    try {
        return JSON.parse(text) as unknown;
    } catch {
        return undefined;
    }
}

/** A tweak in the shape presets store, or what is wrong with it */
export function parseTweak(value: unknown): PresetTweak | { error: string } {
    const path =
        isRecord(value) && typeof value.path === 'string'
            ? value.path.trim()
            : '';
    if (!isRecord(value) || !path) {
        return { error: 'has a script with no path' };
    }
    if (!isValidTweakUrl(path)) {
        return {
            error: 'loads scripts from hosts other than GitHub, which are not allowed',
        };
    }

    const replaces = [value.replaces ?? []]
        .flat()
        .filter(
            (target): target is string =>
                typeof target === 'string' && target.trim() !== ''
        );
    return {
        description:
            typeof value.description === 'string' ? value.description : '',
        type: value.type === 'tweakunits' ? 'tweakunits' : 'tweakdefs',
        path,
        ...(replaces.length > 0 && { replaces }),
    };
}

/**
 * One preset from a file, or what is wrong with it. Every preset that comes
 * from outside the app's own code (bundled, imported) passes through here.
 */
export function parsePreset(
    value: unknown
): { preset: ImportedPreset } | { error: string } {
    if (!isRecord(value) || typeof value.name !== 'string' || !value.name) {
        return { error: 'has no name' };
    }

    const presetTweaks: PresetTweak[] = [];
    for (const tweakValue of Array.isArray(value.presetTweaks)
        ? value.presetTweaks
        : []) {
        const tweak = parseTweak(tweakValue);
        if ('error' in tweak) return tweak;
        presetTweaks.push(tweak);
    }

    return {
        preset: {
            name: value.name,
            description:
                typeof value.description === 'string' ? value.description : '',
            configuration: isRecord(value.configuration)
                ? sanitizeConfiguration(value.configuration)
                : undefined,
            presetTweaks,
        },
    };
}

/**
 * Parses a file of exported presets: one preset's file, or the file all saved
 * presets export to. Says why when any preset in it can't be imported.
 * @param single Only take one preset's file, as the preset form does
 */
export function parsePresetsFile(
    text: string,
    single = false
): { presets: ImportedPreset[] } | { error: string } {
    const parsed = parseJson(text);
    if (parsed === undefined) return { error: 'The file is not valid JSON.' };

    const isList = isRecord(parsed) && Array.isArray(parsed.presets);
    if (isList && single) {
        return {
            error: 'The file holds several presets. Add them with Import, next to New preset.',
        };
    }
    const entries: unknown[] = isList
        ? (parsed.presets as unknown[])
        : [parsed];
    if (entries.length === 0) return { error: 'The file has no presets.' };

    const presets: ImportedPreset[] = [];
    for (const [index, entry] of entries.entries()) {
        const result = parsePreset(entry);
        if ('error' in result) {
            if (!isList && result.error === 'has no name') {
                return {
                    error: 'The file has no preset name, so it is not a preset.',
                };
            }
            // Only a preset in a list can be nameless here
            const name = isRecord(entry) && entry.name;
            const label =
                typeof name === 'string' && name
                    ? `"${name}"`
                    : `Preset ${index + 1}`;
            return { error: `${label} ${result.error}.` };
        }
        presets.push(result.preset);
    }
    return { presets };
}

/** Parses one exported preset's file, or says why it can't be imported. */
export function parsePresetFile(
    text: string
): { preset: ImportedPreset } | { error: string } {
    const result = parsePresetsFile(text, true);
    return 'error' in result ? result : { preset: result.presets[0] };
}

/** What makes two saved presets the same, whatever their ids */
function presetKey(preset: Omit<Preset, 'id'>): string {
    return JSON.stringify([
        preset.name,
        preset.description,
        sanitizeConfiguration(preset.configuration),
        (preset.presetTweaks ?? []).map((tweak) => [
            tweak.description,
            tweak.type,
            tweak.path,
            tweak.replaces ?? [],
        ]),
    ]);
}

/**
 * Turns imported presets into saved ones, with new ids. Presets the user has
 * saved already, or that the import holds twice, are skipped. A preset without
 * settings gets the default configuration.
 */
export function toNewPresets(
    imported: ImportedPreset[],
    saved: Preset[],
    createId: () => string
): { presets: Preset[]; skipped: number } {
    const keys = new Set(saved.map(presetKey));
    const presets: Preset[] = [];
    for (const preset of imported) {
        const newPreset: Preset = {
            id: createId(),
            name: preset.name.trim(),
            description: preset.description,
            status: 'enabled',
            configuration: preset.configuration ?? sanitizeConfiguration({}),
            presetTweaks: preset.presetTweaks,
        };
        const key = presetKey(newPreset);
        if (keys.has(key)) continue;
        keys.add(key);
        presets.push(newPreset);
    }
    return { presets, skipped: imported.length - presets.length };
}

/** What an import did, for the message under the Preset heading */
export interface ImportSummary {
    added: number;
    skipped: number;
    /** Why files couldn't be imported */
    errors: string[];
}

/**
 * Imports exported preset files: the presets to save, with new ids, and what
 * happened. A broken file is left out, and named when there are several.
 */
export function importPresetFiles(
    files: readonly { name: string; text: string }[],
    saved: Preset[],
    createId: () => string
): { presets: Preset[]; summary: ImportSummary } {
    const imported: ImportedPreset[] = [];
    const errors: string[] = [];
    for (const file of files) {
        const result = parsePresetsFile(file.text);
        if ('error' in result) {
            errors.push(
                files.length > 1
                    ? `${file.name}: ${result.error}`
                    : result.error
            );
        } else {
            imported.push(...result.presets);
        }
    }
    const { presets, skipped } = toNewPresets(imported, saved, createId);
    return { presets, summary: { added: presets.length, skipped, errors } };
}
