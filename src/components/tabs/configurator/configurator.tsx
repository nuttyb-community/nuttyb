'use client';

import type React from 'react';

import { Box, Group, SimpleGrid, Stack, Title } from '@mantine/core';

import { PresetShowcase } from './preset-showcase';
import { ResetButton } from './reset-button';
import { CustomTweaksSection } from './sections/custom-tweaks';
import { DifficultySection } from './sections/difficulty';
import { EconomySection } from './sections/economy';
import { ExtrasSection } from './sections/extras';
import { GeneralSettingsSection } from './sections/general-settings';
import { MilitarySection } from './sections/military';
import { PerformanceSection } from './sections/performance';
import { WavesSection } from './sections/waves';

export const Configurator: React.FC = () => (
    <Stack gap='lg'>
        {/* The heading lives in this column so the commands panel starts at
            the same height and fits the window */}
        <Group justify='space-between'>
            <Title order={1}>Configurator</Title>
            <ResetButton />
        </Group>
        <Stack gap='xl'>
            <PresetShowcase />
            <SimpleGrid spacing='xl' cols={{ base: 1, md: 2 }}>
                <GeneralSettingsSection />
                <DifficultySection />
                <EconomySection />
                <MilitarySection />
                {/* Spans both columns: the wave timelines need the width */}
                <Box style={{ gridColumn: '1 / -1' }}>
                    <WavesSection />
                </Box>
                <ExtrasSection />
            </SimpleGrid>
            <PerformanceSection />
            <CustomTweaksSection />
        </Stack>
    </Stack>
);
