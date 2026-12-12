/**
 * Tests for command template interpolation.
 */

import { describe, expect, test } from 'bun:test';

import {
    buildTemplateContext,
    interpolateCommands,
    interpolateCommandTemplate,
    isCommandTemplate,
} from '@/lib/command-generator/command-template';
import {
    DEFAULT_CONFIGURATION,
    getLobbyName,
    isSameDifficulty,
} from '@/lib/command-generator/data/configuration';
import { BASE_COMMANDS } from '@/lib/command-generator/data/configuration-mapping';

describe('isCommandTemplate', () => {
    test('detects template with $variable$ pattern', () => {
        expect(isCommandTemplate('Hello $name$!')).toBe(true);
        expect(isCommandTemplate('$a$ and $b$')).toBe(true);
        expect(isCommandTemplate('!rename [$difficulty$]')).toBe(true);
    });

    test('returns false for non-template strings', () => {
        expect(isCommandTemplate('Hello world!')).toBe(false);
        expect(isCommandTemplate('!preset coop')).toBe(false);
        expect(isCommandTemplate('$welcome-message text')).toBe(false); // $ but no closing $
        expect(isCommandTemplate('price is $100')).toBe(false); // $ but not a variable
    });

    test('handles edge cases', () => {
        expect(isCommandTemplate('')).toBe(false);
        expect(isCommandTemplate('$$')).toBe(false); // empty variable name
        expect(isCommandTemplate('$_$')).toBe(true); // underscore is valid
        expect(isCommandTemplate('$a1$')).toBe(true); // alphanumeric
    });
});

describe('interpolateCommandTemplate', () => {
    describe('required variables', () => {
        test('replaces single variable', () => {
            expect(
                interpolateCommandTemplate('Hello $name$!', { name: 'World' })
            ).toBe('Hello World!');
        });

        test('replaces multiple variables', () => {
            expect(
                interpolateCommandTemplate('$greeting$ $name$!', {
                    greeting: 'Hello',
                    name: 'World',
                })
            ).toBe('Hello World!');
        });

        test('replaces same variable multiple times', () => {
            expect(
                interpolateCommandTemplate('$x$ + $x$ = 2$x$', { x: '1' })
            ).toBe('1 + 1 = 21');
        });

        test('throws on missing required variable', () => {
            expect(() =>
                interpolateCommandTemplate('Hello $name$!', {})
            ).toThrow('Required template variable is empty or missing: name');
        });

        test('throws on empty required variable', () => {
            expect(() =>
                interpolateCommandTemplate('Hello $name$!', { name: '' })
            ).toThrow('Required template variable is empty or missing: name');
        });
    });

    describe('optional sections', () => {
        test('keeps optional section when variable has value', () => {
            expect(
                interpolateCommandTemplate('Hello $?$name$?$!', {
                    name: 'World',
                })
            ).toBe('Hello World!');
        });

        test('removes optional section when variable is empty', () => {
            expect(
                interpolateCommandTemplate('Hello$?$name$?$!', { name: '' })
            ).toBe('Hello!');
        });

        test('removes optional section when variable is missing', () => {
            expect(interpolateCommandTemplate('Hello$?$name$?$!', {})).toBe(
                'Hello!'
            );
        });

        test('handles multiple optional sections', () => {
            const template = 'A $?$b$?$ C $?$d$?$ E';
            expect(
                interpolateCommandTemplate(template, { b: 'B', d: 'D' })
            ).toBe('A B C D E');
            expect(
                interpolateCommandTemplate(template, { b: 'B', d: '' })
            ).toBe('A B C E');
            expect(
                interpolateCommandTemplate(template, { b: '', d: 'D' })
            ).toBe('A C D E');
            expect(interpolateCommandTemplate(template, { b: '', d: '' })).toBe(
                'A C E'
            );
        });

        test('removes section if ANY variable inside is empty', () => {
            expect(
                interpolateCommandTemplate('Start $?$a$ $b$?$ End', {
                    a: 'A',
                    b: '',
                })
            ).toBe('Start End');
        });

        test('keeps section if ALL variables have values', () => {
            expect(
                interpolateCommandTemplate('Start $?$a$ $b$?$ End', {
                    a: 'A',
                    b: 'B',
                })
            ).toBe('Start A B End');
        });
    });

    describe('whitespace normalization', () => {
        test('collapses multiple spaces', () => {
            expect(interpolateCommandTemplate('a  b   c', {})).toBe('a b c');
        });

        test('trims leading and trailing whitespace', () => {
            expect(interpolateCommandTemplate('  hello  ', {})).toBe('hello');
        });

        test('normalizes whitespace after removing optional section', () => {
            // Optional section with a variable that's empty gets removed
            expect(interpolateCommandTemplate('a $?$b$?$  c', { b: '' })).toBe(
                'a c'
            );
        });
    });

    describe('rename command template', () => {
        const renameTemplate = '!rename NuttyB CE $?[$lobbyName$]?$';

        test('generates command with lobby name', () => {
            expect(
                interpolateCommandTemplate(renameTemplate, {
                    lobbyName: 'My Game',
                })
            ).toBe('!rename NuttyB CE [My Game]');
        });

        test('generates command without lobby name', () => {
            expect(
                interpolateCommandTemplate(renameTemplate, {
                    lobbyName: '',
                })
            ).toBe('!rename NuttyB CE');
        });
    });
});

describe('buildTemplateContext', () => {
    test('builds context from configuration', () => {
        const context = buildTemplateContext(DEFAULT_CONFIGURATION);

        expect(context.lobbyName).toBe('[Custom][1_3x QHP 1_3x HP]');
        expect(context.gameMap).toBe('Full Metal Plate (12P)');
        expect(context.start).toBe('No rush');
    });

    test('trims a custom name tag and puts it in brackets', () => {
        const context = buildTemplateContext({
            ...DEFAULT_CONFIGURATION,
            lobbyName: '  My Game  ',
        });

        expect(context.lobbyName).toBe('[My Game][Custom][1_3x QHP 1_3x HP]');
    });

    test('keeps the brackets a custom name tag brings', () => {
        const context = buildTemplateContext({
            ...DEFAULT_CONFIGURATION,
            lobbyName: '[My Game][Chill]',
        });

        expect(context.lobbyName).toBe(
            '[My Game][Chill][Custom][1_3x QHP 1_3x HP]'
        );
    });

    test('puts the preset name in the lobby name', () => {
        const context = buildTemplateContext(DEFAULT_CONFIGURATION, 'Normal');

        expect(context.lobbyName).toBe('[Normal][1_3x QHP 1_3x HP]');
    });
});

describe('interpolateCommands', () => {
    test('interpolates template commands', () => {
        const commands = [
            '!preset coop',
            '!rename NuttyB CE $lobbyName$',
            '!balance',
        ];

        const result = interpolateCommands(
            commands,
            DEFAULT_CONFIGURATION,
            'Medium'
        );

        expect(result).toEqual([
            '!preset coop',
            '!rename NuttyB CE [Medium][1_3x QHP 1_3x HP]',
            '!balance',
        ]);
    });

    test('passes through non-template commands unchanged', () => {
        const commands = ['!preset coop', '!teamsize 12', '!balance'];

        const result = interpolateCommands(commands, DEFAULT_CONFIGURATION);

        expect(result).toEqual(commands);
    });

    test('handles mixed template and non-template commands', () => {
        const commands = [
            '!preset coop',
            '!rename NuttyB CE $lobbyName$',
            '!teamsize 12',
        ];

        const config = {
            ...DEFAULT_CONFIGURATION,
            lobbyName: 'Epic Battle',
        };

        const result = interpolateCommands(commands, config);

        expect(result).toEqual([
            '!preset coop',
            '!rename NuttyB CE [Epic Battle][Custom][1_3x QHP 1_3x HP]',
            '!teamsize 12',
        ]);
    });
});

describe('Lobby name', () => {
    const rename = (presetName?: string, lobbyName = '') =>
        interpolateCommands(
            BASE_COMMANDS,
            { ...DEFAULT_CONFIGURATION, lobbyName },
            presetName
        ).find((command) => command.startsWith('!rename'));

    test('names the preset or Custom, then the HP multipliers', () => {
        expect(rename('Normal')).toBe(
            '!rename NuttyB CE [Normal][1_3x QHP 1_3x HP]'
        );
        expect(rename()).toBe('!rename NuttyB CE [Custom][1_3x QHP 1_3x HP]');
    });

    test('writes the HP multipliers without dots', () => {
        expect(
            getLobbyName(
                { lobbyName: '', queenHpMult: 2, raptorHpMult: 1.5 },
                'Hard'
            )
        ).toBe('[Hard][2x QHP 1_5x HP]');
    });

    test('a name tag goes before the preset and the HP multipliers', () => {
        expect(rename('Normal', 'Epic Battle')).toBe(
            '!rename NuttyB CE [Epic Battle][Normal][1_3x QHP 1_3x HP]'
        );
    });

    // The copied commands are one per line, so a line break would run the
    // rest of the name as a lobby command
    test('line breaks in a name stay on the rename line', () => {
        expect(rename('Fun\n!kick all')).toBe(
            '!rename NuttyB CE [Fun !kick all][1_3x QHP 1_3x HP]'
        );
        expect(rename(undefined, 'Epic\r\n!kick all')).toBe(
            '!rename NuttyB CE [Epic !kick all][Custom][1_3x QHP 1_3x HP]'
        );
    });

    test('counts only settings that change the game', () => {
        const preset = DEFAULT_CONFIGURATION;
        expect(isSameDifficulty({ ...preset }, preset)).toBe(true);
        expect(
            isSameDifficulty(
                {
                    ...preset,
                    gameMap: 'Raptor Crater (16P)',
                    lobbyName: 'Mine',
                    effectsReduction: 'Heavy',
                    isReducedDeathEffects: !preset.isReducedDeathEffects,
                },
                preset
            )
        ).toBe(true);
        expect(isSameDifficulty({ ...preset, queenCount: 50 }, preset)).toBe(
            false
        );
        expect(isSameDifficulty({ ...preset, waves: [] }, preset)).toBe(false);
        expect(
            isSameDifficulty({ ...preset, start: 'Zero grace' }, preset)
        ).toBe(false);
    });
});
