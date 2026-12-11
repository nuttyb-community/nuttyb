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
            {/* Same columns as Performance below, so the checkboxes line up */}
            <SimpleGrid spacing='xl' cols={{ base: 1, md: 2 }}>
                <Checkbox
                    label='Mega Nuke'
                    description='The nuclear silo becomes a mega nuke with a much larger blast. Each player can build one. Raptors can no longer build anti-nukes.'
                    {...isMegaNuke}
                />
                <Checkbox
                    label='T3 Geo + Walls'
                    description='Adds a T3 geothermal plant and a T3 wall for each faction, built by T2 constructors and T3 aides.'
                    {...isT3GeoWalls}
                />
            </SimpleGrid>
        </Stack>
    );
};
