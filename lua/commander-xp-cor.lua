-- CorComXP
-- Cortex commanders share experience with the turrets and combat units they build
-- Authors: 00fast00
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs = UnitDefs or {}

    -- Built turrets and combat units start with the commander's experience,
    -- and the commander gains a share of what they earn. BAR's
    -- unit_inherit_creation_xp gadget reads these customparams.
    local xpSharing = {
        inheritxpratemultiplier = 0.5,
        childreninheritxp = 'TURRET MOBILEBUILT',
        parentsinheritxp = 'TURRET MOBILEBUILT',
    }

    for _, name in ipairs({ 'corcom', 'corcomlvl2', 'corcomlvl3', 'corcomlvl4' }) do
        local def = unitDefs[name]
        if def then
            def.customparams = def.customparams or {}
            for key, value in pairs(xpSharing) do
                def.customparams[key] = value
            end
        end
    end
end
