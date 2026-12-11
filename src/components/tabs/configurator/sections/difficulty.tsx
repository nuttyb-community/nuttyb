'use client';

import type React from 'react';

import { NumberInput, SimpleGrid, Stack, Title } from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useNumberSetting } from '@/hooks/use-number-setting';

export const DifficultySection: React.FC = () => {
    const queenCount = useNumberSetting('queenCount');
    const raptorHpMult = useNumberSetting('raptorHpMult');
    const queenHpMult = useNumberSetting('queenHpMult');

    return (
        <Stack gap='md'>
            <Title order={2}>Difficulty</Title>
            <Stack gap='sm'>
                <NumberInput
                    label={
                        <LabelWithTooltip
                            label='Queen count'
                            tooltip={`Number of raptor queens (${queenCount.min} - ${queenCount.max})`}
                        />
                    }
                    {...queenCount}
                    step={1}
                    allowNegative={false}
                    required
                />
                <SimpleGrid spacing='xl' cols={2}>
                    <NumberInput
                        label={
                            <LabelWithTooltip
                                label='Queen HP multiplier'
                                tooltip={`Health of raptor queens (${queenHpMult.min} - ${queenHpMult.max})`}
                            />
                        }
                        {...queenHpMult}
                        step={0.1}
                        decimalScale={1}
                        allowNegative={false}
                        required
                    />
                    <NumberInput
                        label={
                            <LabelWithTooltip
                                label='Raptor HP multiplier'
                                tooltip={`Health of regular raptors (${raptorHpMult.min} - ${raptorHpMult.max})`}
                            />
                        }
                        {...raptorHpMult}
                        step={0.1}
                        decimalScale={1}
                        allowNegative={false}
                        required
                    />
                </SimpleGrid>
            </Stack>
        </Stack>
    );
};
