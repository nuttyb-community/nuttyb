'use client';

import type React from 'react';
import { useRef } from 'react';

import { Alert, Button, List, Text, Tooltip } from '@mantine/core';
import { IconFileExport, IconFileImport } from '@tabler/icons-react';

import { usePresetsContext } from '@/components/contexts/presets-context';
import {
    type ImportedPreset,
    parsePresetsFile,
} from '@/lib/presets/preset-file';

/** What an import did, for the message under the Preset heading */
export interface ImportSummary {
    added: number;
    skipped: number;
    /** Why files couldn't be imported */
    errors: string[];
}

const presetCount = (count: number) =>
    `${count} preset${count === 1 ? '' : 's'}`;

/** Import and Export buttons for the user's saved presets */
export const PresetFileButtons: React.FC<{
    onImport: (summary: ImportSummary) => void;
}> = ({ onImport }) => {
    const { localPresets, exportLocalPresets, importPresets } =
        usePresetsContext();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const input = event.currentTarget;
        const files = [...(input.files ?? [])];
        // Cleared so picking the same files again still fires a change
        input.value = '';
        if (files.length === 0) return;

        const presets: ImportedPreset[] = [];
        const errors: string[] = [];
        for (const file of files) {
            const result = parsePresetsFile(await file.text());
            if ('error' in result) {
                errors.push(
                    files.length > 1
                        ? `${file.name}: ${result.error}`
                        : result.error
                );
            } else {
                presets.push(...result.presets);
            }
        }
        onImport({ ...importPresets(presets), errors });
    };

    return (
        <>
            <input
                type='file'
                ref={fileInputRef}
                hidden
                multiple
                accept='.json,application/json'
                onChange={(event) => void handleFileChange(event)}
            />
            <Tooltip label='Add presets from exported files'>
                <Button
                    variant='default'
                    leftSection={<IconFileImport size={16} />}
                    onClick={() => fileInputRef.current?.click()}
                >
                    Import
                </Button>
            </Tooltip>
            <Tooltip
                label={
                    localPresets.length > 0
                        ? `Download your ${presetCount(localPresets.length)} as one file`
                        : 'Save a preset first'
                }
            >
                {/* Disabled buttons fire no events, so the wrapper shows the tooltip */}
                <span>
                    <Button
                        variant='default'
                        leftSection={<IconFileExport size={16} />}
                        disabled={localPresets.length === 0}
                        onClick={exportLocalPresets}
                    >
                        Export
                    </Button>
                </span>
            </Tooltip>
        </>
    );
};

/** Says how an import went: what was added, skipped, and what failed */
export const ImportSummaryAlert: React.FC<{
    summary: ImportSummary;
    onClose: () => void;
}> = ({ summary: { added, skipped, errors }, onClose }) => {
    const title =
        added > 0
            ? `Imported ${presetCount(added)}`
            : errors.length > 0
              ? 'Could not import the presets'
              : 'Nothing new to import';
    const color = errors.length > 0 ? (added > 0 ? 'yellow' : 'red') : 'green';

    return (
        <Alert color={color} title={title} withCloseButton onClose={onClose}>
            {skipped > 0 && (
                <Text size='sm'>
                    {skipped === 1
                        ? '1 preset is already saved, so it was skipped.'
                        : `${skipped} presets are already saved, so they were skipped.`}
                </Text>
            )}
            {errors.length === 1 && <Text size='sm'>{errors[0]}</Text>}
            {errors.length > 1 && (
                <List size='sm'>
                    {errors.map((error) => (
                        <List.Item key={error}>{error}</List.Item>
                    ))}
                </List>
            )}
        </Alert>
    );
};
