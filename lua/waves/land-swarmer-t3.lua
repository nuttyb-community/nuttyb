-- Wave.LandSwarmerT3
-- Wave Challenge wave: large T3 swarmer squads from the start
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
    if unitDefs.raptor_land_swarmer_basic_t3_v1 then
        table.mergeInPlace(unitDefs, {
            raptor_land_swarmer_basic_t3_v1 = {
                customparams = pveSquad(0, 40, 'raider', 'basic', 25, 2),
            },
        }, true)
    end
end
