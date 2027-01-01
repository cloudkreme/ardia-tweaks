# Tweaks for Ardia

Customize Ardia’s fonts, tab spacing, sidebar buttons, corners, and dark theme colors from a single native page.

> [!WARNING]
> This plugin is **entirely vibe-coded and unmaintained**. I only tested it on my own Windows PC with **Ardia 0.2.54-nightly.2 (build 15001, x64)**. Testing covered manifest validation and automated settings tests. I haven’t verified the full interface in Ardia. Other versions and operating systems are untested. Back up your configuration and theme before using it.

## Before you install

You need Ardia’s **Command Line** plugin and an active local JSON theme with a dark palette. The theme name in `config.json` must match a file in `themes` (for example, `"theme": "graphite"` uses `themes/graphite.json`). No theme is bundled.

## Install on Windows

1. Download **Source code (zip)** from the [latest release](https://github.com/cloudkreme/ardia-tweaks/releases/latest) and extract the entire archive.
2. Run `Install-Ardia-Tweaks.cmd` in the extracted folder.
3. Open **Settings → Plugins → Tweaks for Ardia**, review the permissions, and enable the plugin.
4. Paste the address below into Ardia and bookmark it.

```text
ardia://plugin/tweaks-for-ardia/settings
```

## Using Tweaks

Changes save automatically. Wait until “Saving…” disappears before closing the page. Select ↶ to restore a setting to the value it had when you opened the page. If Ardia doesn’t refresh, reopen it.

**Dark mode across profiles** switches all profiles to dark mode and stops websites from tinting the toolbar. Each profile keeps its accent color.

## Files and recovery

The plugin requests filesystem access to edit `config.json` and the active theme in `%USERPROFILE%\.config\ardia`. It leaves `session.json` alone. Before the first edit to each file during a visit, the plugin saves a timestamped `.bak` copy next to it.

To restore a backup, quit Ardia, make a copy of the current file, then restore the matching backup under the original filename.

## Tests

Run `node tests/settings.mjs` with Node.js 24 from the repository root. The tests use simulated files.
