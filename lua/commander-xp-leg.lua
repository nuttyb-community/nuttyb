-- LegComXP
-- Legion commanders share experience with the turrets and combat units they build
-- Authors: 00fast00
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs = UnitDefs or {}

    -- Built turrets and combat units start with the commander's experience,
    -- and the commander gains half of what they earn. BAR's
    -- unit_inherit_creation_xp gadget reads these customparams.
    local rate = 0.5
    local categories = { 'TURRET', 'MOBILEBUILT' }

    -- Adds categories to a space-separated list, keeping what it had
    local function withCategories(list)
        local merged, seen = {}, {}
        for _, category in ipairs(categories) do
            merged[#merged + 1] = category
            seen[category] = true
        end
        for category in string.gmatch(list or '', '%S+') do
            if not seen[category] then
                merged[#merged + 1] = category
                seen[category] = true
            end
        end
        return table.concat(merged, ' ')
    end

    -- From level 4, BAR already has Legion commanders share experience with
    -- their drones and bot cannons; those are kept, at the same rate
    for _, name in ipairs({
        'legcom',
        'legcomlvl2',
        'legcomlvl3',
        'legcomlvl4',
        'legcomlvl5',
    }) do
        local def = unitDefs[name]
        if def then
            local customparams = def.customparams or {}
            def.customparams = customparams
            customparams.inheritxpratemultiplier = rate
            customparams.childreninheritxp =
                withCategories(customparams.childreninheritxp)
            customparams.parentsinheritxp =
                withCategories(customparams.parentsinheritxp)
        end
    end
end
