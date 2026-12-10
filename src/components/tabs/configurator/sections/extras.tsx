'use client';

import type React from 'react';

import { Checkbox, SimpleGrid, Stack, Title } from '@mantine/core';

import { useCheckboxSetting } from '@/hooks/use-checkbox-setting';

export const ExtrasSection: React.FC = () => {
    const isMegaNuke = useCheckboxSetting('isMegaNuke');
    const isT3GeoWalls = useCheckboxSetting('isT3GeoWalls');

    return (
        <Stack gap='md'>
            <Title order={2}>Extras</Title>
            <Stack gap='sm'>
                <SimpleGrid spacing='xl' cols={2}>
                    <Checkbox label='Mega Nuke' {...isMegaNuke} />
                    <Checkbox label='T3 Geo + Walls' {...isT3GeoWalls} />
                </SimpleGrid>
            </Stack>
        </Stack>
    );
};
