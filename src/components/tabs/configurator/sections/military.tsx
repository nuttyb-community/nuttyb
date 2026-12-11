'use client';

import { Checkbox, Input, SegmentedControl, Stack, Title } from '@mantine/core';

import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import { useCheckboxSetting } from '@/hooks/use-checkbox-setting';
import { ENABLED_MILITARY_TIERS } from '@/lib/command-generator/data/configuration';

export const MilitarySection: React.FC = () => {
    const { configuration, setProperty } = useConfiguratorContext();
    const isDefencesT4 = useCheckboxSetting('isDefencesT4');
    const isRFLRPCRebalance = useCheckboxSetting('isRFLRPCRebalance');
    const isRFLRPCT4 = useCheckboxSetting('isRFLRPCT4');
    const isT3UnitLauncher = useCheckboxSetting('isT3UnitLauncher');
    const isTumbleweedLauncher = useCheckboxSetting('isTumbleweedLauncher');
    const isArmComXp = useCheckboxSetting('isArmComXp');
    const isCorComXp = useCheckboxSetting('isCorComXp');
    const isLegComXp = useCheckboxSetting('isLegComXp');

    return (
        <Stack gap='md'>
            <Title order={2}>Military</Title>
            <Stack gap='sm'>
                <Input.Wrapper
                    label='Buildable military units'
                    description='Combat unit tiers that factories and commanders offer. Builders, transports and satellites are always available.'
                    size='md'
                >
                    <SegmentedControl
                        display='flex'
                        data={[...ENABLED_MILITARY_TIERS]}
                        value={configuration.enabledMilitaryTiers}
                        onChange={(value) =>
                            setProperty('enabledMilitaryTiers', value)
                        }
                    />
                </Input.Wrapper>
                <Checkbox
                    label='T4 defences'
                    description='Tier 4 defensive structures'
                    {...isDefencesT4}
                />
                <Checkbox
                    label='RFLRPC Rebalance'
                    description='Rebalance for Ragnarok, Calamity and Starfall'
                    {...isRFLRPCRebalance}
                />
                <Checkbox
                    label='T4 RFLRPC'
                    description='More powerful, T4 versions of Ragnarok, Calamity and Starfall'
                    {...isRFLRPCT4}
                />
                <Checkbox
                    label='T3 unit launcher'
                    description='Launches a random Titan, Behemoth, Juggernaut or Sol Invictus'
                    {...isT3UnitLauncher}
                />
                <Checkbox
                    label='Epic Tumbleweed launcher'
                    description='Launches Epic Tumbleweeds: huge damage, with friendly fire'
                    {...isTumbleweedLauncher}
                />
                <Input.Wrapper
                    id='commander-xp'
                    // Names the group below; there is no single input to label
                    labelElement='div'
                    label='Commander XP sharing'
                    description='A turret or mobile unit that a commander starts building gets a copy of its XP. Later, the commander gets up to half of the XP the unit earns. The weaker the unit, the less it gives.'
                    size='md'
                >
                    <Stack
                        gap='sm'
                        mt='xs'
                        role='group'
                        // Mantine's ids for the wrapper's label and description
                        aria-labelledby='commander-xp-label'
                        aria-describedby='commander-xp-description'
                    >
                        <Checkbox
                            label='Armada'
                            description='From level 2, the commander shares XP even when this is off.'
                            {...isArmComXp}
                        />
                        <Checkbox label='Cortex' {...isCorComXp} />
                        <Checkbox
                            label='Legion'
                            description='From level 3, the commander always shares XP with its drones and bot cannons, up to a quarter. When this is on, up to half.'
                            {...isLegComXp}
                        />
                    </Stack>
                </Input.Wrapper>
            </Stack>
        </Stack>
    );
};
