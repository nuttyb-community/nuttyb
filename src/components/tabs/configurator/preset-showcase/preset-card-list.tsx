'use client';

import type React from 'react';
import { useRef, useState } from 'react';

import { Box, ScrollArea, SimpleGrid } from '@mantine/core';
import { useElementSize } from '@mantine/hooks';

import { usePresetsContext } from '@/components/contexts/presets-context';
import type { Preset } from '@/lib/presets/registry';

import { PRESET_CARD_WIDTH, PresetCard } from './preset-card';

const CARD_GAP = 16;

export const PresetCardList: React.FC<{
    onEdit: (preset: Preset) => void;
}> = ({ onEdit }) => {
    const { builtInPresets, localPresets } = usePresetsContext();
    const { ref: frameRef, width: frameWidth } = useElementSize();
    const { ref: gridRef, width: gridWidth } = useElementSize();
    const viewportRef = useRef<HTMLDivElement>(null);
    const [isAtStart, setAtStart] = useState(true);
    const [isAtEnd, setAtEnd] = useState(false);
    // Fade each edge while more cards are hidden that way
    const overflows = gridWidth > frameWidth + 1;
    const hasMoreLeft = overflows && !isAtStart;
    const hasMoreRight = overflows && !isAtEnd;
    const presets = [...builtInPresets, ...localPresets];
    // Each row holds as many cards as fit, up to two rows. Past that the
    // rows lengthen, and scroll, so that the cards still take two rows.
    const fittingColumns = Math.floor(
        (frameWidth + CARD_GAP) / (PRESET_CARD_WIDTH + CARD_GAP)
    );
    const columns = Math.max(
        1,
        Math.min(
            presets.length,
            Math.max(fittingColumns, Math.ceil(presets.length / 2))
        )
    );

    return (
        <Box ref={frameRef} pos='relative'>
            {/* Scrolls sideways once two rows of cards outgrow the column */}
            <ScrollArea
                scrollbars='x'
                type='auto'
                viewportRef={viewportRef}
                onScrollPositionChange={({ x }) => {
                    const viewport = viewportRef.current;
                    if (!viewport) return;
                    setAtStart(x <= 1);
                    setAtEnd(
                        x + viewport.clientWidth >= viewport.scrollWidth - 1
                    );
                }}
            >
                <SimpleGrid
                    ref={gridRef}
                    role='radiogroup'
                    aria-label='Preset'
                    cols={columns}
                    spacing={CARD_GAP}
                    verticalSpacing={CARD_GAP}
                    w='max-content'
                    // Clears the overlaid 12px scrollbar with a 16px gap
                    pb={28}
                    // Both rows as tall as the tallest card
                    style={{ gridAutoRows: '1fr' }}
                >
                    {presets.map((preset) => (
                        <PresetCard
                            key={preset.id}
                            preset={preset}
                            onEdit={onEdit}
                        />
                    ))}
                </SimpleGrid>
            </ScrollArea>
            <Box
                pos='absolute'
                top={0}
                left={0}
                bottom={0}
                w={64}
                opacity={hasMoreLeft ? 1 : 0}
                style={{
                    background:
                        'linear-gradient(to left, transparent, var(--mantine-color-body))',
                    pointerEvents: 'none',
                    transition: 'opacity 150ms ease',
                }}
            />
            <Box
                pos='absolute'
                top={0}
                right={0}
                bottom={0}
                w={64}
                opacity={hasMoreRight ? 1 : 0}
                style={{
                    background:
                        'linear-gradient(to right, transparent, var(--mantine-color-body))',
                    pointerEvents: 'none',
                    transition: 'opacity 150ms ease',
                }}
            />
        </Box>
    );
};
