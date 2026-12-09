-- Wave.Consort
-- Mini Bosses wave: Raptor Consort, a penguin king with laser eyes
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
        and unitDefs.raptor_queen_epic
        and unitDefs.critter_penguinking
    then
        local baseHealth = unitDefs.raptor_matriarch_basic.health
        local nbHpMult = baseHealth / 60000

        newUnit('critter_penguinking', 'raptor_consort', {
            name = 'Raptor Consort',
            icontype = 'corkorg',
            health = baseHealth * 4,
            mass = 100000,
            nochasecategory = 'MOBILE VTOL OBJECT',
            sonarstealth = false,
            stealth = false,
            speed = 67.5,
            customparams = {
                i18n_en_humanname = 'Raptor Consort',
                i18n_en_tooltip = 'Sneaky powerful little terror.',
            },
        })

        unitDefs.raptor_consort.weapondefs.goo =
            tableCopy(unitDefs.raptor_queen_epic.weapondefs.goo)

        table.mergeInPlace(unitDefs, {
            raptor_consort = {
                explodeas = 'raptor_empdeath_big',
                maxthisunit = scaledMax(6),
                -- Arrives as Queenling Prima leaves, then stays for the game
                customparams = pveSquad(queenAnger(85), 1000, 'berserk'),
                weapondefs = {
                    eyelaser = {
                        name = 'Angry Eyes',
                        reloadtime = 3,
                        rgbcolor = '1 0 0.3',
                        range = 500,
                        damage = { default = 6000, commanders = 6000 },
                    },
                    goo = {
                        name = 'Snowball Barrage',
                        soundstart = 'penbray2',
                        soundStartVolume = 2,
                        cegtag = 'blob_trail_blue',
                        burst = 8,
                        sprayangle = 2048,
                        weaponvelocity = 600,
                        reloadtime = 4,
                        range = 1000,
                        hightrajectory = 1,
                        rgbcolor = '0.7 0.85 1.0',
                        damage = { default = 1000 },
                    },
                },
                weapons = {
                    [1] = {
                        def = 'eyelaser',
                        badtargetcategory = 'VTOL OBJECT',
                    },
                    [2] = {
                        def = 'goo',
                        maindir = '0 0 1',
                        maxangledif = 180,
                        badtargetcategory = 'VTOL OBJECT',
                    },
                },
            },
        }, true)

        -- Metal cost rises with raptor health above 1.3x. BAR sets every
        -- raptor's metal cost from its health after all tweaks run, then calls
        -- Spring.GetModOptions() again while it loads the weapons, so a cost
        -- set from there is the one the game keeps.
        local nbHpScale = 1
        if nbHpMult > 1.3 then
            nbHpScale = nbHpMult / 1.3
        end
        local metalCost = math.floor(45000 * nbHpScale)

        local getModOptions = spring.GetModOptions

        ---@diagnostic disable-next-line: duplicate-set-field
        spring.GetModOptions = function(...)
            local options = getModOptions(...)

            if unitDefs.raptor_consort then
                unitDefs.raptor_consort.metalcost = metalCost
            end

            return options
        end
    end
end
