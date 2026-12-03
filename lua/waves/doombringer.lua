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

    local baseHealth = unitDefs.raptor_matriarch_basic.health
    local nbHpMult = baseHealth / 60000
    local nbQhpMult = unitDefs.raptor_queen_epic.health / 1250000

    -- Doombringers spawn after queen time, later with more or tougher queens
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
    local mqAngerBoss = mqTimeMult * 100 + mqDoomAnger + DOOMBRINGER_SPAWN_DELAY
    local maxDoombringers =
        math.max(3, scaledMax(math.floor((21 * mqNumQueens + 36) / 19)))

    -- Built on the Penguin King with the Raptor Consort's body, so this wave
    -- does not need the Consort wave to be enabled.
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
            customparams = pveSquad(mqAngerBoss, 1000, 'berserk', nil, 1, 99),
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
                [1] = { def = 'eyelaser', badtargetcategory = 'VTOL OBJECT' },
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
    -- Spring.GetModOptions() again while it loads the weapons, so a cost set
    -- from there is the one the game keeps.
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
