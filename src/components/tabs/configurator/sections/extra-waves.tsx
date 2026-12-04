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

const describeWindow = (window: ResolvedWindow) =>
    `${window.label ? `${window.label} ` : ''}${formatWindow(window)}`;

interface WaveTrackProps {
    windows: ResolvedWindow[];
    isOn: boolean;
    queenAt: number;
    timelineMax: number;
}

/** A wave's anger windows as bars; open-ended ones fade out */
const WaveTrack: React.FC<WaveTrackProps> = ({
    windows,
    isOn,
    queenAt,
    timelineMax,
}) => {
    const color = isOn ? ON_COLOR : OFF_COLOR;
    return (
        <Box
            pos='relative'
            h={10}
            bdrs='xl'
            bg='var(--mantine-color-default-border)'
            aria-hidden
        >
            {windows.map((window) => {
                const isOpen = window.to === null || window.to > timelineMax;
                const from = Math.min(window.from, timelineMax - 4);
                const to =
                    isOpen || window.to === null ? timelineMax : window.to;
                return (
                    <Box
                        key={`${window.label}${window.from}`}
                        pos='absolute'
                        top={0}
                        bottom={0}
                        left={`${percent(from, timelineMax)}%`}
                        w={`${percent(to, timelineMax) - percent(from, timelineMax)}%`}
                        miw={4}
                        bdrs='xl'
                        bg={
                            isOpen
                                ? `linear-gradient(90deg, ${color} 70%, transparent)`
                                : color
                        }
                        title={describeWindow(window)}
                    />
                );
            })}
            <Box
                pos='absolute'
                top={-3}
                bottom={-3}
                w={2}
                left={`${percent(queenAt, timelineMax)}%`}
                bg='orange.7'
            />
        </Box>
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
            <Stack gap={4}>
                <WaveTrack
                    windows={windows}
                    isOn={isOn}
                    queenAt={queenAt}
                    timelineMax={timelineMax}
                />
                <Text size='xs' c='dimmed'>
                    {windows.map(describeWindow).join(' · ')}
                </Text>
            </Stack>
        </Grid.Col>
    </Grid>
);

export const ExtraWavesSection: React.FC = () => {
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
                    <Title order={2}>Extra Waves</Title>
                    <Text size='sm' c='dimmed'>
                        {waves.length} of {WAVES.length} selected
                    </Text>
                </Stack>
                <Group gap='xs'>
                    <Button
                        size='xs'
                        variant='subtle'
                        title='The five waves of the original Mini Bosses challenge'
                        onClick={() => setWaves(MINI_BOSSES_WAVES)}
                    >
                        Mini Bosses
                    </Button>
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
                Each wave spawns only while raptor anger is inside its window.
                Windows follow your start and queen settings; a fading bar keeps
                going for the rest of the game. The orange line marks when the
                queens hatch: a higher income makes anger climb faster, so they
                arrive at a higher anger. Destroying hives brings them sooner.
            </Text>
            <Stack gap={0}>
                <Grid rowGap={4} columnGap='md' align='flex-end'>
                    <Grid.Col span={{ base: 12, sm: 5 }}>
                        <Text size='xs' c='dimmed'>
                            Anger · queens arrive at {queenAt}
                        </Text>
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 7 }}>
                        <Group justify='space-between' aria-hidden>
                            {timelineTicks.map((tick) => (
                                <Text key={tick} size='xs' c='dimmed'>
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
