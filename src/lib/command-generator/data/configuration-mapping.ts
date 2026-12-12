import type { TweakValue, ValueMapping } from '@/types/types';

import { ECO_MAX_TIERS } from './configuration';
import { getWaveFile, WAVE_IDS, type WaveId } from './waves';

/**
 * Extra waves load after every other built-in tweak except the performance
 * options, in tweakdefs slots of their own. apex-tentacles-v2 must load after
 * main-defs, which sets the build limit it lifts. They also load after the
 * game-wide rules, which still cover them because each wave only copies units
 * the rules have already changed. So a wave must not add what those rules look
 * for: beam weapons, shields or build options.
 */
const WAVES_PRIORITY = 100;

/** Tweaks a wave loads besides its own file, at their own priority */
const WAVE_EXTRA_TWEAKDEFS: Partial<Record<WaveId, string[]>> = {
    'queen-degenerative': ['lua/commanders/commander-disintegrator-cor.lua'],
};

/**
 * Default priority for Lua files not explicitly listed, such as preset tweaks
 * that replace nothing: after the extra waves, so they can change the units
 * the waves add, and before the performance options, so those cover the units
 * they add.
 */
export const DEFAULT_LUA_PRIORITY = 105;

/**
 * The performance options load last: they are packed apart, into the last
 * tweakdefs slots, after the user's custom tweakdefs too.
 */
export const PERFORMANCE_PRIORITY = 110;

/**
 * Priorities that start a new tweakdefs slot: the waves and the preset tweaks
 * that replace nothing get slots of their own.
 */
export const TWEAKDEFS_SLOT_BREAKS: readonly number[] = [
    WAVES_PRIORITY,
    DEFAULT_LUA_PRIORITY,
];

/**
 * Priority levels for Lua files (0 = highest priority, loads first).
 * Lower priority numbers ensure dependencies load before dependent code.
 */
export const LUA_PRIORITIES: Record<string, number> = {
    // Priority 0: Core framework files
    'lua/main-units.lua': 0,
    // Sets raptor metal costs from health by wrapping Spring.GetModOptions,
    // which BAR calls again after setting its own raptor costs (modOptions_Post
    // in gamedata/alldefs_post.lua). main-defs and some waves wrap it too, to
    // set fixed costs; the wrapper that loads last has the final say, so this
    // loads before them. If BAR drops that call, these costs silently revert.
    'lua/raptor-hp.template.lua': 0,
    'lua/queen-hp.template.lua': 0,
    // Runs before every other tweakdefs (custom ones included), so military
    // units that later tweaks add to build menus stay buildable
    'lua/military-units.template.lua': 0,
    'lua/commanders/evocom-arm.lua': 1,
    'lua/commanders/evocom-cor.lua': 1,
    'lua/commanders/evocom-leg.lua': 1,
    'lua/main-defs.lua': 2,
    'lua/commanders/commander-xp-arm.lua': 2,
    'lua/commanders/commander-xp-cor.lua': 2,
    'lua/commanders/commander-xp-leg.lua': 2,
    'lua/commanders/commander-disintegrator-cor.lua': 2,
    'lua/eco-t3.lua': 3,
    'lua/builders-t3.template.lua': 4,
    'lua/defences-t3.lua': 4,
    'lua/defences-t4.lua': 4,
    // After main-defs, which gives the raptor antinukes the build limit this
    // takes away
    'lua/mega-nuke.lua': 5,
    'lua/cross-faction-t2.lua': 7,
    'lua/lrpc-rebalance.lua': 7,
    'lua/eco-t4.lua': 9,
    // Adds build options to the T3 aides builders-t3 creates
    'lua/eco-evo.template.lua': 9,
    'lua/rflrpc-rebalance.lua': 10,
    'lua/rflrpc-t4.lua': 11,
    'lua/air-rework-t4.lua': 12,
    'lua/launchers/unit-launcher-t3.lua': 13,
    'lua/launchers/tumbleweed-launcher.lua': 13,
    'lua/geo+walls-t3.lua': 14,
    // Game-wide rules run after every file that creates units except the extra
    // waves (see WAVES_PRIORITY)
    'lua/mini-artillery-off.lua': 20,
    'lua/shields-faint.lua': 20,
    'lua/beams-ignore-holos.lua': 20,
    ...Object.fromEntries(
        WAVE_IDS.map((id) => [getWaveFile(id), WAVES_PRIORITY])
    ),
    // Performance options cover every unit, so they run last
    'lua/effects-reduction.template.lua': PERFORMANCE_PRIORITY,
    'lua/death-effects-reduction.lua': PERFORMANCE_PRIORITY + 1,
} as const;

/**
 * Base commands always included for Raptors mode.
 *
 * Supports template syntax for dynamic values:
 * - $variable$ : Required variable from configuration
 * - $?content?$ : Optional section, removed if any variable inside is empty
 */
export const BASE_COMMANDS = [
    '!preset coop',
    '!teamsize 12',
    '!autobalance off',
    '!assistdronesbuildpowermultiplier 1',
    '!assistdronesenabled enabled',
    '!commanderbuildersbuildpower 1000',
    '!commanderbuildersenabled enabled',
    '!commanderbuildersrange 1000',
    '!disablemapdamage 1',
    '!experimentalextraunits 1',
    '!experimentallegionfaction 1',
    '!experimentalshields bounceeverything',
    '!maxunits 10000',
    '!bSet multiplier_builddistance $buildDistMult$',
    '!bSet multiplier_buildpower $buildPowerMult$',
    '!multiplier_buildtimecost 1',
    '!multiplier_energyconversion 1',
    '!multiplier_energycost 1',
    '!multiplier_energyproduction 1',
    '!multiplier_losrange 1',
    '!multiplier_maxdamage 1',
    '!multiplier_maxvelocity 1',
    '!multiplier_metalcost 1',
    '!multiplier_metalextraction 1',
    '!multiplier_radarrange 1',
    '!bSet multiplier_resourceincome $incomeMult$',
    '!multiplier_shieldpower 2',
    '!multiplier_turnrate 1',
    '!multiplier_weapondamage 1',
    '!multiplier_weaponrange 1',
    '!raptor_difficulty epic',
    '!raptor_spawntimemult 1',
    '!releasecandidates 1',
    '!startenergy 10000',
    '!startenergystorage 10000',
    '!startmetal 10000',
    '!startmetalstorage 10000',
    '!scavunitsforplayers 1',
    '!forceallunits 1',
    '!unit_restrictions_noair 0',
    '!unit_restrictions_noendgamelrpc 0',
    '!unit_restrictions_noextractors 1',
    '!unit_restrictions_nolrpc 0',
    '!unit_restrictions_nonukes 0',
    '!draft_mode disabled',
    '!unit_restrictions_notacnukes 0',
    '$welcome-message This lobby was created using https://nuttyb-community.github.io/nuttyb/configurator. Links for widgets and useful resources can be found there on the About page.',
    '!unit_market 0',
    '!evocom 0',
    '!nowasting all',
    '!bSet unit_restrictions_nonukes 1',
    '!bSet raptor_queen_count $queenCount$',
    '!rename NuttyB CE $lobbyName$',
    '!bSet draft_mode fair',
    '!balance',
] as const;

/**
 * Tweaks always enabled (not configurable).
 */
export const BASE_TWEAKS = {
    tweakdefs: [
        'lua/main-defs.lua',
        'lua/defences-t3.lua',
        'lua/lrpc-rebalance.lua',
        'lua/air-rework-t4.lua',
        'lua/mini-artillery-off.lua',
        'lua/shields-faint.lua',
        'lua/beams-ignore-holos.lua',
    ],
    tweakunits: [
        'lua/main-units.lua',
        'lua/commanders/evocom-leg.lua',
        'lua/commanders/evocom-arm.lua',
        'lua/commanders/evocom-cor.lua',
    ],
} as const;

export const CONFIGURATION_MAPPING: ValueMapping = {
    waves: {
        description: 'Waves',
        values: Object.fromEntries(
            WAVE_IDS.map((id) => [
                id,
                {
                    tweakdefs: [
                        getWaveFile(id),
                        ...(WAVE_EXTRA_TWEAKDEFS[id] ?? []),
                    ],
                },
            ])
        ) as Record<WaveId, TweakValue>,
    },
    gameMap: {
        description: 'Map',
        values: {
            'Full Metal Plate (12P)': {
                command: [
                    '!map Full Metal Plate',
                    '!addbox 82 82 117 117 2',
                    '!clearbox 1',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwPsfCMDmAhufixIBNloCyOwnIURVKmhoTlYwNDQvDa2NrYWACKWKrE',
                    '!teamsize 12',
                ],
            },
            'Raptor Crater (16P)': {
                command: [
                    '!map Raptor Crater',
                    '!addbox 82 82 117 117 2',
                    '!clearbox 1',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwPsfCMDmAhufixIBNloCyOwnIURVKmhoTlYwNDQvDa2NrYWACKWKrE',
                    '!teamsize 16',
                ],
            },
            'Raptor Crater Inverted (16P)': {
                command: [
                    '!map Raptor Crater',
                    '!disablemapdamage 0',
                    '!debugcommands invertmap',
                    '!addbox 82 82 117 117 2',
                    '!clearbox 1',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwPsfCMDmAhufixIBNloCyOwnIURVKmhoTlYwNDQvDa2NrYWACKWKrE',
                    '!teamsize 16',
                ],
            },
            'Special Hotstepper (16P)': {
                command: [
                    '!map Special Hotstepper',
                    '!addbox 82 82 117 117 2',
                    '!clearbox 1',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwPsfCMDmAhufixIBNloCyOwnIURVKmhoTlYwNDQvDa2NrYWACKWKrE',
                    '!map_lavatiderhythm disabled',
                    '!teamsize 16',
                ],
            },
            'To Kill The Middle (12P)': {
                command: [
                    '!map To Kill The Middle',
                    '!addbox 82 82 117 117 2',
                    '!clearbox 1',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwPsfCMDmAhufixIBNloCyOwnIURVKmhoTlYwNDQvDa2NrYWACKWKrE',
                    '!teamsize 12',
                ],
            },
            'Ancient Bastion Remake (8P)': {
                command: [
                    '!map Ancient Bastion Remake',
                    '!addbox 0 0 100 200 1',
                    '!addbox 175 0 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8QwMI38jAoDYWJIas1NDcFEWxEYri2FoAk2Qeng',
                    '!teamsize 8',
                ],
            },
            'Ancient Vault (12P)': {
                command: [
                    '!map Ancient Vault',
                    '!addbox 0 0 200 120 1',
                    '!addbox 0 180 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwMI39DIoDYWJIap1NACXbGRAUhxbC0Ak40enA',
                    '!teamsize 12',
                ],
            },
            'Bismuth Valley (8P)': {
                command: [
                    '!map Bismuth Valley',
                    '!addbox 0 0 64 200 1',
                    '!addbox 175 0 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8MxMw18jAoDYWJISs0tDcFEWtkYEBkuLYWgB8QR53',
                    '!teamsize 8',
                ],
            },
            'Darkside (12P)': {
                command: [
                    '!map Darkside',
                    '!addbox 0 0 64 200 1',
                    '!addbox 175 0 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8MxMw18jAoDYWJISs0tDcFEWtkYEBkuLYWgB8QR53',
                    '!teamsize 12',
                ],
            },
            'Flats and Forests (12P)': {
                command: [
                    '!map Flats and Forests',
                    '!addbox 0 0 64 200 1',
                    '!addbox 175 0 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8MxMw18jAoDYWJISs0tDcFEWtkYEBkuLYWgB8QR53',
                    '!teamsize 12',
                ],
            },
            'Special Creek (12P)': {
                command: [
                    '!map Special Creek',
                    '!addbox 158 0 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8IwMI38jAoDYWJIas1NDUAo_i2FoAk70eoA',
                    '!teamsize 12',
                ],
            },
            'Starwatcher (8P)': {
                command: [
                    '!map Starwatcher',
                    '!addbox 0 0 64 200 1',
                    '!addbox 175 0 200 200 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrAx0lCqVrAxqdcA8MxMw18jAoDYWJISs0tDcFEWtkYEBkuLYWgB8QR53',
                    '!teamsize 8',
                ],
            },
        },
    },
    start: {
        description: 'Start',
        values: {
            'No rush': {
                command: [
                    '!raptor_queentimemult 1.3',
                    '!raptor_spawncountmult 3',
                    '!raptor_firstwavesboost 4',
                    '!raptor_graceperiodmult 3',
                ],
            },
            'No rush solo': {
                command: [
                    '!raptor_queentimemult 1.3',
                    '!raptor_spawncountmult 3',
                    '!raptor_firstwavesboost 3',
                    '!raptor_graceperiodmult 2.7',
                ],
            },
            'Zero grace': {
                command: [
                    '!raptor_queentimemult 1.4',
                    '!raptor_spawncountmult 3',
                    '!raptor_firstwavesboost 3',
                    '!raptor_graceperiodmult 0.1',
                ],
            },
            Surrounded: {
                command: [
                    '!raptor_queentimemult 1.3',
                    '!raptor_spawncountmult 3',
                    '!raptor_firstwavesboost 6',
                    '!raptor_graceperiodmult 3',
                    '!addbox 60 60 140 140 1',
                    '!clearbox 2',
                    '!bset mapmetadata_startbox_override eJyrViouSSwqScqvSC1WsoquVirIz6kEMyqUrMwMdJQqQVStDphvaAIRMDQxqI0FiSErhkjBlBoZQPhGBiClsbUAjyEepA',
                    '!raptor_raptorstart avoid',
                ],
            },
        },
    },
    lobbyName: {
        description: 'Lobby name tag',
        values: {},
    },
    enabledMilitaryTiers: {
        description: 'Military units',
        values: {
            None: {
                tweakdefs: ['lua/military-units.template.lua{MIN_TIER=4}'],
            },
            T3: { tweakdefs: ['lua/military-units.template.lua{MIN_TIER=3}'] },
            'T2-T3': {
                tweakdefs: ['lua/military-units.template.lua{MIN_TIER=2}'],
            },
            'T1-T3': undefined,
        },
    },
    ecoStyle: {
        description: 'Economy style',
        values: {
            Classic: { tweakdefs: ['lua/eco-t3.lua'] },
            // Evolving eco comes with its max tier (ecoMaxTier)
            Evolving: undefined,
        },
    },
    // Evolving eco has a T4 of its own
    isT4Eco: {
        description: 'T4 eco',
        appliesWhen: (configuration) => configuration.ecoStyle === 'Classic',
        values: {
            true: { tweakdefs: ['lua/eco-t4.lua'] },
            false: undefined,
        },
    },
    isRFLRPCRebalance: {
        description: 'RFLRPC Rebalance',
        values: {
            true: { tweakunits: ['lua/rflrpc-rebalance.lua'] },
            false: undefined,
        },
    },
    isRFLRPCT4: {
        description: 'T4 RFLRPC',
        values: {
            true: { tweakdefs: ['lua/rflrpc-t4.lua'] },
            false: undefined,
        },
    },
    isMegaNuke: {
        description: 'Mega Nuke',
        values: {
            true: { tweakdefs: ['lua/mega-nuke.lua'] },
            false: undefined,
        },
    },
    isT3GeoWalls: {
        description: 'T3 Geo + Walls',
        values: {
            true: { tweakdefs: ['lua/geo+walls-t3.lua'] },
            false: undefined,
        },
    },
    isCrossFactionT2: {
        description: 'Cross-faction T2 labs',
        values: {
            true: { tweakdefs: ['lua/cross-faction-t2.lua'] },
            false: undefined,
        },
    },
    isDefencesT4: {
        description: 'T4 defences',
        values: {
            true: { tweakdefs: ['lua/defences-t4.lua'] },
            false: undefined,
        },
    },
    isT3UnitLauncher: {
        description: 'T3 unit launcher',
        values: {
            true: { tweakdefs: ['lua/launchers/unit-launcher-t3.lua'] },
            false: undefined,
        },
    },
    isTumbleweedLauncher: {
        description: 'Epic Tumbleweed launcher',
        values: {
            true: { tweakdefs: ['lua/launchers/tumbleweed-launcher.lua'] },
            false: undefined,
        },
    },
    isArmComXp: {
        description: 'Armada commander XP sharing',
        values: {
            true: { tweakdefs: ['lua/commanders/commander-xp-arm.lua'] },
            false: undefined,
        },
    },
    isCorComXp: {
        description: 'Cortex commander XP sharing',
        values: {
            true: { tweakdefs: ['lua/commanders/commander-xp-cor.lua'] },
            false: undefined,
        },
    },
    isLegComXp: {
        description: 'Legion commander XP sharing',
        values: {
            true: { tweakdefs: ['lua/commanders/commander-xp-leg.lua'] },
            false: undefined,
        },
    },
    effectsReduction: {
        description: 'Effects reduction',
        values: {
            Off: undefined,
            Light: {
                tweakdefs: ['lua/effects-reduction.template.lua{LEVEL=1}'],
            },
            Medium: {
                tweakdefs: ['lua/effects-reduction.template.lua{LEVEL=2}'],
            },
            Heavy: {
                tweakdefs: ['lua/effects-reduction.template.lua{LEVEL=3}'],
            },
        },
    },
    isReducedDeathEffects: {
        description: 'Reduced death effects',
        values: {
            true: { tweakdefs: ['lua/death-effects-reduction.lua'] },
            false: undefined,
        },
    },
    // HP multipliers - added as template parameters in getMappedData()
    raptorHpMult: {
        description: 'Raptor HP multiplier',
        values: {},
    },
    queenHpMult: {
        description: 'Queen HP multiplier',
        values: {},
    },
    // Numeric settings - handled via command templates, not value mapping
    incomeMult: {
        description: 'Resource income multiplier',
        values: {},
    },
    buildDistMult: {
        description: 'Build distance multiplier',
        values: {},
    },
    buildPowerMult: {
        description: 'Build power multiplier',
        values: {},
    },
    queenCount: {
        description: 'Raptor queen count',
        values: {},
    },
    t3AideCap: {
        description: 'T3 aide cap',
        values: {},
    },
    ecoMaxTier: {
        description: 'Evolving eco max tier',
        appliesWhen: (configuration) => configuration.ecoStyle === 'Evolving',
        values: Object.fromEntries(
            ECO_MAX_TIERS.map((tier) => [
                tier,
                {
                    tweakdefs: [`lua/eco-evo.template.lua{MAX_TIER=${tier}}`],
                },
            ])
        ),
    },
} as const;
