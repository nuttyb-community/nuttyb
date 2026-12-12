-- Wave.Matriarchs
-- Wave Challenge wave: special squads of 30 of each of BAR's four matriarchs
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
    if
        unitDefs.raptor_matriarch_basic
        and unitDefs.raptor_matriarch_fire
        and unitDefs.raptor_matriarch_acid
        and unitDefs.raptor_matriarch_electric
    then
        -- This changes BAR's own matriarchs, so it loads after the Matronas
        -- wave, which copies them (WAVE_IDS lists it first)
        table.mergeInPlace(unitDefs, {
            raptor_matriarch_basic = {
                customparams = pveSquad(105, 135, 'berserk', 'special', 30, 3),
            },
            raptor_matriarch_fire = {
                customparams = pveSquad(105, 135, 'berserk', 'special', 30, 3),
            },
            raptor_matriarch_acid = {
                customparams = pveSquad(105, 135, 'berserk', 'special', 30, 3),
            },
            raptor_matriarch_electric = {
                customparams = pveSquad(105, 135, 'berserk', 'special', 30, 3),
                -- Without its EMP goo (weapon 5)
                weapons = { [5] = { def = '' } },
            },
        }, true)
    end
end
