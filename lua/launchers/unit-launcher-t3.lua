-- UnitLaunchers
-- This code adds a T3 unit launcher to t3 air and ground aides.
-- https://github.com/nuttyb-community/nuttyb

do
    local UnitDefs, armbotrail = UnitDefs or {}, 'armbotrail'
    local launcherName = armbotrail .. '_t3'

    local function ensureBuildOption(builderName, optionName)
        local builder = UnitDefs[builderName]
        local optionDef = optionName and UnitDefs[optionName]
        if not builder or not optionDef then
            return
        end

        builder.buildoptions = builder.buildoptions or {}
        for i = 1, #builder.buildoptions do
            if builder.buildoptions[i] == optionName then
                return
            end
        end

        builder.buildoptions[#builder.buildoptions + 1] = optionName
    end

    -- Each shot costs this many times the average metal of the units it can launch.
    -- Above 1 so long-range delivery is a convenience, not cheaper than a T3 gantry.
    local METAL_COST_FACTOR = 1.2
    local pool = { 'armbanth', 'corjugg', 'corkorg', 'legeheatraymech' }

    local spawns, totalMetal = {}, 0
    for _, name in ipairs(pool) do
        local def = UnitDefs[name]
        if def and def.metalcost then
            spawns[#spawns + 1] = name
            totalMetal = totalMetal + def.metalcost
        end
    end

    if UnitDefs[armbotrail] and #spawns > 0 and not UnitDefs[launcherName] then
        UnitDefs[launcherName] = table.merge(UnitDefs[armbotrail], {
            customparams = {
                i18n_en_humanname = 'T3 Unit Launcher',
                i18n_en_tooltip = 'Launches a random Titan, Behemoth, Juggernaut or Sol Invictus.',
            },
            weapondefs = {
                arm_botrail = {
                    stockpiletime = 2,
                    range = 7550,
                    metalpershot = math.floor(totalMetal / #spawns * METAL_COST_FACTOR),
                    energypershot = 180000,
                    reloadtime = 0.5,
                    -- land on the ground: BAR detonates spawns from bursts >32 elmos up (e.g. on a raptor hitbox)
                    collideenemy = false,
                    collidefeature = false,
                    customparams = {
                        stockpilelimit = 50,
                        spawns_name = table.concat(spawns, ' '),
                        spawns_mode = 'random',
                    },
                },
            },
        })
    end

    local builders = {
        'armt3aide',
        'armt3airaide',
        'cort3aide',
        'cort3airaide',
        'legt3aide',
        'legt3airaide',
    }
    for _, builderName in ipairs(builders) do
        ensureBuildOption(builderName, launcherName)
    end
end
