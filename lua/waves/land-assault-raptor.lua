-- Wave.LandAssaultRaptor
-- Mini Bosses waves: early T4 land assault raptor raids (v2, then v1 pairs)
-- Authors: RCore
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs, spring = UnitDefs or {}, Spring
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

    -- Skipped if BAR renames or removes a unit this wave builds on, instead
    -- of failing or adding an incomplete unit
    if
        unitDefs.raptor_land_assault_basic_t4_v2
        and unitDefs.raptor_land_assault_basic_t4_v1
    then
        table.mergeInPlace(unitDefs, {
            raptor_land_assault_basic_t4_v2 = {
                maxthisunit = scaledMax(8),
                customparams = pveSquad(33, 50, 'raider'),
            },

            -- Takes over from v2, spawning in pairs
            raptor_land_assault_basic_t4_v1 = {
                maxthisunit = scaledMax(12),
                customparams = pveSquad(51, 64, 'raider', 'basic', 2),
            },
        }, true)
    end
end
