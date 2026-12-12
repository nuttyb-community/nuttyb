# Launchers

Launchers are clones of the Armada Botrail. Instead of a shell, each shot
spawns a unit where it lands, up to 7,550 range away.

| File                      | Launcher                 | Fires                                                |
| ------------------------- | ------------------------ | ---------------------------------------------------- |
| `unit-launcher-t3.lua`    | T3 Unit Launcher         | A random Titan, Juggernaut, Behemoth or Sol Invictus |
| `tumbleweed-launcher.lua` | Epic Tumbleweed Launcher | Epic Tumbleweeds: a bomb with friendly fire          |

## Design choices

### What launchers are for

Launched units hold raptors and bosses at the walls, so the walls last longer
while the defences do the damage. A unit that can't hold a line wastes the
shot.

### A random pick from strong units

The T3 launcher fires a random unit from a small pool. Units in the pool:

- have a lot of health per metal, because launchers come with a T3 economy
  and weaker units die on landing,
- fight at short or medium range, where the raptors are,
- are close to each other in strength, so the random pick changes the flavour,
  not the outcome.

### A separate Tumbleweed launcher

The Tumbleweed launcher does a different job: it fires a bomb, not a unit
that holds a line. So it has its own launcher and its own switch.

### Built by T3 aides

Both launchers are in the build menus of the T3 aides, ground and air, for
every faction. That's where players look for T3 options.

### Price per shot

A shot costs `METAL_COST_FACTOR` times the average metal cost of the units in
the pool, read from BAR when the game loads. The factor is 1.2, so a shot
returns about 0.83 of its metal in units. A T3 gantry returns 1.0. Delivering
a unit across the map is a convenience, so it costs a little more than
building the unit at a gantry.

Units missing from BAR are left out of the pool and the average.

The Tumbleweed launcher has a fixed price, because its value comes from the
blast, not from the unit's metal cost.
