-- Wave.AirScoutT2
-- Wave Challenge wave: a short burst of large T2 air scout squads
-- Authors: BackBash
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs = UnitDefs or {}

    local function pveSquad(
        minAnger,
        maxAnger,
        behavior,
        rarity,
        amount,
        weight,
        distance
    )
        return {
            raptorcustomsquad = true,
            raptorsquadunitsamount = amount or 1,
            raptorsquadminanger = minAnger,
            raptorsquadmaxanger = maxAnger,
            raptorsquadweight = weight or 5,
            raptorsquadrarity = rarity or 'basic',
            raptorsquadbehavior = behavior,
            raptorsquadbehaviordistance = distance or 500,
            raptorsquadbehaviorchance = 0.75,
        }
    end

    -- Skipped if BAR renames or removes a unit this wave builds on, instead
    -- of failing or adding an incomplete unit
    if unitDefs.raptor_air_scout_basic_t2_v1 then
        table.mergeInPlace(unitDefs, {
            raptor_air_scout_basic_t2_v1 = {
                -- High weight: dominates the squads picked in its window
                customparams = pveSquad(20, 26, 'raider', 'basic', 25, 10),
            },
        }, true)
    end
end
