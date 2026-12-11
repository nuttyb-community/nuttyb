/**
 * Main module for generating NuttyB lobby commands.
 *
 * Flow: Configuration -> Lua sources -> Packed slots -> Commands
 */

import type { LuaFile, LuaTweakType, TweakType } from '@/types/types';

import { decode } from '../encoders/base64';
import { interpolateCommands } from './command-template';
import { getMappedData } from './configuration/mapper';
import { MAX_SLOT_SIZE, MAX_SLOTS_PER_TYPE } from './constants';
import type { Configuration } from './data/configuration';
import {
    DEFAULT_LUA_PRIORITY,
    LUA_PRIORITIES,
    PERFORMANCE_PRIORITY,
    TWEAKDEFS_SLOT_BREAKS,
} from './data/configuration-mapping';
import { resolveLuaReference } from './interpolator';
import type { LuaSource, PackedSlot } from './packer';
import { extractFirstCommentAndRemaining, packLuaSources } from './packer';
import { formatSlotName } from './slot';

/** Result of validating a Base64URL-encoded tweak code */
export interface TweakValidationResult {
    valid: boolean;
    firstLine?: string;
    error?: string;
}

/**
 * Validates a Base64URL-encoded tweak code.
 * Attempts to decode and extract the first line as a preview.
 */
export function validateBase64UrlTweak(code: string): TweakValidationResult {
    if (!code || code.trim() === '') {
        return { valid: false, error: 'Code cannot be empty' };
    }

    // Basic Base64URL character validation
    if (!/^[A-Za-z0-9_-]+$/.test(code.trim())) {
        return {
            valid: false,
            error: 'Invalid Base64URL characters. Use only A-Z, a-z, 0-9, - and _',
        };
    }

    try {
        const decoded = decode(code.trim());

        if (!decoded || decoded.trim() === '') {
            return { valid: false, error: 'Decoded content is empty' };
        }

        const firstLine = decoded.split('\n', 1)[0].trim();
        return { valid: true, firstLine: firstLine || '(empty first line)' };
    } catch (error) {
        return {
            valid: false,
            error:
                error instanceof Error
                    ? `Decode failed: ${error.message}`
                    : 'Failed to decode Base64URL',
        };
    }
}

/** A custom tweak saved by the user */
export interface CustomTweak {
    id: number;
    description: string;
    type: LuaTweakType;
    /** Base64URL-encoded Lua code */
    code: string;
    /** Priority for ordering (lower loads first) */
    priority: number;
    /** Origin: saved by the user, or resolved transiently from a preset */
    source: 'user' | 'preset';
    /** Built-in file paths to replace, e.g. 'lua/eco-t3.lua' */
    replaces?: string[];
}

/** Custom tweak with enabled state */
export interface EnabledCustomTweak extends CustomTweak {
    enabled: boolean;
}

/**
 * Metadata for slot-based commands (tweakdefs/tweakunits only)
 */
export interface SlotInfo {
    index: number; // 0-9, which slot this command uses
    sources: string[]; // File paths included in this slot
    content: string; // Reconstructed Lua code for editor display
}

/**
 * A single command to be sent to game lobby
 */
export interface Command {
    type: TweakType; // 'tweakdefs' | 'tweakunits' | 'command'
    command: string; // The actual command string (e.g., "!bset tweakdefs0 [base64]")
    slot?: SlotInfo; // Present only for tweakdefs/tweakunits (not plain commands)
}

/**
 * Complete result of command generation
 */
export interface GenerationResult {
    commands: Command[]; // All generated commands in emission order
    slotUsage: {
        tweakdefs: number; // Number of tweakdefs slots used
        tweakunits: number; // Number of tweakunits slots used
    };
    droppedCustomTweaks: EnabledCustomTweak[]; // Custom tweaks that didn't fit
}

/**
 * Strips the template variable suffix (and a legacy ~ prefix, if present)
 * from a Lua file path. Used for normalising paths before comparison or
 * priority lookup.
 *
 * @example cleanLuaPath('lua/raptor-hp.template.lua{HP_MULTIPLIER=1.5}') → 'lua/raptor-hp.template.lua'
 */
export function cleanLuaPath(path: string): string {
    return path.replace(/^~/, '').replace(/\{[^}]*\}$/, '');
}

/**
 * Gets priority for a Lua file path.
 * Strips ~ prefix and template variables before lookup.
 */
function getLuaPriority(path: string): number {
    return LUA_PRIORITIES[cleanLuaPath(path)] ?? DEFAULT_LUA_PRIORITY;
}

/**
 * Gets priority for a preset tweak based on its replaced target(s).
 * Uses the first replaced target's priority: a multi-target replacement
 * inherits the slot position of the first file it replaces.
 */
function getPresetPriority(replaces: string[] = []): number {
    const [firstTarget] = replaces;
    return firstTarget === undefined
        ? DEFAULT_LUA_PRIORITY
        : getLuaPriority(firstTarget);
}

/**
 * A custom tweak as a slot of its own: its code as the user gave it, and the
 * decoded code with a manifest line for the editor.
 */
function toCustomSlot(tweak: EnabledCustomTweak): PackedSlot {
    const { firstComment, remaining } = extractFirstCommentAndRemaining(
        decode(tweak.code)
    );
    const manifestComment = `-- Custom Tweak: ${tweak.description}`;
    return {
        payload: tweak.code,
        sources: [`custom:${tweak.description}`],
        content: firstComment
            ? `-- ${firstComment}\n${manifestComment}\n${remaining}`
            : `${manifestComment}\n${remaining}`,
    };
}

/**
 * Picks the custom tweaks that get a slot, in priority order. They take the
 * slots between the packed ones that load before them and those that load
 * after them. A tweak is dropped when no slot is left, or when its command
 * would be too long.
 *
 * @param customTweaks Enabled custom tweaks sorted by priority
 * @param packedSlots Per type, how many packed slots load before and after
 */
function allocateCustomTweaks(
    customTweaks: EnabledCustomTweak[],
    packedSlots: Record<LuaTweakType, { before: number; after: number }>
): {
    slots: Record<LuaTweakType, PackedSlot[]>;
    dropped: EnabledCustomTweak[];
} {
    const slots: Record<LuaTweakType, PackedSlot[]> = {
        tweakdefs: [],
        tweakunits: [],
    };
    const dropped: EnabledCustomTweak[] = [];

    for (const tweak of customTweaks) {
        const { before, after } = packedSlots[tweak.type];
        const index = before + slots[tweak.type].length;
        const command = `!bset ${formatSlotName(tweak.type, index)} ${tweak.code}`;
        // Oversized custom tweaks are dropped gracefully instead of failing
        if (
            index >= MAX_SLOTS_PER_TYPE - after ||
            command.length > MAX_SLOT_SIZE
        ) {
            dropped.push(tweak);
            continue;
        }
        slots[tweak.type].push(toCustomSlot(tweak));
    }

    return { slots, dropped };
}

/**
 * Numbers a type's slots in load order, as BAR loads them, and writes their
 * commands.
 *
 * @throws Error if they need more slots than BAR has
 */
function toSlotCommands(type: LuaTweakType, slots: PackedSlot[]): Command[] {
    if (slots.length > MAX_SLOTS_PER_TYPE) {
        throw new Error(
            `Too many ${type} slots needed (${slots.length}). ` +
                `Maximum is ${MAX_SLOTS_PER_TYPE}. Disable some settings to reduce usage.`
        );
    }
    return slots.map((slot, index) => ({
        type,
        command: `!bset ${formatSlotName(type, index)} ${slot.payload}`,
        slot: { index, sources: slot.sources, content: slot.content },
    }));
}

/**
 * Converts Lua paths to LuaSource objects with resolved content and priority.
 * Note: mappedPaths already includes BASE_TWEAKS from getMappedData().
 */
function resolveLuaSources(
    luaFileMap: Map<string, string>,
    paths: string[]
): LuaSource[] {
    return paths.map((path) => ({
        path,
        content: resolveLuaReference(path, luaFileMap).trim(),
        priority: getLuaPriority(path),
    }));
}

/**
 * Sorts Lua sources
 */
function sortLua(sources: LuaSource[]): LuaSource[] {
    // Sort by priority (ascending: 0 loads first)
    return sources.toSorted((a, b) => a.priority - b.priority);
}

// ── Preset helpers ────────────────────────────────────────

/**
 * Filters preset tweaks to only those whose replaced targets are all active
 * in the current configuration.
 */
function filterActivePresetTweaks(
    enabledTweaks: EnabledCustomTweak[],
    activePaths: Set<string>
): EnabledCustomTweak[] {
    return enabledTweaks.filter((t) => {
        if (t.source !== 'preset') return false;
        const targets = t.replaces ?? [];
        if (targets.length === 0) return true; // Standalone preset tweaks always apply
        return targets.every((target) => activePaths.has(cleanLuaPath(target)));
    });
}

/**
 * Collects all Lua paths that are being replaced by the given preset tweaks.
 */
function collectReplacedPaths(presetTweaks: EnabledCustomTweak[]): Set<string> {
    const replaced = new Set<string>();
    for (const t of presetTweaks) {
        for (const target of t.replaces ?? []) {
            replaced.add(cleanLuaPath(target));
        }
    }
    return replaced;
}

/**
 * Converts preset tweaks of a specific type into LuaSources for packing.
 */
function resolvePresetSources(
    presetTweaks: EnabledCustomTweak[],
    tweakType: LuaTweakType
): LuaSource[] {
    return presetTweaks
        .filter((t) => t.type === tweakType)
        .map((t) => ({
            path: `preset:${t.description}`,
            content: decode(t.code).trim(),
            priority: getPresetPriority(t.replaces),
        }));
}

/**
 * Validates that no individual command exceeds MAX_SLOT_SIZE.
 *
 * @throws Error naming the offending command length
 */
function assertCommandSizes(commands: Command[]): void {
    for (const cmd of commands) {
        if (cmd.command.length > MAX_SLOT_SIZE) {
            throw new Error(
                `Command exceeds maximum length: ${cmd.command.length} > ${MAX_SLOT_SIZE}. ` +
                    'This indicates a bug in command generation.'
            );
        }
    }
}

/**
 * Generates structured commands from configuration
 * @param configuration User's selected configuration
 * @param luaFiles Available Lua files from bundle
 * @param customTweaks Optional enabled custom tweaks
 * @param presetName The active preset's name, while its settings are
 *     unchanged, for the lobby name
 *
 * @returns GenerationResult with commands, slot usage, and dropped tweaks
 */
export function generateCommands(
    configuration: Configuration,
    luaFiles: LuaFile[],
    customTweaks?: EnabledCustomTweak[],
    presetName?: string
): GenerationResult {
    const luaFileMap = new Map(luaFiles.map((f) => [f.path, f.data]));

    // 1. Map configuration to commands and Lua paths
    const {
        commands: rawCommands,
        tweakdefs: defsPaths,
        tweakunits: unitsPaths,
    } = getMappedData(configuration);

    // Build the set of active paths in the configuration
    const activePaths = new Set(
        [...defsPaths, ...unitsPaths].map((p) => cleanLuaPath(p))
    );

    // Separate preset tweaks from user custom tweaks by origin
    const enabledTweaks = customTweaks?.filter((t) => t.enabled) || [];
    const userCustomTweaks = enabledTweaks.filter((t) => t.source === 'user');

    // Filter preset tweaks to only those whose replaced targets are active
    const presetTweaks = filterActivePresetTweaks(enabledTweaks, activePaths);

    // Remove built-in paths that are replaced by preset tweaks
    const replacedPaths = collectReplacedPaths(presetTweaks);
    const filteredDefsPaths = defsPaths.filter(
        (path) => !replacedPaths.has(cleanLuaPath(path))
    );
    const filteredUnitsPaths = unitsPaths.filter(
        (path) => !replacedPaths.has(cleanLuaPath(path))
    );

    // 2. Interpolate command templates
    const interpolatedCommands = interpolateCommands(
        rawCommands,
        configuration,
        presetName
    );

    // 3. Pack tweakdefs, preset tweaks merged in. The performance options are
    // packed apart: they load after the user's custom tweaks.
    const sortedTweakdefs = sortLua([
        ...resolveLuaSources(luaFileMap, filteredDefsPaths),
        ...resolvePresetSources(presetTweaks, 'tweakdefs'),
    ]);
    const isPerformance = (source: LuaSource) =>
        source.priority >= PERFORMANCE_PRIORITY;
    const packedTweakdefs = packLuaSources(
        sortedTweakdefs.filter((source) => !isPerformance(source)),
        'tweakdefs',
        TWEAKDEFS_SLOT_BREAKS
    );
    const performanceSlots = packLuaSources(
        sortedTweakdefs.filter(isPerformance),
        'tweakdefs'
    );

    // 4. Pack tweakunits, preset tweaks merged in
    const packedTweakunits = packLuaSources(
        sortLua([
            ...resolveLuaSources(luaFileMap, filteredUnitsPaths),
            ...resolvePresetSources(presetTweaks, 'tweakunits'),
        ]),
        'tweakunits'
    );

    // 5. The user's custom tweaks get the slots between, in priority order
    // (lower loads first)
    const custom = allocateCustomTweaks(
        userCustomTweaks.toSorted((a, b) => a.priority - b.priority),
        {
            tweakdefs: {
                before: packedTweakdefs.length,
                after: performanceSlots.length,
            },
            tweakunits: { before: packedTweakunits.length, after: 0 },
        }
    );

    // 6. Every slot gets its number in load order
    const tweakdefsCommands = toSlotCommands('tweakdefs', [
        ...packedTweakdefs,
        ...custom.slots.tweakdefs,
        ...performanceSlots,
    ]);
    const tweakunitsCommands = toSlotCommands('tweakunits', [
        ...packedTweakunits,
        ...custom.slots.tweakunits,
    ]);

    // 7. Build Command[] array
    const allCommands: Command[] = [
        // Plain commands (sorted: !preset first)
        ...interpolatedCommands
            .toSorted((a, b) => {
                if (a.startsWith('!preset') && !b.startsWith('!preset'))
                    return -1;
                if (!a.startsWith('!preset') && b.startsWith('!preset'))
                    return 1;
                return 0;
            })
            .map((cmd) => ({
                type: 'command' as const,
                command: cmd,
                // No slot property for plain commands
            })),
        ...tweakdefsCommands,
        ...tweakunitsCommands,
    ];

    // 8. Validate command sizes before returning
    assertCommandSizes(allCommands);

    return {
        commands: allCommands,
        slotUsage: {
            tweakdefs: tweakdefsCommands.length,
            tweakunits: tweakunitsCommands.length,
        },
        droppedCustomTweaks: custom.dropped,
    };
}
