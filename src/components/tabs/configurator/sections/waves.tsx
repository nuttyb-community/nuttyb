'use client';

import type React from 'react';

import {
    Box,
    Button,
    Checkbox,
    Divider,
    Flex,
    Grid,
    Group,
    Stack,
    Text,
    Title,
    Tooltip,
    VisuallyHidden,
} from '@mantine/core';

import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import {
    MINI_BOSSES_WAVES,
    WAVE_IDS,
    WAVES,
    type Wave,
    type WaveId,
} from '@/lib/command-generator/data/waves';
import { buildWaveTimeline, type WaveLane } from '@/lib/waves/schedule';

const ON_COLOR = 'var(--mantine-color-teal-6)';
const OFF_COLOR = 'var(--mantine-color-dimmed)';

interface WaveTrackProps {
    lanes: WaveLane[];
    isOn: boolean;
    queenLeft: number;
}

/**
 * A wave's lanes, with the ranges under each. Bars are solid if open-ended,
 * hatched if they end.
 */
const WaveTrack: React.FC<WaveTrackProps> = ({ lanes, isOn, queenLeft }) => {
    const color = isOn ? ON_COLOR : OFF_COLOR;
    return (
        <Stack gap={4}>
            {lanes.map((lane) => (
                <Stack key={lane.text} gap={4}>
                    <Box
                        pos='relative'
                        h={10}
                        bdrs='xl'
                        bg='var(--mantine-color-default-border)'
                        aria-hidden
                    >
                        {lane.bars.map((bar) => (
                            <Box
                                key={bar.left}
                                pos='absolute'
                                top={0}
                                bottom={0}
                                left={`${bar.left}%`}
                                w={`${bar.width}%`}
                                miw={4}
                                bdrs='xl'
                                bg={
                                    bar.ends
                                        ? // A whole-pixel tile keeps the stripes evenly spaced
                                          `linear-gradient(-45deg, ${color} 25%, transparent 25% 50%, ${color} 50% 75%, transparent 75%) 0 0 / 8px 8px`
                                        : color
                                }
                            />
                        ))}
                        <Box
                            pos='absolute'
                            top={-3}
                            bottom={-3}
                            w={2}
                            left={`${queenLeft}%`}
                            bg='blue.4'
                            // A ring of page colour keeps it apart from the bars
                            style={{
                                boxShadow:
                                    '0 0 0 3px var(--mantine-color-body)',
                            }}
                        />
                    </Box>
                    <Text size='xs' c='dimmed'>
                        {lane.text}
                    </Text>
                </Stack>
            ))}
        </Stack>
    );
};

interface WaveRowProps {
    wave: Wave;
    lanes: WaveLane[];
    isOn: boolean;
    queenLeft: number;
}

const WaveRow: React.FC<WaveRowProps> = ({ wave, lanes, isOn, queenLeft }) => (
    <Grid rowGap={4} columnGap='md' align='center' py='xs'>
        <Grid.Col span={{ base: 12, sm: 5 }}>
            <Checkbox
                value={wave.id}
                label={wave.name}
                description={wave.description}
            />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 7 }}>
            <WaveTrack lanes={lanes} isOn={isOn} queenLeft={queenLeft} />
        </Grid.Col>
    </Grid>
);

export const WavesSection: React.FC = () => {
    const { configuration, setProperty } = useConfiguratorContext();
    const { waves } = configuration;
    const timeline = buildWaveTimeline(configuration);

    const setWaves = (ids: readonly WaveId[]) =>
        setProperty(
            'waves',
            WAVE_IDS.filter((id) => ids.includes(id))
        );

    return (
        <Stack gap='md'>
            <Stack gap='xs'>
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
                                variant='subtle'
                                color='gray'
                                onClick={() => setWaves(MINI_BOSSES_WAVES)}
                            >
                                Mini Bosses
                            </Button>
                        </Tooltip>
                        <Button
                            variant='subtle'
                            color='gray'
                            onClick={() => setWaves(WAVE_IDS)}
                        >
                            All
                        </Button>
                        <Button
                            variant='subtle'
                            color='gray'
                            onClick={() => setWaves([])}
                        >
                            None
                        </Button>
                    </Group>
                </Group>
                <Text size='sm' c='dimmed'>
                    A wave spawns only while raptor anger is in its range. Some
                    ranges move with your Start, income and queen settings. A
                    solid bar lasts to the end of the game; a striped bar ends,
                    at the anger shown below it. The blue line marks when the
                    queens hatch. A higher income raises anger faster, so they
                    hatch at a higher anger. Destroying hives makes them hatch
                    sooner.
                </Text>
            </Stack>
            {/* The group checks each row's Checkbox by its value */}
            <Checkbox.Group
                // Names the group for screen readers; the heading shows it
                label={<VisuallyHidden>Waves</VisuallyHidden>}
                // Inline, the empty label would still take a line of height
                labelProps={{ style: { display: 'block' } }}
                value={[...waves]}
                onChange={(ids) => setWaves(ids as WaveId[])}
            >
                <Grid rowGap={4} columnGap='md' align='flex-end'>
                    <Grid.Col span={{ base: 12, sm: 5 }}>
                        <Text size='xs' c='dimmed'>
                            Raptor anger (queens at {timeline.queenAt})
                        </Text>
                    </Grid.Col>
                    <Grid.Col span={{ base: 12, sm: 7 }}>
                        <Group justify='space-between' aria-hidden>
                            {/* Zero-width labels land exactly on their values;
                                the text overflows centred on that point */}
                            {timeline.ticks.map((tick, index) => (
                                <Flex
                                    key={tick}
                                    w={0}
                                    justify={
                                        index === 0
                                            ? 'flex-start'
                                            : index ===
                                                timeline.ticks.length - 1
                                              ? 'flex-end'
                                              : 'center'
                                    }
                                >
                                    <Text size='xs' c='dimmed'>
                                        {tick}
                                    </Text>
                                </Flex>
                            ))}
                        </Group>
                    </Grid.Col>
                </Grid>
                <Divider mt={4} />
                {timeline.waves.map(({ wave, lanes }, index) => (
                    <Box key={wave.id}>
                        {index > 0 && <Divider />}
                        <WaveRow
                            wave={wave}
                            lanes={lanes}
                            isOn={waves.includes(wave.id)}
                            queenLeft={timeline.queenLeft}
                        />
                    </Box>
                ))}
            </Checkbox.Group>
        </Stack>
    );
};
