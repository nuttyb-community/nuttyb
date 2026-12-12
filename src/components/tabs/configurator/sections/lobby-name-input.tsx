'use client';

import type React from 'react';
import { useEffect, useState } from 'react';

import { ActionIcon, TextInput, Tooltip } from '@mantine/core';
import { useDebouncedCallback } from '@mantine/hooks';
import { IconX } from '@tabler/icons-react';

import { LabelWithTooltip } from '@/components/common/label-with-tooltip';
import { useConfiguratorContext } from '@/components/contexts/configurator-context';

/** Lobby name tag, saved after a pause in typing; empty leaves it out. */
export const LobbyNameInput: React.FC = () => {
    const { configuration, setProperty } = useConfiguratorContext();
    const lobbyName = configuration.lobbyName ?? '';
    const [localLobbyName, setLocalLobbyName] = useState(lobbyName);

    // Sync local state when external configuration changes (e.g. preset switch)
    useEffect(() => {
        // ponytail: deliberate prop→state resync; key-based remount if this grows
        setLocalLobbyName(lobbyName);
    }, [lobbyName]);

    const debouncedSetProperty = useDebouncedCallback((val: string) => {
        setProperty('lobbyName', val);
    }, 500);

    const handleLobbyNameChange = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const val = event.currentTarget.value;
        setLocalLobbyName(val);
        debouncedSetProperty(val);
    };

    const handleResetLobbyName = () => {
        debouncedSetProperty.cancel();
        setLocalLobbyName('');
        setProperty('lobbyName', '');
    };

    return (
        <TextInput
            label={
                <LabelWithTooltip
                    label='Name tag'
                    tooltip='Your tag shows in the lobby name, before the preset, e.g. NuttyB CE [Chill][Normal][1_3x QHP 1_3x HP]'
                />
            }
            placeholder='e.g. Chill'
            value={localLobbyName}
            onChange={handleLobbyNameChange}
            onBlur={() => debouncedSetProperty.flush()}
            rightSection={
                localLobbyName !== '' && (
                    <Tooltip label='Reset to auto'>
                        <ActionIcon
                            size='sm'
                            variant='subtle'
                            color='gray'
                            aria-label='Reset to auto'
                            onClick={handleResetLobbyName}
                        >
                            <IconX size={14} />
                        </ActionIcon>
                    </Tooltip>
                )
            }
        />
    );
};
