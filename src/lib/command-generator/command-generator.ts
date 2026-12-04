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
import type { LuaSource } from './packer';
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
    /** Built-in file path(s) to replace, e.g. 'lua/eco-t3.lua' */
    replaces?: string | string[];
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
 * Normalises a `replaces` value (which may be a single string or an array)
 * into a guaranteed array. Blank entries are dropped, so an empty value
 * replaces nothing.
 */
function normalizeReplaces(replaces?: string | string[]): string[] {
    return [replaces ?? []].flat().filter((path) => path.trim() !== '');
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
function getPresetPriority(replaces?: string | string[]): number {
    const [firstTarget] = normalizeReplaces(replaces);
    return firstTarget === undefined
        ? DEFAULT_LUA_PRIORITY
        : getLuaPriority(firstTarget);
}

/** A single custom tweak allocation */
interface CustomTweakAllocation {
    tweak: EnabledCustomTweak;
    slotIndex: number;
    command: string;
}

/** Result of allocating custom tweaks to slots */
interface CustomTweakAllocationResult {
    dropped: EnabledCustomTweak[];
    allocated: { tweakdefs: number; tweakunits: number };
    allocations: CustomTweakAllocation[];
}

/**
 * Allocates slots for custom tweaks and generates !bset commands.
 *
 * @param usedSlots Slot indices already occupied by packed sources, per type
 * @param customTweaks Enabled custom tweaks sorted by priority
 * @param slotLimits Per type, the slot index custom tweaks must stay below
 */
function allocateCustomTweaks(
    usedSlots: Record<LuaTweakType, Set<number>>,
    customTweaks: EnabledCustomTweak[] | undefined,
    slotLimits: Record<LuaTweakType, number>
): CustomTweakAllocationResult {
    if (!customTweaks || customTweaks.length === 0) {
        return {
            dropped: [],
            allocated: { tweakdefs: 0, tweakunits: 0 },
            allocations: [],
        };
    }

    const allocations: CustomTweakAllocation[] = [];
    const dropped: EnabledCustomTweak[] = [];
    const allocated = { tweakdefs: 0, tweakunits: 0 };

    for (const tweak of customTweaks) {
        // Find first available slot (slot 0 is reserved for packed sources)
        let slot: number | null = null;
        for (let i = 1; i < slotLimits[tweak.type]; i++) {
            if (!usedSlots[tweak.type].has(i)) {
                slot = i;
                break;
            }
        }

        if (slot === null) {
            dropped.push(tweak);
            continue;
        }

        usedSlots[tweak.type].add(slot);
        allocated[tweak.type]++;
        const slotName = formatSlotName(tweak.type, slot);
        const command = `!bset ${slotName} ${tweak.code}`;

        // Validate command size before allocation
        // Oversized custom tweaks are dropped gracefully instead of failing
        if (command.length > MAX_SLOT_SIZE) {
            dropped.push(tweak);
            usedSlots[tweak.type].delete(slot); // Free the slot
            allocated[tweak.type]--;
            continue;
        }

        allocations.push({
            tweak,
            slotIndex: slot,
            command,
        });
    }

    return {
        dropped,
        allocated,
        allocations,
    };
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
        const targets = normalizeReplaces(t.replaces);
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
        for (const target of normalizeReplaces(t.replaces)) {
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
 * @param difficulty The active built-in preset's name, while its settings are
 *     unchanged, for the lobby name
 *
 * @returns GenerationResult with commands, slot usage, and dropped tweaks
 */
export function generateCommands(
    configuration: Configuration,
    luaFiles: LuaFile[],
    customTweaks?: EnabledCustomTweak[],
    difficulty?: string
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
        difficulty
    );

    // 3. Resolve and pack tweakdefs (including preset tweaks merged into main pack).
    // The performance options are packed apart, after the user's custom tweaks.
    const tweakdefsSources = resolveLuaSources(luaFileMap, filteredDefsPaths);
    const sortedTweakdefs = sortLua([
        ...tweakdefsSources,
        ...resolvePresetSources(presetTweaks, 'tweakdefs'),
    ]);
    const isPerformance = (source: LuaSource) =>
        source.priority >= PERFORMANCE_PRIORITY;
    const tweakdefsResult = packLuaSources(
        sortedTweakdefs.filter((source) => !isPerformance(source)),
        'tweakdefs',
        TWEAKDEFS_SLOT_BREAKS
    );
    const performanceSources = sortedTweakdefs.filter(isPerformance);
    // Counted first, so the custom tweaks leave enough slots free for them
    const performanceSlotCount = packLuaSources(performanceSources, 'tweakdefs')
        .commands.length;

    // 4. Resolve and pack tweakunits (including preset tweaks merged into main pack)
    const tweakunitsSources = resolveLuaSources(luaFileMap, filteredUnitsPaths);
    const sortedTweakunits = sortLua([
        ...tweakunitsSources,
        ...resolvePresetSources(presetTweaks, 'tweakunits'),
    ]);
    const tweakunitsResult = packLuaSources(sortedTweakunits, 'tweakunits');

    // 5. Allocate user custom tweaks to separate slots (sorted by priority first)
    // Slot indices come straight from the packer's structured output.
    const usedSlots: Record<LuaTweakType, Set<number>> = {
        tweakdefs: new Set(
            tweakdefsResult.commands.flatMap((cmd) =>
                cmd.slot ? [cmd.slot.index] : []
            )
        ),
        tweakunits: new Set(
            tweakunitsResult.commands.flatMap((cmd) =>
                cmd.slot ? [cmd.slot.index] : []
            )
        ),
    };

    // Sort custom tweaks by priority before allocation (lower priority loads first)
    const sortedCustomTweaks = userCustomTweaks.toSorted(
        (a, b) => a.priority - b.priority
    );

    const allocationResult = allocateCustomTweaks(
        usedSlots,
        sortedCustomTweaks,
        {
            tweakdefs: MAX_SLOTS_PER_TYPE - performanceSlotCount,
            tweakunits: MAX_SLOTS_PER_TYPE,
        }
    );

    // 5a. The performance options take the slots after every other tweakdefs
    const performanceResult = packLuaSources(
        performanceSources,
        'tweakdefs',
        [],
        Math.max(-1, ...usedSlots.tweakdefs) + 1
    );

    // 5b. Convert custom tweak allocations to Command objects
    const customCommands: Command[] = allocationResult.allocations.map(
        (allocation) => {
            const decoded = decode(allocation.tweak.code);
            const { firstComment, remaining } =
                extractFirstCommentAndRemaining(decoded);

            const manifestComment = `-- Custom Tweak: ${allocation.tweak.description}`;
            const finalContent = firstComment
                ? `-- ${firstComment}\n${manifestComment}\n${remaining}`
                : `${manifestComment}\n${remaining}`;

            return {
                type: allocation.tweak.type,
                command: allocation.command,
                slot: {
                    index: allocation.slotIndex,
                    sources: [`custom:${allocation.tweak.description}`],
                    content: finalContent,
                },
            };
        }
    );

    // 6. Build Command[] array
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
        // Tweakdefs commands in slot order: packed, custom, performance options
        ...tweakdefsResult.commands,
        ...customCommands.filter((cmd) => cmd.type === 'tweakdefs'),
        ...performanceResult.commands,
        // Tweakunits commands (already structured from packer), then custom ones
        ...tweakunitsResult.commands,
        ...customCommands.filter((cmd) => cmd.type === 'tweakunits'),
    ];

    // 7. Validate command sizes before returning
    assertCommandSizes(allCommands);

    return {
        commands: allCommands,
        slotUsage: {
            tweakdefs:
                tweakdefsResult.slotUsage.used +
                allocationResult.allocated.tweakdefs +
                performanceResult.slotUsage.used,
            tweakunits:
                tweakunitsResult.slotUsage.used +
                allocationResult.allocated.tweakunits,
        },
        droppedCustomTweaks: allocationResult.dropped,
    };
}
