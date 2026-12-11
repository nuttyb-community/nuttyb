'use client';

import type React from 'react';

import {
    Checkbox,
    Input,
    NumberInput,
    SegmentedControl,
    SimpleGrid,
    Stack,
    Text,
    Title,
} from '@mantine/core';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useConfiguratorContext } from '@/components/contexts/configurator-context';
import { useCheckboxSetting } from '@/hooks/use-checkbox-setting';
import { useNumberSetting } from '@/hooks/use-number-setting';
import {
    ECO_MAX_TIERS,
    ECO_STYLES,
} from '@/lib/command-generator/data/configuration';

export const EconomySection: React.FC = () => {
    const { configuration, setProperty } = useConfiguratorContext();
    const isT4Eco = useCheckboxSetting('isT4Eco');
    const isCrossFactionT2 = useCheckboxSetting('isCrossFactionT2');

    const incomeMult = useNumberSetting('incomeMult');
    const buildPowerMult = useNumberSetting('buildPowerMult');
    const buildDistMult = useNumberSetting('buildDistMult');
    const t3AideCap = useNumberSetting('t3AideCap');

    return (
        <Stack gap='md'>
            <Title order={2}>Economy & Production</Title>
            <Stack gap='sm'>
                <Input.Wrapper
                    label='Economy style'
                    description='Classic NuttyB experience or fully upgradeable fusion reactors and energy converters.'
                    size='md'
                >
                    <SegmentedControl
                        display='flex'
                        data={[...ECO_STYLES]}
                        value={configuration.ecoStyle}
                        onChange={(value) => setProperty('ecoStyle', value)}
                    />
                </Input.Wrapper>
                {configuration.ecoStyle === 'Classic' && (
                    <Stack gap='sm'>
                        <Text size='sm' c='dimmed'>
                            Adds T3 fusion reactors and energy converters.
                        </Text>
                        <Checkbox
                            label='T4 eco'
                            description="Adds T4 fusion reactors and energy converters, built by T2 constructors and T3 aides. They don't explode when destroyed."
                            {...isT4Eco}
                        />
                    </Stack>
                )}
                {configuration.ecoStyle === 'Evolving' && (
                    <Stack gap='sm'>
                        <Text size='sm' c='dimmed'>
                            T1+ fusion reactors and T2+ converters are
                            upgradeable by building the next tier on top, up to
                            the chosen max. T4+ buildings are non-explosive.
                        </Text>
                        <Input.Wrapper label='Maximum available tier' size='md'>
                            <SegmentedControl
                                display='flex'
                                data={ECO_MAX_TIERS.map((tier) => ({
                                    label: `T${tier}`,
                                    value: String(tier),
                                }))}
                                value={String(configuration.ecoMaxTier)}
                                onChange={(value) =>
                                    setProperty('ecoMaxTier', Number(value))
                                }
                            />
                        </Input.Wrapper>
                    </Stack>
                )}
            </Stack>
            <Stack gap='sm'>
                <SimpleGrid spacing='xl' cols={2}>
                    <NumberInput
                        label={
                            <LabelWithTooltip
                                label='Resource income multiplier'
                                tooltip={`Affects both energy and metal production (${incomeMult.min} - ${incomeMult.max})`}
                            />
                        }
                        {...incomeMult}
                        step={0.1}
                        decimalScale={1}
                        allowNegative={false}
                    />
                    <NumberInput
                        label={
                            <LabelWithTooltip
                                label='Build power multiplier'
                                tooltip={`Affects build power (${buildPowerMult.min} - ${buildPowerMult.max}). Suggest matching the resource income multiplier for balance.`}
                            />
                        }
                        {...buildPowerMult}
                        step={0.1}
                        decimalScale={1}
                        allowNegative={false}
                    />
                </SimpleGrid>
                <SimpleGrid spacing='xl' cols={2}>
                    <NumberInput
                        label={
                            <LabelWithTooltip
                                label='Build distance multiplier'
                                tooltip={`Defines how far you can build compared to vanilla BAR (${buildDistMult.min} - ${buildDistMult.max})`}
                            />
                        }
                        {...buildDistMult}
                        step={0.1}
                        decimalScale={1}
                        allowNegative={false}
                    />
                    <NumberInput
                        label={
                            <LabelWithTooltip
                                label='T3 aide cap'
                                tooltip={`How many ground and air T3 aides each player can have (${t3AideCap.min} - ${t3AideCap.max})`}
                            />
                        }
                        {...t3AideCap}
                        step={1}
                        allowNegative={false}
                    />
                </SimpleGrid>
                <Checkbox
                    label='Cross-faction T2 labs'
                    description="Build other factions' T2 labs at 70% extra cost"
                    {...isCrossFactionT2}
                />
            </Stack>
        </Stack>
    );
};
