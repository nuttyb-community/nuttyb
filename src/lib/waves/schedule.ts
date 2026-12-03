/**
 * Anger windows as the wave files compute them, for showing in the
 * configurator. Mirrors lua/waves/*.lua at 12 players and the default spawn
 * count multiplier.
 */

import type { StartOption } from '@/lib/command-generator/data/configuration';
import { CONFIGURATION_MAPPING } from '@/lib/command-generator/data/configuration-mapping';
import type { WaveBound, WaveWindow } from '@/lib/command-generator/data/waves';

export interface ScheduleSettings {
    /** `raptor_queentimemult`: queens arrive at this times 100 anger */
    queenTimeMult: number;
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

/** When Doombringers arrive, as in lua/waves/doombringer.lua */
function doombringerAnger({
    queenTimeMult,
    queenCount,
    queenHpMult,
}: ScheduleSettings): number {
    // The epic queen's health is 1,250,000 times the queen HP multiplier
    const angerScale = Math.min(10, (queenHpMult / 1.3) * 0.9);
    const threshold = 20;
    const exponentialPart =
        10 * 1.06 ** Math.max(0, Math.min(queenCount, threshold) - 8);
    const extraQueens = Math.max(0, queenCount - threshold);
    const linearPart =
        extraQueens <= 80
            ? 0.6 * extraQueens - (extraQueens * extraQueens) / 270
            : 24.3 + (extraQueens - 80) * 0.15;
    const delay = 40;
    return (
        Math.max(1, queenTimeMult) * 100 +
        Math.ceil(angerScale * (exponentialPart + linearPart)) +
        delay
    );
}

function resolveBound(bound: WaveBound, settings: ScheduleSettings): number {
    if (bound === 'doom') return Math.round(doombringerAnger(settings));
    if (typeof bound === 'object') {
        return queenAnger(bound.q, settings.queenTimeMult) - (bound.minus ?? 0);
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

/** The queen time multiplier a start option sets in the lobby */
export function getQueenTimeMult(start: StartOption): number {
    const command = CONFIGURATION_MAPPING.start.values[start]?.command?.find(
        (line) => line.startsWith('!raptor_queentimemult ')
    );
    const mult = Number(command?.split(' ')[1]);
    return Number.isFinite(mult) ? mult : 1.3;
}
