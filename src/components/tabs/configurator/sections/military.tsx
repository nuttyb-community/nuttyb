'use client';

import { Checkbox, Input, SegmentedControl, Stack, Title } from '@mantine/core';

import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import {
    ENABLED_MILITARY_TIERS,
    T3_UNIT_LAUNCHERS,
} from '@/lib/command-generator/data/configuration';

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
                <Input.Wrapper
                    label='T3 unit launcher'
                    description='v1 adds 19 launchers to the Epic Commando, built at every T3 gantry: single units such as Meatball, Javelin and Demon, plus random T1-T3 launchers for each faction. v2 launches a random Titan, Behemoth, Juggernaut or Sol Invictus.'
                    size='md'
                >
                    <SegmentedControl
                        display='flex'
                        data={[...T3_UNIT_LAUNCHERS]}
                        value={configuration.t3UnitLauncher}
                        onChange={(value) =>
                            setProperty('t3UnitLauncher', value)
                        }
                    />
                </Input.Wrapper>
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
                    label='Cortex commander XP sharing'
                    description="Turrets and combat units Cortex commanders build start with the commander's experience and pass a share of theirs back, as Armada commanders always do"
                    checked={configuration.isCorComXp}
                    onChange={(event) =>
                        setProperty('isCorComXp', event.currentTarget.checked)
                    }
                />
                <Checkbox
                    label='Legion commander XP sharing'
                    description="Turrets and combat units Legion commanders build start with the commander's experience and pass a share of theirs back, as Armada commanders always do; from level 4, their drones and bot cannons share at the same rate"
                    checked={configuration.isLegComXp}
                    onChange={(event) =>
                        setProperty('isLegComXp', event.currentTarget.checked)
                    }
                />
            </Stack>
        </Stack>
    );
};
