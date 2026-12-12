# 🦖 NuttyB CE

NuttyB CE is a mod for Beyond All Reason RTS, which pushes Raptors PvE gameplay to its limits. It's the hard work of many people that developed various tweaks to make the game more challenging. There are lots of new buildings and weapons to discover, and the mod is constantly evolving with new content and improvements.

This is a monorepo that contains:

- The source code for various tweaks for the NuttyB mod (`lua` directory).
- The source code for Configurator web application.

## 🎮 How to play

Go to the [NuttyB CE Configurator](https://nuttyb-community.github.io/nuttyb/) page, pick your desired tweaks and copy the commands generated. Next, host a new lobby and paste the commands into its chat. All set!

## 📚 Documentation

- **[Changelog](CHANGELOG.md)** - What's new in the configurator and tweaks. Also visible on the configurator's About page.
- **[Preset guide](docs/Preset-guide.md)** - How to pick, make and share presets, and every setting a preset can hold.
- **[Waves](lua/waves/README.md)** - How the extra waves work and when they spawn.
- **[Launchers](lua/launchers/README.md)** - How the unit launchers are designed and priced.
- **[Contributing](docs/CONTRIBUTING.md)** - How to work on the configurator and the tweaks.

## 👥 Contributors

This project has been made possible by the contributions of:

- [Backbash](https://github.com/Backbash) - Project owner, balance changes, raptor updates, T4 air rework
- [tetrisface](https://github.com/tetrisface) - Converter, t3 eco, tooling, and extensive tweaks
- [rcorex](https://github.com/rcorex) - Raptor mechanics, spawn system, balance updates
- [Fast](https://github.com/00fast00) - Launcher rebalance, recent features
- [timuela](https://github.com/timuela) - Unit launcher range adjustments
- [Lu5ck](https://github.com/Lu5ck) - LRPC rebalance review, NuttyB game balance, configurable waves with spawn timing, NuttyB difficulty presets, preset import and export
- [autolumn](https://github.com/autolumn) - Helper commands
- [Willzyboi](https://github.com/willzyboi) - Original tweaks for buildable unit tiers, the single unit launcher, faint shields, slower T4 artillery and performance options, from [his configurator](https://github.com/willzyboi/nuttyb)
- [Pyrem](https://github.com/relicus) - T4 Elysium
- [Insider](https://github.com/goldjee) - Configurator web application, CI/CD, tweak improvements

## 📜 License

This project uses these open source licenses:

- Original NuttyB tweaks: MIT License ([LICENSE-NuttyB.md](docs/licenses/LICENSE-NuttyB.md)).
- Configurator web application: Apache License Version 2.0 ([LICENSE-Configurator.md](docs/licenses/LICENSE-Configurator.md)).
