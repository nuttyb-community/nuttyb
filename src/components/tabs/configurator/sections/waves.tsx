'use client';

import type React from 'react';
import { useMemo } from 'react';

import {
    Box,
    Button,
    Checkbox,
    Divider,
    Grid,
    Group,
    Stack,
    Text,
    Title,
    Tooltip,
} from '@mantine/core';

import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import {
    MINI_BOSSES_WAVES,
    WAVE_IDS,
    WAVES,
    type Wave,
    type WaveId,
} from '@/lib/command-generator/data/waves';
import {
    formatWindow,
    getQueenArrivalAnger,
    type ResolvedWindow,
    resolveWindow,
} from '@/lib/waves/schedule';

/** Right edge of the wave timeline, in anger, unless the queens arrive later */
const TIMELINE_MIN_MAX = 200;
const TIMELINE_TICK_COUNT = 4;

const ON_COLOR = 'var(--mantine-color-teal-6)';
const OFF_COLOR = 'var(--mantine-color-dimmed)';

/** Where an anger value sits on a timeline ending at max, in percent */
function percent(anger: number, max: number): number {
    return (Math.min(Math.max(anger, 0), max) / max) * 100;
}

/** "Acid 60+", or "100–105, 112–117" for unlabelled windows sharing a lane */
const describeLane = (label: string, windows: ResolvedWindow[]) =>
    `${label ? `${label} ` : ''}${windows.map(formatWindow).join(', ')}`;

/** Windows grouped by label, in order: one lane per unit type */
function toLanes(windows: ResolvedWindow[]): Map<string, ResolvedWindow[]> {
    const lanes = new Map<string, ResolvedWindow[]>();
    for (const window of windows) {
        lanes.set(window.label, [...(lanes.get(window.label) ?? []), window]);
    }
    return lanes;
}

interface WaveTrackProps {
    windows: ResolvedWindow[];
    isOn: boolean;
    queenAt: number;
    timelineMax: number;
}

/**
 * A wave's anger windows, one lane per label so overlapping windows stay
 * visible, with the ranges under it. Bars are solid if open-ended, hatched if
 * they end.
 */
const WaveTrack: React.FC<WaveTrackProps> = ({
    windows,
    isOn,
    queenAt,
    timelineMax,
}) => {
    const color = isOn ? ON_COLOR : OFF_COLOR;
    return (
        <Stack gap={4}>
            {[...toLanes(windows)].map(([label, laneWindows]) => (
                <Stack key={label} gap={4}>
                    <Box
                        pos='relative'
                        h={10}
                        bdrs='xl'
                        bg='var(--mantine-color-default-border)'
                        aria-hidden
                    >
                        {laneWindows
                            // A window that starts past the edge gets no bar;
                            // the range text under the lane says when it starts
                            .filter((window) => window.from < timelineMax)
                            .map((window) => {
                                const from = Math.min(
                                    window.from,
                                    timelineMax - 4
                                );
                                // percent() cuts a window that ends past the edge at the edge
                                const to = window.to ?? timelineMax;
                                return (
                                    <Box
                                        key={window.from}
                                        pos='absolute'
                                        top={0}
                                        bottom={0}
                                        left={`${percent(from, timelineMax)}%`}
                                        w={`${percent(to, timelineMax) - percent(from, timelineMax)}%`}
                                        miw={4}
                                        bdrs='xl'
                                        bg={
                                            window.to === null
                                                ? color
                                                : // A whole-pixel tile keeps the stripes evenly spaced
                                                  `linear-gradient(-45deg, ${color} 25%, transparent 25% 50%, ${color} 50% 75%, transparent 75%) 0 0 / 8px 8px`
                                        }
                                    />
                                );
                            })}
                        <Box
                            pos='absolute'
                            top={-3}
                            bottom={-3}
                            w={2}
                            left={`${percent(queenAt, timelineMax)}%`}
                            bg='blue.4'
                            // A ring of page colour keeps it apart from the bars
                            style={{
                                boxShadow:
                                    '0 0 0 3px var(--mantine-color-body)',
                            }}
                        />
                    </Box>
                    <Text size='xs' c='dimmed'>
                        {describeLane(label, laneWindows)}
                    </Text>
                </Stack>
            ))}
        </Stack>
    );
};

interface WaveRowProps {
    wave: Wave;
    windows: ResolvedWindow[];
    isOn: boolean;
    queenAt: number;
    timelineMax: number;
    onToggle: (id: WaveId, isOn: boolean) => void;
}

const WaveRow: React.FC<WaveRowProps> = ({
    wave,
    windows,
    isOn,
    queenAt,
    timelineMax,
    onToggle,
}) => (
    <Grid rowGap={4} columnGap='md' align='center' py='xs'>
        <Grid.Col span={{ base: 12, sm: 5 }}>
            <Checkbox
                label={wave.name}
                description={wave.description}
                checked={isOn}
                onChange={(event) =>
                    onToggle(wave.id, event.currentTarget.checked)
                }
            />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 7 }}>
            <WaveTrack
                windows={windows}
                isOn={isOn}
                queenAt={queenAt}
                timelineMax={timelineMax}
            />
        </Grid.Col>
    </Grid>
);

export const WavesSection: React.FC = () => {
    const { configuration, setProperty } = useConfiguratorContext();
    const { waves, start, queenCount, queenHpMult, incomeMult } = configuration;

    const settings = useMemo(
        () => ({ start, incomeMult, queenCount, queenHpMult }),
        [start, incomeMult, queenCount, queenHpMult]
    );
    const queenAt = getQueenArrivalAnger(start, incomeMult);
    // Room for the queen marker when a rich economy makes anger climb faster
    const timelineMax = Math.max(
        TIMELINE_MIN_MAX,
        Math.ceil(queenAt / 100) * 100
    );
    const timelineTicks = Array.from(
        { length: TIMELINE_TICK_COUNT + 1 },
        (_, index) => (timelineMax / TIMELINE_TICK_COUNT) * index
    );

    const setWaves = (ids: readonly WaveId[]) =>
        setProperty(
            'waves',
            WAVE_IDS.filter((id) => ids.includes(id))
        );
    const toggleWave = (id: WaveId, isOn: boolean) =>
        setWaves(isOn ? [...waves, id] : waves.filter((wave) => wave !== id));

    return (
        <Stack gap='md'>
            <Group justify='space-between' align='flex-end'>
                <Stack gap={0}>
                    <Title order={2}>Waves</Title>
                    <Text size='sm' c='dimmed'>
                        {waves.length} of {WAVES.length} selected
                    </Text>
                </Stack>
                <Group gap='xs'>
                    <Tooltip label='Selects only the five waves of the former Mini Bosses challenge'>
                        <Button
                            size='xs'
                            variant='subtle'
                            onClick={() => setWaves(MINI_BOSSES_WAVES)}
                        >
                            Mini Bosses
                        </Button>
                    </Tooltip>
                    <Button
                        size='xs'
                        variant='subtle'
                        onClick={() => setWaves(WAVE_IDS)}
                    >
                        All
                    </Button>
                    <Button
                        size='xs'
                        variant='subtle'
                        onClick={() => setWaves([])}
                    >
                        None
                    </Button>
                </Group>
            </Group>
            <Text size='sm' c='dimmed'>
                A wave spawns only while raptor anger is in its range. Some
                ranges move with your Start, income and queen settings. A solid
                bar lasts to the end of the game; a striped bar ends, at the
                anger shown below it. The blue line marks when the queens hatch.
                A higher income raises anger faster, so they hatch at a higher
                anger. Destroying hives makes them hatch sooner.
            </Text>
            <Stack gap={0}>
                <Grid rowGap={4} columnGap='md' align='flex-end'>
                    <Grid.Col span={{ base: 12, sm: 5 }}>
                        <Text size='xs' c='dimmed'>
                            Raptor anger (queens at {queenAt})
                        </Text>
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 7 }}>
                        <Group justify='space-between' aria-hidden>
                            {/* Zero-width labels land exactly on their values;
                                the text overflows centred on that point */}
                            {timelineTicks.map((tick, index) => (
                                <Text
                                    key={tick}
                                    size='xs'
                                    c='dimmed'
                                    w={0}
                                    display='flex'
                                    style={{
                                        whiteSpace: 'nowrap',
                                        justifyContent:
                                            index === 0
                                                ? 'flex-start'
                                                : index === TIMELINE_TICK_COUNT
                                                  ? 'flex-end'
                                                  : 'center',
                                    }}
                                >
                                    {tick}
                                </Text>
                            ))}
                        </Group>
                    </Grid.Col>
                </Grid>
                <Divider mt={4} />
                {WAVES.map((wave, index) => (
                    <Box key={wave.id}>
                        {index > 0 && <Divider />}
                        <WaveRow
                            wave={wave}
                            windows={wave.windows.map((window) =>
                                resolveWindow(window, settings)
                            )}
                            isOn={waves.includes(wave.id)}
                            queenAt={queenAt}
                            timelineMax={timelineMax}
                            onToggle={toggleWave}
                        />
                    </Box>
                ))}
            </Stack>
        </Stack>
    );
};
