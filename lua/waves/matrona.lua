-- Wave.Matrona
-- Mini Bosses waves: basic, Pyro, Paralyzing and Acid Matronas
-- Authors: RCore
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs, tableMerge, spring = UnitDefs or {}, table.merge, Spring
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
        and unitDefs.raptor_matriarch_fire
        and unitDefs.raptor_matriarch_electric
        and unitDefs.raptor_matriarch_acid
    then
        local baseHealth = unitDefs.raptor_matriarch_basic.health
        local nbHpMult = baseHealth / 60000

        for _, matronaData in ipairs {
            {
                'raptor_matriarch_basic',
                'raptor_mama_ba',
                'Matrona',
                'Claws charged with vengeance.',
            },
            {
                'raptor_matriarch_fire',
                'raptor_mama_fi',
                'Pyro Matrona',
                'A firestorm of maternal wrath.',
            },
            {
                'raptor_matriarch_electric',
                'raptor_mama_el',
                'Paralyzing Matrona',
                'Crackling with rage, ready to strike.',
            },
            {
                'raptor_matriarch_acid',
                'raptor_mama_ac',
                'Acid Matrona',
                'Acid-fueled, melting everything in sight.',
            },
        } do
            newUnit(matronaData[1], matronaData[2], {
                name = matronaData[3],
                icontype = matronaData[1],
                health = baseHealth * 1.5,
                customparams = {
                    i18n_en_humanname = matronaData[3],
                    i18n_en_tooltip = matronaData[4],
                },
            })
        end

        table.mergeInPlace(unitDefs, {
            raptor_mama_ba = {
                maxthisunit = scaledMax(4),
                -- Stops one anger point before Queenling Secunda arrives
                customparams = pveSquad(55, queenAnger(90) - 1, 'berserk'),
                weapondefs = {
                    goo = { damage = { default = 750 } },
                    melee = { damage = { default = 750 } },
                },
            },

            raptor_mama_fi = {
                explodeas = 'raptor_empdeath_big',
                maxthisunit = scaledMax(4),
                -- Stops one anger point before Queenling Secunda arrives
                customparams = pveSquad(55, queenAnger(90) - 1, 'berserk'),
                weapondefs = {
                    flamethrowerspike = { damage = { default = 80 } },
                    flamethrowermain = { damage = { default = 160 } },
                },
            },

            raptor_mama_el = {
                maxthisunit = scaledMax(4),
                customparams = pveSquad(65, 1000, 'berserk'),
            },

            raptor_mama_ac = {
                maxthisunit = scaledMax(4),
                customparams = pveSquad(60, 1000, 'berserk'),
                weapondefs = {
                    melee = { damage = { default = 750 } },
                },
            },
        }, true)

        -- Metal costs rise with raptor health above 1.3x. BAR sets every
        -- raptor's metal cost from its health after all tweaks run, then calls
        -- Spring.GetModOptions() again while it loads the weapons, so costs set
        -- from there are the ones the game keeps.
        local newCosts = {
            raptor_mama_ba = 36000,
            raptor_mama_fi = 36000,
            raptor_mama_el = 36000,
            raptor_mama_ac = 36000,
        }

        local nbHpScale = 1
        if nbHpMult > 1.3 then
            nbHpScale = nbHpMult / 1.3
        end

        local getModOptions = spring.GetModOptions

        ---@diagnostic disable-next-line: duplicate-set-field
        spring.GetModOptions = function(...)
            local options = getModOptions(...)

            for matronaName, baseCost in pairs(newCosts) do
                if unitDefs[matronaName] then
                    unitDefs[matronaName].metalcost =
                        math.floor(baseCost * nbHpScale)
                end
            end

            return options
        end
    end
end
