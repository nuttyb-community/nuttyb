# Changelog

Notable changes to the NuttyB CE configurator and tweaks, grouped by date with
the newest first. Entries are curated to highlight what's relevant to players and repo
visitors. To scaffold a draft from recent commits, run `bun run changelog-draft`.

## 2026-12-12

- Defaults now follow NuttyB's scaling. The new default preset, Normal, has 1.3× raptor and queen HP, T2–T3 units, T3 economy, T3 defences, 1 T3 aide per player, and Apex v2 tentacles as its only extra wave.
- Classic economy is now T3. T4 economy is an option.
- Commander XP sharing is now an option for each faction. It is on for Armada and off for Cortex and Legion.
- A T3 unit launcher shot now costs 1.2× the average metal cost of the units it can launch, so launching no longer costs less than a T3 gantry.
- Only raptors that can shoot aircraft now chase aircraft.
- BAR's new long-range Apex tentacles appear only when the Apex v2 tentacles wave is on.
- Challenges are now Waves. Turn each extra wave on or off, and see on a timeline when it starts and ends.
- The Mini Bosses button picks the five waves of the former Mini Bosses challenge.
- Matriarch squads and Queen Degenerative are back as waves.
- Queen and Doombringer timing now follows the income multiplier, so the Doombringer still arrives as the final wave.
- Updated presets based on NuttyB: Casual, Easy, Normal, Hard and Insane. Timuela is still there. Normal is the default on your first visit.
- Casual keeps the settings of the previous default preset.
- Preset cards show their main settings.
- You can now import and export presets. Export one preset or all of them. Import several files at once. Presets you already have are skipped.
- If you import a number that is out of range, it is set to the nearest allowed value. A file that cannot be read now shows an error.
- Fixed Mega Nuke, acid spawnlings and the Buzzsaw.
- Fixed raptor costs and other raptor changes that a BAR update had turned off.
- The Cortex commander's disintegrator now deals its intended damage to raptors.
- A saved preset that cannot be read no longer erases your other saved presets.
- A custom tweakdefs tweak that replaces nothing now loads after the waves, so it can change wave units.

## 2026-10-20

- New Economy & Production section. Pick the economy style: classic T4 eco, or evolving economy adapted from timuela's tweak.
- Evolving economy: upgrade fusion reactors and energy converters by building the next tier on top, up to the tier you pick (T4–T11). Each tier produces more, but is slightly less effective. T4+ structures are non-explosive.
- Added an update notification, so you never miss a new version.
- Fixed beam defences like the Pulsar, Bulwark, Bastion and T4 Ragnarok destroying freshly placed holos in front of them.
- Shrinked raptor's harmless death blasts in attempt to improve the performance.
- Improved the configurator's layout.

## 2026-10-18

- Adapted tweaks and ideas from Willzyboi's configurator, with the T4 Elysium by Pyrem.
- Choose which combat unit tiers can be built. Only T3 by default.
- One T3 Unit Launcher replaces the faction launchers. The Epic Tumbleweed launcher is optional.
- New T4 Elysium shield.
- T4 Ragnarok and Calamity fire less often but hit harder, at the same DPS.
- Removed Mini Ragnarok, Calamity and Starfall.
- Fainter shields, so stacked ones no longer hide the battle.
- Adjustable T3 aide cap, 10 by default.
- New Performance section with lighter weapon and death effects.
- Fixed a bug that could stop a tweak slot from loading in game.

## 2026-10-17

- Fresh new look, with a new home page that has a quick guide, recommended widgets and community links.
- Difficulties are now presets: Casual, Easy, Medium and Hard. Pick one, then adjust it to your taste.
- Easier-to-browse presets, each with a short summary of what it changes.
- Custom tweaks are now added right in the configurator.
- More room for tweaks, and you'll see which ones didn't fit.
- The Lua editor and Base64 tools are now under "Developer tools".
- The header now displays version tag, linked to the latest changelog entry.

## 2026-10-15

- Fixed T3 Construction Turrets jumping away from their build spot and jittering next to walls and small defences. A recent BAR anti-stacking change started treating them as stacked whenever a small structure stood next to them.
- Updated About page with links to newer versions of the widgets that support the latest BAR Security Update.
- Fixed the broken Raptor Panel and Raptor Notifications links.
- Updated the lobby name to a shorter version.
- Set draft order to fair, allowing everyone to load first.

## 2026-07-02

- Fixed Lua load-order priorities: T4 Economy, RFLRPC Rebalance and T4 RFLRPC now load in their intended order (they previously fell to the back of the queue), and Mini Bosses Extended got an explicit priority.
- Fixed a malformed `!disablemapdamage 0$` command generated for Raptor Crater Inverted.
- Configurator is snappier: command generation no longer re-minifies every Lua file on each keystroke or editor render, and minification results are cached.
- Imported or shared presets with unknown or invalid settings are now cleaned up automatically instead of breaking command generation with a cryptic error.
- Deleting a preset now asks for confirmation.
- The lobby name tag keeps auto-updating with difficulty/challenge changes until you type a custom one, and a new reset button restores the automatic tag.
- Internal clean-up: dropped the `~` prefix for Lua file references, removed dead abstractions, and hardened the fallback Lua minifier against producing invalid code.

## 2026-06-27

- Added a Preset Guide explaining how to pick, customise and share presets, linked from the About page.

## 2026-06-25

- Configuration Presets: quickly start from a curated setup (Casual, Pyrem, Timuela and the default), or save, upload and share your own.
- Deleting the preset you're currently using now falls back to the default instead of leaving you with an empty configuration.
- Added a host whitelist and on-screen warnings for presets that pull in remote tweaks, so you can see and trust where shared configurations load code from.

## 2026-06-14

- New T3 Geo + Walls tweak adding faction-unique T3 geothermals and walls, giving geos lasting value into the late game and tougher walls to hold off raptor and scav waves.

## 2026-06-13

- Renamed the higher-tier options to match the in-game tiering: "Legendary"/"Epic" labels are now "T4" (e.g. T4 Economy, T4 RFLRPC), with clearer descriptions.

## 2026-06-12

- Added extra delay before Doombringers spawn (+40% anger).
- Improved tooltips for T3 and T4 economy buildings.
- Made tiering system clearer: Epic -> T3 (including the base game structures), Legendary -> T4.

## 2026-06-11

- About page with a project overview, how-to-play guide, recommended widgets,
  community links and the changelog.
- Short description added to the configurator page.
- Removed unit launchers that are not viable. Moved the remaining from Epic Commando to T3 aides build options.
- Added tooltips to the unit launchers.

## 2026-06-09

- Fixed the eco-t4 tweak.

## 2026-05-28

- Lobby Name Tag wnow displays enemy HP multipliers.
- Descriptions of the settings in the configurator are now neatly organised.
- Added an Expand button to the generated commands section to show the full list of commands.
- Merged first comment line of each tweak into a single slot header.
- Moved the LRPC rebalance and T4 air rework into tweakdefs.

## 2026-01-14

- Added Lua sources editor/viewer with slot mapping.
- Users can now adjust the order of their custom tweaks.

## 2025-12-29

- Added Base64 encoder/decoder tool to the configurator.

## 2025-12-20

- Restructured available difficulty settings and tweak organization.
- Moved core tweaks to non-selectable core, bundled difficulty tweaks into presets.

## 2025-12-10

- Converted project to monorepo structure with configurator source code.

## 2025-10-23

- LRPC rebalance with new balance values.
- Launcher rebalance - unified range and adjusted costs.
- Switched minification from luamin to lua-format tool.

## 2025-08-14

- New T4 air rework with improved unit balance.
- Unit and wave updates across all difficulty levels.
- Raptor HP multiplier updates across all variants (1.3x-5.0x).

## 2025-07-20

- T4 defenses implementation and balance tweaks.
- Unit balance changes and updates.
- Hive spawn configuration improvements.

## 2025-05-26

- HP/QHP balance adjustments (1.5x and 1.7x variants).
- Flak adjustments and balance fine-tuning.
- Bug fixes and quality-of-life improvements.

## 2025-04-16

- T3 builder tweak from Nervensaege with balance improvements.
- Cross-faction tax fixes for building units.
- T3 converter grid placement fixes for ARM faction.

## 2025-03-15

- T3 pushing fixes and fusion improvements.
- Cross-faction taxed tweak implementation.
- Converter icon and UI improvements.

## 2025-02-24

- Refactored queen HP calculation and optimized regular raptor HP.
- Converter now supports directory processing.
- Created standalone T3 eco and air faction drone tweaks.
- New tweakdefs for T4 and faction drones.

## 2025-01-14

- Tweak comment improvements and base64url encoding fixes.

## 2024-11-19

- NuttyB 1.52 release with base64url updates.
- Release documentation and README updates.
