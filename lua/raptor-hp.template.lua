-- TPL_HP_MULTIPLIERX.HP
-- NuttyB v1.52a TPL_HP_MULTIPLIERX HP
-- https://github.com/nuttyb-community/nuttyb

for unitName, unitDef in pairs(UnitDefs) do
    if string.sub(unitName, 1, 24) == 'raptor_land_swarmer_heal' then
        unitDef.reclaimspeed = 100
        unitDef.stealth = false
        unitDef.builder = false
        unitDef.workertime = unitDef.workertime * 0.5
        unitDef.canassist = false
        unitDef.maxthisunit = 0
    end

    if
        unitDef.customparams
        and unitDef.customparams.subfolder == 'other/raptors'
        and unitDef.health
        and not unitName:match('^raptor_queen_.*')
    then
        unitDef.health = unitDef.health * TPL_HP_MULTIPLIER
        unitDef.sfxtypes = {}
    end

    if
        unitDef.customparams
        and unitDef.customparams.subfolder == 'other/raptors'
    then
        -- Only raptors with a weapon aimed at aircraft chase them; the rest
        -- keep BAR's VTOL. OBJECT only covers untargetable decorations, so
        -- it lets a raptor chase anything. Copies later tweaks make of these
        -- raptors keep it.
        local targetsAircraft = false
        for _, weapon in ipairs(unitDef.weapons or {}) do
            local categories = string.upper(weapon.onlytargetcategory or '')
            for category in string.gmatch(categories, '%S+') do
                if category == 'VTOL' then
                    targetsAircraft = true
                end
            end
        end
        unitDef.nochasecategory = targetsAircraft and 'OBJECT' or 'VTOL'
    end
end

-- Raptor metal costs follow their health without the HP multiplier. BAR sets
-- every raptor's metal cost from its health after all tweaks run, then calls
-- Spring.GetModOptions() again while it loads the weapons, so costs set from
-- there are the ones the game keeps. BAR clears the UnitDefs global by then,
-- so the table is kept here.
do
    local unitDefs = UnitDefs
    local getModOptions = Spring.GetModOptions

    ---@diagnostic disable-next-line: duplicate-set-field
    Spring.GetModOptions = function(...)
        local options = getModOptions(...)

        for _, unitDef in pairs(unitDefs) do
            if
                unitDef.customparams
                and unitDef.customparams.subfolder == 'other/raptors'
                and unitDef.metalcost
                and unitDef.health
            then
                unitDef.metalcost =
                    math.floor(unitDef.health * 0.75 / TPL_HP_MULTIPLIER)
            end
        end

        return options
    end
end
