-- Wave.MiniQueen
-- Mini Bosses waves: Queenling Prima, Secunda and Tertia mini-queens
-- Authors: RCore
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs, tableMerge, tableCopy, spring =
        UnitDefs or {}, table.merge, table.copy, Spring
    local modOptions = spring.GetModOptions()

    -- Engine 2026.08 moved the defs-sandbox helpers from Spring.Utilities to
    -- BAR.Utilities; support both so older game versions keep working.
    local gametype = (BAR and BAR.Utilities or spring.Utilities).Gametype
    local isRaptors = gametype.IsRaptors()

    -- Unit caps scale with player count and the spawn count multiplier
    local playerCountScale = 1
    if isRaptors or gametype.IsScavengers() then
        playerCountScale = (#spring.GetTeamList() - 2) / 12
    end

    local spawnCountMult = modOptions.raptor_spawncountmult or 3
    local totalSpawnScale = playerCountScale * (spawnCountMult / 3)

    local function scaledMax(base)
        return math.max(1, math.ceil(base * totalSpawnScale))
    end

    -- The queenling schedule spans anger 70-125 at the default queen time
    -- multiplier (1.3); a longer raptor_queentimemult stretches it from 70.
    local mqStart, mqLast = 70, 125
    local mqTimeMult =
        math.max(1, tonumber(modOptions.raptor_queentimemult) or 1.3)
    local mqFactor = (mqTimeMult * mqLast / 1.3 - mqStart) / (mqLast - mqStart)

    local function queenAnger(anger)
        return math.floor(mqStart + (anger - mqStart) * mqFactor)
    end

    local function pveSquad(
        minAnger,
        maxAnger,
        behavior,
        rarity,
        amount,
        weight
    )
        local modePrefix = isRaptors and 'raptor' or 'scav'
        return {
            [modePrefix .. 'customsquad'] = true,
            [modePrefix .. 'squadunitsamount'] = amount or 1,
            [modePrefix .. 'squadminanger'] = minAnger,
            [modePrefix .. 'squadmaxanger'] = maxAnger,
            [modePrefix .. 'squadweight'] = weight or 5,
            [modePrefix .. 'squadrarity'] = rarity or 'basic',
            [modePrefix .. 'squadbehavior'] = behavior,
            [modePrefix .. 'squadbehaviordistance'] = 500,
            [modePrefix .. 'squadbehaviorchance'] = 0.75,
        }
    end

    local function newUnit(sourceUnit, targetUnit, overrides)
        if unitDefs[sourceUnit] and not unitDefs[targetUnit] then
            unitDefs[targetUnit] =
                tableMerge(unitDefs[sourceUnit], overrides or {})
        end
    end

    -- Skipped if BAR renames or removes a unit this wave builds on, instead
    -- of failing or adding an incomplete unit
    if
        unitDefs.raptor_matriarch_basic
        and unitDefs.raptor_matriarch_acid
        and unitDefs.raptor_matriarch_electric
        and unitDefs.raptor_queen_veryeasy
        and unitDefs.raptor_queen_easy
        and unitDefs.raptor_queen_normal
    then
        local baseHealth = unitDefs.raptor_matriarch_basic.health

        newUnit('raptor_queen_veryeasy', 'raptor_miniq_a', {
            name = 'Queenling Prima',
            icontype = 'raptor_queen_veryeasy',
            health = baseHealth * 5,
            customparams = {
                i18n_en_humanname = 'Queenling Prima',
                i18n_en_tooltip = 'Majestic and bold, ruler of the hunt.',
            },
        })

        newUnit('raptor_queen_easy', 'raptor_miniq_b', {
            name = 'Queenling Secunda',
            icontype = 'raptor_queen_easy',
            health = baseHealth * 6,
            customparams = {
                i18n_en_humanname = 'Queenling Secunda',
                i18n_en_tooltip = 'Swift and sharp, a noble among raptors.',
            },
        })

        newUnit('raptor_queen_normal', 'raptor_miniq_c', {
            name = 'Queenling Tertia',
            icontype = 'raptor_queen_normal',
            health = baseHealth * 7,
            customparams = {
                i18n_en_humanname = 'Queenling Tertia',
                i18n_en_tooltip = 'Refined tastes. Likes her prey rare.',
            },
        })

        unitDefs.raptor_miniq_b.weapondefs.acidgoo =
            tableCopy(unitDefs.raptor_matriarch_acid.weapondefs.acidgoo)
        unitDefs.raptor_miniq_c.weapondefs.empgoo =
            tableCopy(unitDefs.raptor_matriarch_electric.weapondefs.goo)

        local miniQueenCommon = {
            selfdestructas = 'customfusionexplo',
            explodeas = 'customfusionexplo',
            weapondefs = {
                yellow_missile = { damage = { default = 1, vtol = 1000 } },
            },
        }

        table.mergeInPlace(unitDefs, {
            raptor_miniq_a = tableMerge(miniQueenCommon, {
                maxthisunit = scaledMax(2),
                -- Raptor Consort takes over from 85
                customparams = pveSquad(
                    queenAnger(70),
                    queenAnger(85),
                    'berserk'
                ),
                weapondefs = {
                    goo = { damage = { default = 750 } },
                    melee = { damage = { default = 4000 } },
                },
            }),

            raptor_miniq_b = tableMerge(miniQueenCommon, {
                maxthisunit = scaledMax(3),
                customparams = pveSquad(
                    queenAnger(90),
                    queenAnger(105),
                    'berserk'
                ),
                weapondefs = {
                    acidgoo = {
                        burst = 8,
                        reloadtime = 10,
                        sprayangle = 4096,
                        damage = { default = 1500, shields = 1500 },
                    },
                    melee = { damage = { default = 5000 } },
                },
                weapons = {
                    [1] = {
                        def = 'MELEE',
                        maindir = '0 0 1',
                        maxangledif = 155,
                    },
                    [2] = {
                        onlytargetcategory = 'VTOL',
                        def = 'yellow_missile',
                    },
                    [3] = {
                        onlytargetcategory = 'VTOL',
                        def = 'yellow_missile',
                    },
                    [4] = {
                        onlytargetcategory = 'VTOL',
                        def = 'yellow_missile',
                    },
                    [5] = {
                        def = 'acidgoo',
                        maindir = '0 0 1',
                        maxangledif = 180,
                    },
                },
            }),

            raptor_miniq_c = tableMerge(miniQueenCommon, {
                maxthisunit = scaledMax(4),
                customparams = pveSquad(
                    queenAnger(110),
                    queenAnger(125),
                    'berserk'
                ),
                weapondefs = {
                    empgoo = {
                        burst = 10,
                        reloadtime = 10,
                        sprayangle = 4096,
                        damage = { default = 2000, shields = 2000 },
                    },
                    melee = { damage = { default = 6000 } },
                },
                weapons = {
                    [1] = {
                        def = 'MELEE',
                        maindir = '0 0 1',
                        maxangledif = 155,
                    },
                    [2] = {
                        onlytargetcategory = 'VTOL',
                        def = 'yellow_missile',
                    },
                    [3] = {
                        onlytargetcategory = 'VTOL',
                        def = 'yellow_missile',
                    },
                    [4] = {
                        onlytargetcategory = 'VTOL',
                        def = 'yellow_missile',
                    },
                    [5] = {
                        def = 'empgoo',
                        maindir = '0 0 1',
                        maxangledif = 180,
                    },
                },
            }),
        }, true)
    end
end
