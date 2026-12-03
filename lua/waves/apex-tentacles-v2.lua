-- Wave.ApexTentaclesV2
-- BAR's high-trajectory Apex tentacles: basic, acid, EMP and brood v2
-- Authors: Lu5ck
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs = UnitDefs or {}

    -- main-defs.lua gives these four a build limit of 0 so they don't spawn.
    -- Lifting it lets BAR's turret spawner place them on BAR's own schedule:
    -- the basic one from anger 60 (2 at most), the others from 75 (1 each).
    -- Their stats stay BAR's.
    for _, name in ipairs({
        'raptor_turret_basic_t4_v2',
        'raptor_turret_acid_t4_v2',
        'raptor_turret_emp_t4_v2',
        'raptor_turret_brood_t4_v2',
    }) do
        if unitDefs[name] then
            unitDefs[name].maxthisunit = nil
        end
    end
end
