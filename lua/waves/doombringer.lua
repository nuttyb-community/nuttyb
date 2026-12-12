-- Wave.Doombringer
-- Mini Bosses wave: Doombringer, late-game backup for the queens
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
        -- BAR's Epic queen has 1,875,000 health (since June 2026), times the
        -- queen HP multiplier
        local nbQhpMult = unitDefs.raptor_queen_epic.health / 1875000

        -- Doombringers spawn after queen time, later with more or tougher
        -- queens
        local mqTimeMult =
            math.max(1, tonumber(modOptions.raptor_queentimemult) or 1.3)
        local mqNumQueens = tonumber(modOptions.raptor_queen_count) or 1
        local mqDoomAngerScale = math.min(10, nbQhpMult / 1.3 * 0.9)

        -- Extra anger % required before Doombringers spawn. 0 = vanilla timing.
        local DOOMBRINGER_SPAWN_DELAY = 40

        -- Compact logic for hybrid exponential/linear growth
        local queenThreshold = 20
        local exponentialPart = 10
            * (1.06 ^ math.max(0, math.min(mqNumQueens, queenThreshold) - 8))
        local extraQueens = math.max(0, mqNumQueens - queenThreshold)
        local linearPart = (extraQueens <= 80)
                and (0.6 * extraQueens - extraQueens * extraQueens / 270)
            or (24.3 + (extraQueens - 80) * 0.15)
        local baseQueenAnger = exponentialPart + linearPart

        local mqDoomAnger = math.ceil(mqDoomAngerScale * baseQueenAnger)
        -- Scavengers: queen time as anger
        local mqAngerBoss = mqTimeMult * 100
            + mqDoomAnger
            + DOOMBRINGER_SPAWN_DELAY

        -- Raptors: BAR's spawner raises anger faster with a richer economy,
        -- while the queens still hatch on the clock
        -- (raptor_spawner_defense.lua). Count from the anger they really hatch
        -- at, and scale the delay after them the same way, so the Doombringers
        -- follow the queens at any income.
        if isRaptors then
            local function modOption(key, default)
                return tonumber(modOptions[key]) or default
            end

            -- Grace period and queen time in minutes (raptor_spawn_defs.lua)
            local difficultyTimes = {
                veryeasy = { 9, 55 },
                easy = { 8, 50 },
                normal = { 7, 45 },
                hard = { 6, 40 },
                veryhard = { 5, 35 },
                epic = { 4, 30 },
            }
            local times = difficultyTimes[modOptions.raptor_difficulty]
                or difficultyTimes.normal
            local queenTimeMult = modOption('raptor_queentimemult', 1)
            local graceMult = modOption('raptor_graceperiodmult', 1)
            local grace = times[1] * 60 * graceMult
            local queenTime = times[2] * 60 * queenTimeMult + grace

            local function startResource(key)
                return ((modOption(key, 1000) - 1000) / 9000 + 1) * 0.1 + 0.9
            end
            local economy = modOption('multiplier_resourceincome', 1)
                * (0.67 + modOption('multiplier_metalextraction', 1) * 0.33)
                * (0.67 + modOption('multiplier_energyconversion', 1) * 0.33)
                * (0.67 + modOption('multiplier_energyproduction', 1) * 0.33)
                * startResource('startmetal')
                * startResource('startenergy')
            local angerRate = math.min(5, economy * 0.33 + 0.67) * 0.5 + 0.5

            -- Queen hatch rounds up, so it reaches 100% once 99% of the time
            -- has passed, at the spawner's next update (frame 16 of each
            -- second)
            local updateOffset = 16 / 30
            local hatchAt = grace + 0.99 * (queenTime - grace)
            local hatchTime = math.floor(hatchAt - updateOffset)
                + 1
                + updateOffset
            -- Anger counts from the base grace period, however long the grace
            -- is
            local angerStart = graceMult <= 1 and grace or grace / graceMult
            local queenAnger = math.ceil(
                (hatchTime - angerStart)
                    / (queenTime / queenTimeMult - angerStart)
                    * 100
                    * angerRate
            )

            mqAngerBoss = queenAnger
                + math.ceil((mqDoomAnger + DOOMBRINGER_SPAWN_DELAY) * angerRate)
        end

        -- BAR caps anger at 999, so a later start would never spawn
        mqAngerBoss = math.min(mqAngerBoss, 999)

        local maxDoombringers =
            math.max(3, scaledMax(math.floor((21 * mqNumQueens + 36) / 19)))

        -- Built on the Penguin King with the Raptor Consort's body, so this
        -- wave does not need the Consort wave to be enabled.
        newUnit('critter_penguinking', 'raptor_doombringer', {
            name = 'Doombringer',
            icontype = 'armafust3',
            health = baseHealth * 12,
            mass = 100000,
            nochasecategory = 'MOBILE VTOL OBJECT',
            sonarstealth = false,
            stealth = false,
            speed = 50,
            customparams = {
                i18n_en_humanname = 'Doombringer',
                i18n_en_tooltip = 'Your time is up. The Queens called for backup.',
            },
        })

        unitDefs.raptor_doombringer.weapondefs.goo =
            tableCopy(unitDefs.raptor_queen_epic.weapondefs.goo)

        table.mergeInPlace(unitDefs, {
            raptor_doombringer = {
                explodeas = 'ScavComBossExplo',
                maxthisunit = maxDoombringers,
                customparams = pveSquad(
                    mqAngerBoss,
                    1000,
                    'berserk',
                    nil,
                    1,
                    99
                ),
                weapondefs = {
                    eyelaser = {
                        name = 'Eyes of Doom',
                        reloadtime = 3,
                        rgbcolor = '0.3 1 0',
                        range = 500,
                        damage = { default = 48000, commanders = 24000 },
                    },
                    goo = {
                        name = 'Amber Hailstorm',
                        soundstart = 'penbray1',
                        soundStartVolume = 2,
                        cegtag = 'blob_trail_red',
                        burst = 15,
                        sprayangle = 3072,
                        weaponvelocity = 600,
                        reloadtime = 5,
                        rgbcolor = '0.7 0.85 1.0',
                        hightrajectory = 1,
                        damage = { default = 5000 },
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
        local metalCost = math.floor(90000 * nbHpScale)

        local getModOptions = spring.GetModOptions

        ---@diagnostic disable-next-line: duplicate-set-field
        spring.GetModOptions = function(...)
            local options = getModOptions(...)

            if unitDefs.raptor_doombringer then
                unitDefs.raptor_doombringer.metalcost = metalCost
            end

            return options
        end
    end
end
