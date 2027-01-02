# Tweaks for Ardia

A section in **Settings → Appearance** for fonts, tab spacing, sidebar buttons, corners, and dark theme colors. Includes **Graphite Night**, a charcoal theme with Inter and soft purple tab highlights.

[**Download for Windows**](https://github.com/cloudkreme/ardia-tweaks/archive/refs/tags/v1.3.0.zip) · [Theme config](graphite-night.json) · [**Companion Windows build (hide/restyle window buttons & Command Palette corners)**](https://github.com/cloudkreme/ardia-window-buttons)

> **Entirely vibecoded and unmaintained.** Tested on my own Windows PC only, with Ardia 0.2.54-nightly.2 (build 15001, x64). I checked the installer in an isolated profile and ran automated tests. I haven’t verified the full UI. Unofficial and subject to breakage.

## What's in it

| Section | What you can change |
| --- | --- |
| **Size and text** | Pick a browser font and scale the text in menus and tabs. Websites keep their own fonts. |
| **Tabs** | Change the height of each tab and the gap between tabs below the pinned section. |
| **Sidebar** | Hide individual buttons or the entire pinned section without losing your pins. |
| **Corners** | Adjust pinned tiles, fields, badges, toolbars, cards, and dialogs. |
| **Dark theme colors** | Adjust backgrounds, tab highlights, text, and icons. |
| **Window color** | Choose **Use Graphite** for a near-black sidebar in all profiles. **Restore colors** brings back the previous colors and appearance. |

## Install

1. Enable **Command Line** in Ardia under **Settings → Plugins**.
2. Extract the ZIP and double-click **Install-Ardia-Tweaks.cmd**.
3. Approve **Tweaks for Ardia**, then open **Settings → Appearance** and expand **Tweaks** at the bottom.

The installer creates and selects Graphite Night and enables dark mode. It keeps existing theme files, including any edits to Graphite Night. Inter is optional and isn’t installed automatically.

**Use Graphite** changes profile colors through Ardia’s browser API and saves the originals in plugin storage. If you sync profiles, these changes may sync too. Restore colors before removing the plugin.

## Automatic updates

While enabled, the plugin checks GitHub for stable releases at startup and once a day. It downloads compatible settings code from this repository and keeps the previous version in plugin storage. Updates that change the loader or permissions require running the installer again. Your theme and preferences stay in place. Ardia shows the installer version even if the settings code has updated.

## Backups and removal

The plugin requests browser control for profile colors, GitHub network access for updates, and filesystem access to save changes to `config.json` and the active theme. Click ↶ to undo a change from the current visit.

Remove the plugin in **Settings → Plugins**. Your theme stays active. To restore your previous configuration, quit Ardia and copy the backed-up `config.json` from the installer’s backup folder under `%USERPROFILE%\.config\ardia\tweaks-backups` back into `%USERPROFILE%\.config\ardia`.

