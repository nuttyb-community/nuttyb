import type { ValueMapping } from '@/types/types';

/**
 * Priority levels for Lua files (0 = highest priority, loads first).
 * Lower priority numbers ensure dependencies load before dependent code.
 */
export const LUA_PRIORITIES: Record<string, number> = {
    // Priority 0: Core framework files
    'lua/main-units.lua': 0,
    'lua/raptor-hp.template.lua': 0,
    'lua/queen-hp.template.lua': 0,
    // Runs before every other tweakdefs (custom ones included), so military
    // units that later tweaks add to build menus stay buildable
    'lua/military-units.template.lua': 0,
    'lua/evocom-arm.lua': 1,
    'lua/evocom-cor.lua': 1,
    'lua/evocom-leg.lua': 1,
    'lua/main-defs.lua': 2,
    'lua/commander-xp-cor.lua': 2,
    'lua/commander-xp-leg.lua': 2,
    'lua/eco-t3.lua': 3,
    'lua/builders-t3.template.lua': 4,
    'lua/defences-t3.lua': 4,
    'lua/defences-t4.lua': 4,
    'lua/waves/land-assault-raptor.lua': 5,
    'lua/waves/matrona.lua': 5,
    'lua/waves/mini-queen.lua': 5,
    'lua/waves/consort.lua': 5,
    'lua/waves/doombringer.lua': 5,
    'lua/waves/arm-com-boss.lua': 5,
    // Lifts the build limit main-defs gives the Apex v2 tentacles
    'lua/waves/apex-tentacles-v2.lua': 5,
    'lua/mega-nuke.lua': 5,
    'lua/waves/hive-assault-basic.lua': 6,
    'lua/waves/land-swarmer-t3.lua': 6,
    'lua/waves/air-scout-t2.lua': 6,
    'lua/waves/evolved-motort4.lua': 6,
    'lua/waves/hive-assault-heavy.lua': 6,
    'lua/waves/hive-assault-superheavy.lua': 6,
    'lua/waves/air-kamikaze-t2.lua': 6,
    'lua/cross-faction-t2.lua': 7,
    'lua/lrpc-rebalance.lua': 7,
    'lua/eco-t4.lua': 9,
    // Adds build options to the T3 aides builders-t3 creates
    'lua/eco-evo.template.lua': 9,
    'lua/rflrpc-rebalance.lua': 10,
    'lua/rflrpc-t4.lua': 11,
    'lua/air-rework-t4.lua': 12,
    'lua/unit-launchers-v2.lua': 13,
    'lua/unit-launchers-v1.lua': 13,
    'lua/unit-launchers-tumbleweed.lua': 13,
    'lua/geo+walls-t3.lua': 14,
    // Game-wide rules run after every file that creates units
    'lua/mini-artillery-off.lua': 20,
    'lua/shields-faint.lua': 20,
    'lua/beams-ignore-holos.lua': 20,
    // Performance options cover every unit, so they run last
    'lua/effects-reduction.template.lua': 30,
    'lua/death-effects-reduction.lua': 31,
} as const;

/**
 * Default priority for Lua files not explicitly listed.
 * Placed after core files but before experimental features.
 */
export const DEFAULT_LUA_PRIORITY = 99;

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
    '!rename NuttyB CE $?[$lobbyName$]?$',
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
        'lua/evocom-leg.lua',
        'lua/evocom-arm.lua',
        'lua/evocom-cor.lua',
    ],
} as const;

export const CONFIGURATION_MAPPING: ValueMapping = {
    challenges: {
        description: 'Challenges',
        values: {
            None: undefined,
            'Mini Bosses': {
                tweakdefs: [
                    'lua/waves/land-assault-raptor.lua',
                    'lua/waves/matrona.lua',
                    'lua/waves/mini-queen.lua',
                    'lua/waves/consort.lua',
                    'lua/waves/doombringer.lua',
                ],
            },
            'Mini Bosses Extended': {
                tweakdefs: [
                    'lua/waves/land-assault-raptor.lua',
                    'lua/waves/matrona.lua',
                    'lua/waves/mini-queen.lua',
                    'lua/waves/consort.lua',
                    'lua/waves/doombringer.lua',
                    'lua/waves/arm-com-boss.lua',
                ],
            },
            'Experimental Wave Challenge': {
                tweakdefs: [
                    'lua/waves/hive-assault-basic.lua',
                    'lua/waves/land-swarmer-t3.lua',
                    'lua/waves/air-scout-t2.lua',
                    'lua/waves/evolved-motort4.lua',
                    'lua/waves/hive-assault-heavy.lua',
                    'lua/waves/hive-assault-superheavy.lua',
                    'lua/waves/air-kamikaze-t2.lua',
                ],
            },
        },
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
    isApexTentaclesV2: {
        description: 'Apex v2 tentacles',
        values: {
            true: { tweakdefs: ['lua/waves/apex-tentacles-v2.lua'] },
            false: undefined,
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
            Classic: { tweakdefs: ['lua/eco-t3.lua', 'lua/eco-t4.lua'] },
            // Evolving eco is added with its max tier in getMappedData()
            Evolving: undefined,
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
            true: { tweakunits: ['lua/mega-nuke.lua'] },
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
    t3UnitLauncher: {
        description: 'T3 unit launcher',
        values: {
            Off: undefined,
            v1: { tweakdefs: ['lua/unit-launchers-v1.lua'] },
            v2: { tweakdefs: ['lua/unit-launchers-v2.lua'] },
        },
    },
    isTumbleweedLauncher: {
        description: 'Epic Tumbleweed launcher',
        values: {
            true: { tweakdefs: ['lua/unit-launchers-tumbleweed.lua'] },
            false: undefined,
        },
    },
    isCorComXp: {
        description: 'Cortex commander XP sharing',
        values: {
            true: { tweakdefs: ['lua/commander-xp-cor.lua'] },
            false: undefined,
        },
    },
    isLegComXp: {
        description: 'Legion commander XP sharing',
        values: {
            true: { tweakdefs: ['lua/commander-xp-leg.lua'] },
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
    // Added as a template parameter in getMappedData()
    ecoMaxTier: {
        description: 'Evolving eco max tier',
        values: {},
    },
} as const;
