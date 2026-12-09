'use client';

import { Checkbox, Input, SegmentedControl, Stack, Title } from '@mantine/core';

import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import { ENABLED_MILITARY_TIERS } from '@/lib/command-generator/data/configuration';

export const MilitarySection: React.FC = () => {
    const { configuration, setProperty } = useConfiguratorContext();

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
                    checked={configuration.isDefencesT4}
                    onChange={(event) =>
                        setProperty('isDefencesT4', event.currentTarget.checked)
                    }
                />
                <Checkbox
                    label='RFLRPC Rebalance'
                    description='Rebalance for Ragnarok, Calamity and Starfall'
                    checked={configuration.isRFLRPCRebalance}
                    onChange={(event) =>
                        setProperty(
                            'isRFLRPCRebalance',
                            event.currentTarget.checked
                        )
                    }
                />
                <Checkbox
                    label='T4 RFLRPC'
                    description='More powerful, T4 versions of Ragnarok, Calamity and Starfall'
                    checked={configuration.isRFLRPCT4}
                    onChange={(event) =>
                        setProperty('isRFLRPCT4', event.currentTarget.checked)
                    }
                />
                <Checkbox
                    label='T3 unit launcher'
                    description='Launches a random Titan, Behemoth, Juggernaut or Sol Invictus'
                    checked={configuration.isT3UnitLauncher}
                    onChange={(event) =>
                        setProperty(
                            'isT3UnitLauncher',
                            event.currentTarget.checked
                        )
                    }
                />
                <Checkbox
                    label='Epic Tumbleweed launcher'
                    description='Launches Epic Tumbleweeds: huge damage, with friendly fire'
                    checked={configuration.isTumbleweedLauncher}
                    onChange={(event) =>
                        setProperty(
                            'isTumbleweedLauncher',
                            event.currentTarget.checked
                        )
                    }
                />
                <Checkbox
                    label='Armada commander XP sharing'
                    description="Turrets and combat units Armada commanders build start with the commander's experience and pass a share of theirs back"
                    checked={configuration.isArmComXp}
                    onChange={(event) =>
                        setProperty('isArmComXp', event.currentTarget.checked)
                    }
                />
                <Checkbox
                    label='Cortex commander XP sharing'
                    description="Turrets and combat units Cortex commanders build start with the commander's experience and pass a share of theirs back"
                    checked={configuration.isCorComXp}
                    onChange={(event) =>
                        setProperty('isCorComXp', event.currentTarget.checked)
                    }
                />
                <Checkbox
                    label='Legion commander XP sharing'
                    description="Turrets and combat units Legion commanders build start with the commander's experience and pass a share of theirs back; from level 4, their drones and bot cannons share at the same rate"
                    checked={configuration.isLegComXp}
                    onChange={(event) =>
                        setProperty('isLegComXp', event.currentTarget.checked)
                    }
                />
            </Stack>
        </Stack>
    );
};
