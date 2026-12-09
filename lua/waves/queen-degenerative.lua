-- Wave.QueenDegenerative
-- Wave Challenge wave: Queen Degenerative, a boss copy of the Very Easy queen
-- Authors: BackBash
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
    local queen = unitDefs.raptor_queen_veryeasy
    if queen then
        -- A copy, so the Queenlings, also copied from this queen, stay as
        -- they are
        unitDefs.raptor_degenqueen = tableMerge(queen, {
            name = 'Queen Degenerative',
            icontype = 'raptor_queen_veryeasy',
            selfdestructas = 'customfusionexplo',
            explodeas = 'customfusionexplo',
            maxthisunit = scaledMax(3),
            customparams = tableMerge(
                pveSquad(70, 150, 'berserk', 'special', 2, 2),
                {
                    -- BAR gives queens their armor class by name; this keeps it
                    armordef = 'raptorqueen',
                    i18n_en_humanname = 'Queen Degenerative',
                    i18n_en_tooltip = 'SHES A BIG ONE',
                }
            ),
            weapondefs = {
                melee = { damage = { default = 5000 } },
                yellow_missile = { damage = { default = 1, vtol = 500 } },
                goo = { range = 500, damage = { default = 1200 } },
            },
        })
    end
end
