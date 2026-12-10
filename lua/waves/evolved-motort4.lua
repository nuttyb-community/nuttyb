-- Wave.EvolvedMotorT4
-- Wave Challenge wave: T4 evolved artillery raptors that shell from range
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

    -- Skipped if main-defs.lua, which creates this unit, is not loaded
    if unitDefs.raptor_evolved_motort4 then
        table.mergeInPlace(unitDefs, {
            raptor_evolved_motort4 = {
                -- Keeps 2500 away from its target
                customparams = pveSquad(
                    50,
                    300,
                    'artillery',
                    'special',
                    12,
                    3,
                    2500
                ),
            },
        }, true)
    end
end
