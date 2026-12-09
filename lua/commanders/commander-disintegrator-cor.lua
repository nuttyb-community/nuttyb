-- CorComDisintegrator
-- Level 4 Cortex commander's disintegrator: less damage to queens, more to the rest
-- Authors: BackBash
-- https://github.com/nuttyb-community/nuttyb

do
    local unitDefs = UnitDefs or {}

    -- Loaded with the Queen Degenerative wave, as in the Experimental Wave
    -- Challenge both came from
    local commander = unitDefs.corcomlvl4
    local weapon = commander
        and commander.weapondefs
        and commander.weapondefs.disintegratorxl
    if weapon then
        weapon.damage = weapon.damage or {}
        table.mergeInPlace(weapon.damage, {
            commanders = 0,
            default = 99999,
            scavboss = 1000,
            raptorqueen = 5000,
        })
    end
end
