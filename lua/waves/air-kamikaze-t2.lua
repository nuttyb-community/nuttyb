-- Wave.AirKamikazeT2
-- Wave Challenge wave: short bursts of 55-strong T2 kamikaze flyer squads
-- Authors: BackBash
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs, tableMerge = UnitDefs or {}, table.merge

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

    -- BAR reads one anger window per unit, so each later burst flies as a
    -- copy of the kamikaze flyer. BAR gives the original its kamikaze rush
    -- by name; the copies get it from 'kamikaze', which also adds the
    -- berserk reaction the original gets from 'berserk'.
    local base = 'raptor_air_kamikaze_basic_t2_v1'
    local bursts = {
        { name = base, minAnger = 100, maxAnger = 105, behavior = 'berserk' },
        {
            name = base .. '_wave2',
            minAnger = 112,
            maxAnger = 117,
            behavior = 'kamikaze',
        },
        {
            name = base .. '_wave3',
            minAnger = 124,
            maxAnger = 129,
            behavior = 'kamikaze',
        },
    }

    if unitDefs[base] then
        for _, burst in ipairs(bursts) do
            if not unitDefs[burst.name] then
                unitDefs[burst.name] = tableMerge(unitDefs[base], {
                    icontype = base,
                    customparams = {
                        i18n_en_humanname = 'Flying Kamikaze',
                        i18n_en_tooltip = 'Flying bomb',
                    },
                })
            end
        end

        for _, burst in ipairs(bursts) do
            local unitDef = unitDefs[burst.name]
            unitDef.customparams = unitDef.customparams or {}
            table.mergeInPlace(
                unitDef.customparams,
                pveSquad(
                    burst.minAnger,
                    burst.maxAnger,
                    burst.behavior,
                    'basic',
                    55,
                    2
                )
            )
        end
    end
end
