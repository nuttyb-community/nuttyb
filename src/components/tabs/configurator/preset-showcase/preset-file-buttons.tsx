'use client';

import type React from 'react';
import { useRef } from 'react';

import { Alert, Button, FileButton, List, Text, Tooltip } from '@mantine/core';
import { IconFileExport, IconFileImport } from '@tabler/icons-react';

import { usePresetsContext } from '@/components/contexts/presets-context';
import { downloadTextFile } from '@/lib/download';
import {
    type ImportSummary,
    importPresetFiles,
    serializePresets,
} from '@/lib/presets/preset-file';

const presetCount = (count: number) =>
    `${count} preset${count === 1 ? '' : 's'}`;

/** Import and Export buttons for the user's saved presets */
export const PresetFileButtons: React.FC<{
    onImport: (summary: ImportSummary) => void;
}> = ({ onImport }) => {
    const { localPresets, addLocalPresets } = usePresetsContext();
    const resetRef = useRef<() => void>(null);

    const importFiles = async (files: File[]) => {
        // Cleared so picking the same files again still fires a change
        resetRef.current?.();
        if (files.length === 0) return;

        const texts = await Promise.all(
            files.map(async (file) => ({
                name: file.name,
                text: await file.text(),
            }))
        );
        const { presets, summary } = importPresetFiles(
            texts,
            localPresets,
            () => crypto.randomUUID()
        );
        if (presets.length > 0) addLocalPresets(presets);
        onImport(summary);
    };

    const exportAll = () => {
        // The user's own date, as YYYY-MM-DD (toISOString would give UTC's)
        const date = new Date().toLocaleDateString('en-CA');
        downloadTextFile(
            `nuttyb_presets_${date}.json`,
            serializePresets(localPresets)
        );
    };

    return (
        <>
            <FileButton
                multiple
                accept='.json,application/json'
                resetRef={resetRef}
                onChange={(files) => void importFiles(files)}
            >
                {(props) => (
                    <Tooltip label='Add presets from exported files'>
                        <Button
                            {...props}
                            variant='subtle'
                            color='gray'
                            leftSection={<IconFileImport size={16} />}
                        >
                            Import…
                        </Button>
                    </Tooltip>
                )}
            </FileButton>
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
                        variant='subtle'
                        color='gray'
                        leftSection={<IconFileExport size={16} />}
                        disabled={localPresets.length === 0}
                        onClick={exportAll}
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
                    Skipped {presetCount(skipped)}: already saved, or in the
                    import twice.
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
