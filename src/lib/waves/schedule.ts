/**
 * Anger windows as the wave files compute them, for showing in the
 * configurator. Mirrors lua/waves/*.lua at 12 players and the default spawn
 * count multiplier.
 */

import type { StartOption } from '@/lib/command-generator/data/configuration';
import {
    BASE_COMMANDS,
    CONFIGURATION_MAPPING,
} from '@/lib/command-generator/data/configuration-mapping';
import type { WaveBound, WaveWindow } from '@/lib/command-generator/data/waves';

export interface ScheduleSettings {
    /** Sets the queen time and grace period the wave files time windows by */
    start: StartOption;
    /** Raises raptor anger faster, which moves the queens and Doombringers */
    incomeMult: number;
    queenCount: number;
    queenHpMult: number;
}

/** How much a longer queen time stretches the queenling schedule (70-125) */
function queenStretch(queenTimeMult: number): number {
    const mult = Math.max(1, queenTimeMult);
    return ((mult * 125) / 1.3 - 70) / (125 - 70);
}

/** A queen-timed anger value, as queenAnger() in the wave files */
function queenAnger(anger: number, queenTimeMult: number): number {
    return Math.floor(70 + (anger - 70) * queenStretch(queenTimeMult));
}

/** A number a list of lobby commands sets, e.g. `!startmetal 10000` */
function getCommandNumber(
    commands: readonly string[] | undefined,
    option: string
): number | undefined {
    for (const line of commands ?? []) {
        const words = line.replace(/^!/, '').split(' ');
        if (words[0]?.toLowerCase() === 'bset') words.shift();
        if (words[0] === option) {
            const value = Number(words[1]);
            return Number.isFinite(value) ? value : undefined;
        }
    }
    return undefined;
}

const getStartNumber = (start: StartOption, option: string) =>
    getCommandNumber(
        CONFIGURATION_MAPPING.start.values[start]?.command,
        option
    );

/** The queen time multiplier a start option sets in the lobby */
export function getQueenTimeMult(start: StartOption): number {
    return getStartNumber(start, 'raptor_queentimemult') ?? 1.3;
}

/** Epic difficulty's grace period and queen time, in seconds (raptor_spawn_defs.lua) */
const EPIC_GRACE_SECONDS = 4 * 60;
const EPIC_QUEEN_SECONDS = 30 * 60;

/** BAR stops raising anger here, so a window that starts later never spawns */
const MAX_ANGER = 999;

/**
 * How much faster BAR raises raptor anger for a richer economy:
 * raptor_spawn_defs.lua's economyScale, from the base commands' economy
 * settings and the income multiplier, as raptor_spawner_defense.lua applies it.
 */
function getAngerEconomyFactor(incomeMult: number): number {
    const base = (option: string, fallback: number) =>
        getCommandNumber(BASE_COMMANDS, option) ?? fallback;
    const startResource = (option: string) =>
        ((base(option, 1000) - 1000) / 9000 + 1) * 0.1 + 0.9;
    const economy =
        incomeMult *
        (0.67 + base('multiplier_metalextraction', 1) * 0.33) *
        (0.67 + base('multiplier_energyconversion', 1) * 0.33) *
        (0.67 + base('multiplier_energyproduction', 1) * 0.33) *
        startResource('startmetal') *
        startResource('startenergy');
    const economyScale = Math.min(5, economy * 0.33 + 0.67);
    return economyScale * 0.5 + 0.5;
}

/**
 * The raptor anger when the queens hatch, as raptor_spawner_defense.lua works
 * it out for Epic difficulty, which the base commands set. Players who destroy
 * hives and raptor structures make the queens hatch sooner, at a lower anger.
 */
export function getQueenArrivalAnger(
    start: StartOption,
    incomeMult: number
): number {
    const queenTimeMult = getQueenTimeMult(start);
    const graceMult = getStartNumber(start, 'raptor_graceperiodmult') ?? 1;
    const grace = EPIC_GRACE_SECONDS * graceMult;
    const queenTime = EPIC_QUEEN_SECONDS * queenTimeMult + grace;
    // Queen hatch rounds up, so it reaches 100% once 99% of the time has
    // passed, at the spawner's next update (frame 16 of each second)
    const updateOffset = 16 / 30;
    const hatchTime =
        Math.floor(grace + 0.99 * (queenTime - grace) - updateOffset) +
        1 +
        updateOffset;
    // A longer grace period doesn't delay anger: it counts from the usual one
    const angerStart = graceMult <= 1 ? grace : grace / graceMult;
    const anger =
        ((hatchTime - angerStart) / (queenTime / queenTimeMult - angerStart)) *
        100;
    return Math.min(
        MAX_ANGER,
        Math.ceil(anger * getAngerEconomyFactor(incomeMult))
    );
}

/** When Doombringers arrive in Raptors, as in lua/waves/doombringer.lua */
function doombringerAnger({
    start,
    incomeMult,
    queenCount,
    queenHpMult,
}: ScheduleSettings): number {
    // BAR's Epic queen has 1,875,000 health times the queen HP multiplier
    const angerScale = Math.min(10, (queenHpMult / 1.3) * 0.9);
    const threshold = 20;
    const exponentialPart =
        10 * 1.06 ** Math.max(0, Math.min(queenCount, threshold) - 8);
    const extraQueens = Math.max(0, queenCount - threshold);
    const linearPart =
        extraQueens <= 80
            ? 0.6 * extraQueens - (extraQueens * extraQueens) / 270
            : 24.3 + (extraQueens - 80) * 0.15;
    const extraAnger = Math.ceil(angerScale * (exponentialPart + linearPart));
    const delay = 40;
    // After the queens hatch, with the extra anger raised at the same rate
    const anger =
        getQueenArrivalAnger(start, incomeMult) +
        Math.ceil((extraAnger + delay) * getAngerEconomyFactor(incomeMult));
    return Math.min(anger, MAX_ANGER);
}

function resolveBound(bound: WaveBound, settings: ScheduleSettings): number {
    if (bound === 'doom') return doombringerAnger(settings);
    if (typeof bound === 'object') {
        const queenTimeMult = getQueenTimeMult(settings.start);
        return queenAnger(bound.q, queenTimeMult) - (bound.minus ?? 0);
    }
    return bound;
}

/** A wave window with its anger values worked out */
export interface ResolvedWindow {
    label: string;
    from: number;
    /** null when the wave lasts for the rest of the game */
    to: number | null;
}

export function resolveWindow(
    window: WaveWindow,
    settings: ScheduleSettings
): ResolvedWindow {
    return {
        label: window.label ?? '',
        from: resolveBound(window.from, settings),
        to: window.to === undefined ? null : resolveBound(window.to, settings),
    };
}

/** "70–85", "85+" */
export function formatWindow({ from, to }: ResolvedWindow): string {
    return to === null ? `${from}+` : `${from}–${to}`;
}
