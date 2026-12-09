import {
    type Configuration,
    DEFAULT_CONFIGURATION,
} from '@/lib/command-generator/data/configuration';
import { sanitizeConfiguration } from '@/lib/configuration-storage/storage';

import type { Preset, PresetTweak } from './registry';
import { isValidTweakUrl } from './tweak-url';

/** Written into exported files, for future changes to their layout */
const PRESET_FILE_VERSION = 1;

/** A preset read from a file: a shipped one, or one being imported. */
export interface ParsedPreset {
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
        configuration: preset.configuration,
        presetTweaks: preset.presetTweaks,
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

function hasName(
    value: unknown
): value is Record<string, unknown> & { name: string } {
    return (
        isRecord(value) && typeof value.name === 'string' && value.name !== ''
    );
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
function parseTweak(
    value: unknown
): { tweak: PresetTweak } | { error: string } {
    const path =
        isRecord(value) && typeof value.path === 'string'
            ? value.path.trim()
            : '';
    if (!isRecord(value) || !path) {
        return { error: 'has a custom tweak with no path' };
    }
    if (!isValidTweakUrl(path)) {
        return {
            error: 'loads a custom tweak from a host that is not allowed. Use a raw GitHub or Gist link (https)',
        };
    }

    const replaces = [value.replaces ?? []]
        .flat()
        .filter(
            (target): target is string =>
                typeof target === 'string' && target.trim() !== ''
        );
    return {
        tweak: {
            description:
                typeof value.description === 'string' ? value.description : '',
            type: value.type === 'tweakunits' ? 'tweakunits' : 'tweakdefs',
            path,
            ...(replaces.length > 0 && { replaces }),
        },
    };
}

/**
 * One preset from a file, or what is wrong with it. Every preset that comes
 * from outside the app's own code (bundled, imported) passes through here.
 */
export function parsePreset(
    value: unknown
): { preset: ParsedPreset } | { error: string } {
    if (!hasName(value)) return { error: 'has no name' };

    const presetTweaks: PresetTweak[] = [];
    for (const tweakValue of Array.isArray(value.presetTweaks)
        ? value.presetTweaks
        : []) {
        const result = parseTweak(tweakValue);
        if ('error' in result) return result;
        presetTweaks.push(result.tweak);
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
 * A preset saved in the browser, as this version reads it. Settings saved by
 * an older version are converted, and scripts that could never load (no path,
 * untrusted host) are dropped, so the rest of the preset still works.
 */
export function parseSavedPreset(stored: Preset): Preset {
    return {
        ...stored,
        configuration: sanitizeConfiguration(stored.configuration),
        // Older versions could leave the tweaks out
        presetTweaks: (stored.presetTweaks ?? []).flatMap((value) => {
            const result = parseTweak(value);
            return 'error' in result ? [] : [result.tweak];
        }),
        // Saved presets are never built-in, whatever the stored data says
        isBuiltIn: false,
    };
}

/**
 * Parses a file of exported presets: one preset's file, or the file all saved
 * presets export to. Says why when any preset in it can't be imported.
 */
export function parsePresetsFile(
    text: string
): { presets: ParsedPreset[] } | { error: string } {
    const parsed = parseJson(text);
    if (parsed === undefined)
        return { error: 'The file is damaged or not a preset file.' };

    const isList = isRecord(parsed) && Array.isArray(parsed.presets);
    if (!isList && !hasName(parsed)) {
        return { error: 'The file has no preset name, so it is not a preset.' };
    }
    const entries: unknown[] = isList
        ? (parsed.presets as unknown[])
        : [parsed];
    if (entries.length === 0) return { error: 'The file has no presets.' };

    const presets: ParsedPreset[] = [];
    for (const [index, entry] of entries.entries()) {
        const result = parsePreset(entry);
        if ('error' in result) {
            const label = hasName(entry)
                ? `"${entry.name}"`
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
): { preset: ParsedPreset } | { error: string } {
    const result = parsePresetsFile(text);
    if ('error' in result) return result;
    if (result.presets.length > 1) {
        return {
            error: 'This file has several presets. To add them all, use Import next to New preset.',
        };
    }
    return { preset: result.presets[0] };
}

/** What makes two saved presets the same, whatever their ids */
function presetKey(preset: Omit<Preset, 'id'>): string {
    return JSON.stringify([
        preset.name,
        preset.description,
        // In a fixed order, however the settings object was built
        Object.keys(DEFAULT_CONFIGURATION).map(
            (key) => preset.configuration[key as keyof Configuration]
        ),
        preset.presetTweaks.map((tweak) => [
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
    imported: ParsedPreset[],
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
            configuration: preset.configuration ?? { ...DEFAULT_CONFIGURATION },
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
    const imported: ParsedPreset[] = [];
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
