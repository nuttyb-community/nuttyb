# Waves

Each file adds one or more custom raptor waves and works on its own, so any
combination can be enabled.

## Schedule

A wave can only spawn while anger is inside its window. Among the waves
allowed at that moment, a higher weight makes a wave more likely to be picked.
Squad is the number of units per spawn; cap is the most that can be alive at
once.

| Anger       | File                      | Unit                                    | Squad | Cap    | Weight |
| ----------- | ------------------------- | --------------------------------------- | ----- | ------ | ------ |
| 0–40        | `hive-assault-basic`      | `raptor_hive_assault_basic`             | 25    | –      | 1      |
| 0–40        | `land-swarmer-t3`         | `raptor_land_swarmer_basic_t3_v1`       | 25    | –      | 2      |
| 20–26       | `air-scout-t2`            | `raptor_air_scout_basic_t2_v1`          | 25    | –      | 10     |
| 33–50       | `land-assault-raptor`     | `raptor_land_assault_basic_t4_v2`       | 1     | 8      | 5      |
| 50–300      | `evolved-motort4`         | `raptor_evolved_motort4`§               | 12    | –      | 3      |
| 51–64       | `land-assault-raptor`     | `raptor_land_assault_basic_t4_v1`       | 2     | 12     | 5      |
| 55–70       | `hive-assault-heavy`      | `raptor_hive_assault_heavy`             | 25    | –      | 1      |
| 55–89†      | `matrona`                 | Matrona                                 | 1     | 4      | 5      |
| 55–89†      | `matrona`                 | Pyro Matrona                            | 1     | 4      | 5      |
| 60+         | `matrona`                 | Acid Matrona                            | 1     | 4      | 5      |
| 60+         | `apex-tentacles-v2`       | Apex tentacle v2¶                       | –     | 2      | –      |
| 65+         | `matrona`                 | Paralyzing Matrona                      | 1     | 4      | 5      |
| 70–85†      | `mini-queen`              | Queenling Prima                         | 1     | 2      | 5      |
| 70+         | `arm-com-boss`            | Arm Com Boss                            | 1     | 3‡     | 5      |
| 70–150      | `queen-degenerative`      | Queen Degenerative§                     | 2     | 3      | 2      |
| 75+         | `apex-tentacles-v2`       | Apex acid, EMP and brood tentacles v2¶  | –     | 1 each | –      |
| 80–85       | `hive-assault-superheavy` | `raptor_hive_assault_superheavy`        | 25    | –      | 1      |
| 85†+        | `consort`                 | Raptor Consort                          | 1     | 6      | 5      |
| 90†–105†    | `mini-queen`              | Queenling Secunda                       | 1     | 3      | 5      |
| 100–105     | `air-kamikaze-t2`         | `raptor_air_kamikaze_basic_t2_v1`       | 55    | –      | 2      |
| 105–135     | `matriarchs`              | `raptor_matriarch_basic`§               | 30    | –      | 3      |
| 105–135     | `matriarchs`              | `raptor_matriarch_fire`§                | 30    | –      | 3      |
| 105–135     | `matriarchs`              | `raptor_matriarch_acid`§                | 30    | –      | 3      |
| 105–135     | `matriarchs`              | `raptor_matriarch_electric`§            | 30    | –      | 3      |
| 110†–125†   | `mini-queen`              | Queenling Tertia                        | 1     | 4      | 5      |
| 112–117     | `air-kamikaze-t2`         | `raptor_air_kamikaze_basic_t2_v1_wave2` | 55    | –      | 2      |
| 124–129     | `air-kamikaze-t2`         | `raptor_air_kamikaze_basic_t2_v1_wave3` | 55    | –      | 2      |
| after queen | `doombringer`             | Doombringer                             | 1     | 3‡     | 99     |

- **+** means the wave keeps spawning for the rest of the game.
- **†** marks values that move later with a longer `raptor_queentimemult`.
  They are shown for the default of 1.3.
- **Caps** are shown for 12 players at the default spawn count multiplier
  (`raptor_spawncountmult` 3) and scale with both. **‡** caps also grow with
  `raptor_queen_count` (shown for 1 queen).
- **–** means no cap. Waves without a cap only take effect in Raptors games;
  the others also apply in Scavengers games.
- **§** is a special squad, picked from the rarer special waves.
- **¶** are turrets, which BAR's turret spawner places on its own schedule.
  Without this wave they don't spawn at all.
- BAR gives each unit one window, so the later `air-kamikaze-t2` bursts fly
  as copies of the same flyer (`_wave2` and `_wave3`).
- `queen-degenerative` also loads
  `lua/commanders/commander-disintegrator-cor.lua`: the level 4 Cortex
  commander's disintegrator deals 5000 damage to queens and 99999 to the rest.

The Doombringer arrives after the queens hatch, plus extra anger that grows
with queen count and queen health, plus a fixed delay of 40 set by
`DOOMBRINGER_SPAWN_DELAY` in `doombringer.lua`. In Raptors, BAR raises anger
faster with a richer economy while the queens still hatch on the clock, so
the queens' anger is worked out from the difficulty, queen time, grace period
and economy settings, and the extra anger and delay scale by the same rate.
In Scavengers the queens count as queen time (`raptor_queentimemult` x 100). In
either mode it never starts later than anger 999, where BAR stops raising
anger.

## Writing a wave

Several waves share one tweakdefs slot, and an error in one stops the rest
of the slot. So a wave only changes or copies BAR's units inside an
`if unitDefs.<unit> and ... then ... end` check for every unit it uses, and
never adds a unit by merging into one BAR doesn't have. Don't `return` early
instead: that would skip the other waves in the slot too.
`tests/wave-timings.test.ts` runs every wave without any units to check this.
