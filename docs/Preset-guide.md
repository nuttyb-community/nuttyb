# NuttyB Presets Guide

## What is a Preset?

A preset is **not** a standalone set of instructions that replaces everything. Think of it as a **"fancy checkbox"** — it loads the base configuration **plus** your preset on top.

When you select a preset:

- It **applies your preset's configuration** (settings like raptor HP, map, economy multipliers, etc.). Only the keys you define override the defaults — everything else stays.
- It **keeps all the regular settings** in the configurator, so you can fine-tune the preset afterwards. Changed settings mark the preset as modified (`*`).
- Its **name goes into the lobby name**, e.g. `NuttyB CE [Normal][1_3x QHP 1_3x HP]`. Once you change a setting, the lobby name shows `[Custom]` instead. Changing the map, the name tag or the visual effects options doesn't count. A name tag goes in front of the preset: `NuttyB CE [Chill][Normal][1_3x QHP 1_3x HP]`.
- Any **custom Lua tweaks** in your preset get merged into the bundle. If a tweak has a `replaces` field matching a built-in tweak, yours replaces it and loads in its place. If not, it's added: a tweakdefs one loads after the extra waves, so it can change their units, and before the effects reduction options.

> Only one preset can be active at a time. You can export presets and manually merge them into one if needed.

## Why Use Presets?

| Scenario | Without Presets | With Presets |
|---|---|---|
| Changing a value in a built-in tweak | PR required | Edit your hosted tweak anytime |
| Adding entirely new tweaks | PR required | Add once to your preset |
| Sharing your setup with others | Screenshots or instructions | Single JSON file |
| Iterating on balance changes | Each change = PR | Edit freely on your own repo |

## How to Create a Preset

1. Set up the configurator the way you want. The preset saves your current settings.
2. Click **New preset** (next to the Preset heading in the configurator).
3. Give it a name and, optionally, a description. The description is shown on the preset card, so say what the preset changes.
4. (Optional) Add custom Lua tweaks — either a raw GitHub URL (`raw.githubusercontent.com` or `gist.githubusercontent.com`) or a local bundle path.

    You can optionally pick which built-in Lua files yours replaces.

## How to Share a Preset

### Option 1: Export as JSON

Open the **⋯** menu on your preset card and click **Export**. Share the downloaded `.json` file.

Recipients click **Import…** (next to **New preset**) and pick the file. To check or change the preset before saving it, click **New preset**, then **Import…** at the bottom of the form.

To back up or move all your presets at once, click **Export** (next to **New preset**). It downloads every preset you saved as one file. **Import…** reads that file too, and several files at a time. Presets you have already saved are skipped, so importing the same file twice doesn't add copies.

### Option 2: Host on the Configurator

Add a folder under `public/presets/<your-name>/config.json` and submit a PR. The folder name is the preset's id. Once merged, your preset appears for everyone.

Your custom tweaks reference Lua files on your own repo:

```
https://raw.githubusercontent.com/<user>/<repo>/<branch>/<path>/<file>.lua
```

The configurator fetches the latest version from that URL, if it doesn't Ctrl + F5 to refresh cache.

**Editing existing tweaks on your repo doesn't need a PR** — changes take effect for all users.

Adding a *new* tweak to your preset (modifying the `presetTweaks` array in `config.json`) still requires a PR.

## Preset JSON Structure

```json
{
    "$schema": "../schema.json",
    "version": 1,
    "name": "My Preset",
    "description": "What this preset does",
    "status": "enabled",
    "configuration": {
        "raptorHpMult": 1.3,
        "queenHpMult": 1.3,
        "isCrossFactionT2": true,
        "isDefencesT4": true,
        "waves": ["land-assault-raptor", "matrona", "mini-queen", "consort", "doombringer"],
        "gameMap": "Full Metal Plate (12P)",
        "start": "No rush",
        "lobbyName": "My Lobby",
        "ecoStyle": "Classic",
        "isT4Eco": false,
        "isRFLRPCRebalance": true,
        "isRFLRPCT4": true,
        "isMegaNuke": false,
        "incomeMult": 1,
        "buildDistMult": 2,
        "buildPowerMult": 1,
        "queenCount": 12
    },
    "presetTweaks": [
        {
            "description": "My Custom Tweak",
            "type": "tweakdefs",
            "path": "https://raw.githubusercontent.com/user/repo/branch/file.lua",
            "replaces": "lua/built-in-tweak.lua"
        }
    ]
}
```

### Top-level fields

| Field | Required | Notes |
|---|---|---|
| `$schema` | No | `"../schema.json"` — editor autocomplete and validation ([`public/presets/schema.json`](../public/presets/schema.json)) |
| `version` | No | Schema version (currently `1`) |
| `name` | Yes | Display name |
| `description` | No | Shown on the preset card. Say what the preset changes. |
| `status` | No | `"enabled"` (default) or `"disabled"`, for hosted presets only. A disabled one stays in the bundle but is hidden from the showcase. Exported files leave it out, and imports ignore it. |
| `configuration` | Yes | Settings to apply. Sparse merge — omit keys to keep defaults. |
| `presetTweaks` | No | Array of custom Lua tweaks (see below) |

### `configuration` keys

A number outside its range is set to the nearest end of the range. Whole-number keys are rounded.

| Key | Type | Values |
|---|---|---|
| `raptorHpMult` | number | Raptor HP multiplier (0.1 – 10) |
| `queenHpMult` | number | Queen HP multiplier (0.1 – 10) |
| `isCrossFactionT2` | boolean | Enable cross-faction T2 labs (70% extra cost) |
| `isDefencesT4` | boolean | Enable T4 defences |
| `waves` | string[] | Extra waves, each named after its file in `lua/waves/` (e.g. `"matrona"`, `"apex-tentacles-v2"`); `[]` for none. Presets saved with the former `challenges` setting keep its waves. |
| `gameMap` | string | Map name (e.g. `"Full Metal Plate (12P)"`) |
| `start` | string | `"No rush"`, `"No rush solo"`, `"Zero grace"`, `"Surrounded"` |
| `lobbyName` | string | Name tag after `NuttyB CE`; empty for Raptors, the preset name and the HP multipliers |
| `ecoStyle` | string | `"Classic"` (T3 eco) or `"Evolving"` (upgradeable fusion reactors and energy converters) |
| `isT4Eco` | boolean | Classic eco only: add T4 fusion reactors and energy converters |
| `ecoMaxTier` | number | Highest evolving eco tier: `4` – `11` |
| `isRFLRPCRebalance` | boolean | Enable LRPC rebalance |
| `isRFLRPCT4` | boolean | Enable T4 LRPC |
| `isMegaNuke` | boolean | Enable mega nuke |
| `isT3GeoWalls` | boolean | Enable T3 geo and walls |
| `enabledMilitaryTiers` | string | Military unit tiers factories and commanders offer: `"None"`, `"T3"`, `"T2-T3"` or `"T1-T3"` |
| `isT3UnitLauncher` | boolean | Enable the T3 unit launcher (launches a random Titan, Behemoth, Juggernaut or Sol Invictus) |
| `isTumbleweedLauncher` | boolean | Enable the Epic Tumbleweed launcher |
| `isArmComXp` | boolean | Armada commanders share XP with the turrets and mobile units they start building. From level 2, BAR shares even when this is `false` |
| `isCorComXp` | boolean | Cortex commanders share XP with the turrets and mobile units they start building |
| `isLegComXp` | boolean | Legion commanders share XP with the turrets and mobile units they start building. From level 3, BAR always shares with their drones and bot cannons |
| `incomeMult` | number | Income multiplier (0.1 – 10) |
| `buildDistMult` | number | Build distance multiplier (0.5 – 10) |
| `buildPowerMult` | number | Build power multiplier (0.1 – 10) |
| `queenCount` | number | Queen count, a whole number (1 – 100) |
| `t3AideCap` | number | T3 aides each player can have, a whole number (1 – 100) |
| `effectsReduction` | string | `"Off"`, `"Light"`, `"Medium"` or `"Heavy"` |
| `isReducedDeathEffects` | boolean | Hide death and crash particles |

### `presetTweaks` item fields

| Field | Required | Notes |
|---|---|---|
| `description` | Yes | Human-readable name |
| `type` | Yes | `"tweakdefs"` or `"tweakunits"` |
| `path` | Yes | GitHub raw URL (`raw.githubusercontent.com` or `gist.githubusercontent.com`) or bundle path |
| `replaces` | No | Built-in tweak path(s) to replace. Can be a string or array. If omitted, the tweak is **added**, and a tweakdefs one loads after the extra waves and before the effects reduction options. |

## Character Limits & Minification

- The configurator has a **built-in minifier** — no need to minify manually.
- Use **Developer tools → Base64** to check if your bundle exceeds the max character limit.
- If it does, the configurator throws an error (it won't fail silently).

## FAQ

**Can I enable multiple presets at once?**
No. Only one preset can be active. Export and merge manually if needed.

**Does a preset disable regular tweaks?**
No. All regular toggleable tweaks remain available. The preset only overrides specific configuration values or replaces specific built-in Lua files.

**What happens if I edit my hosted tweak?**
No PR needed. The URL stays the same, and the configurator always fetches the latest version.

**What if I add a new tweak to my hosted preset?**
That changes `config.json`, so a PR is required to update it in the NuttyB repo.
