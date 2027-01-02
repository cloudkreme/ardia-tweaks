# Tweaks for Ardia (`ardia-tweaks`)

A native Settings section (**Settings → Appearance → Tweaks**) and always-on-top **Site Boosts** floating tool (with live color/tone sliders, font size & case, custom CSS, and click-to-hide Element Zapper) for Ardia Browser.

> **Disclaimer**
> This project is Windows-only, vibecoded to oblivion, and tested only on my own machine with my own setup. If you try to use it on macOS or Linux, that is completely at your own risk. If your Ardia or Windows configuration differs from mine below, you can still try it, though things may break. I am not actively maintaining this repo, so please fork it and fix whatever breaks for your own setup.

## Features

- **Appearance & Theme Tweaks**: Interface font, text scale, typography sizes, tab row height/gap, sidebar button toggles, corner radii with live canvas preview, dark theme palette editor, and Graphite sidebar profile tinting.
- **Patched DLL Controls** (paired with [`cloudkreme/ardia-window-buttons`](https://github.com/cloudkreme/ardia-window-buttons)): Command Palette independent scaling and row cap (4–10), Autohide animation (`Instant`, `Content fade`, `Fast`, `Default`), Site Controls 4th button picker (`Boosts`, `Screenshot`, `Zap`, `Reader`, `None`), and extension icon size.
- **Always-on-top Site Boosts Window**: Frameless Windows WebView2 floating window (`Alt+B` or the 4th button in Site Controls) that survives app switches and split-screen layouts, with live per-site brightness/contrast/saturation/hue/tint, text size & case, custom CSS, and interactive click-to-hide Element Zapper.
- **Auto-updates**: Checks GitHub releases daily and updates plugin files in place automatically.

## Setup & Tested Environment

Built and tested exclusively on this configuration:

- **OS & Desktop**: Windows 11 x64 (`Build 26300`), `1920x1080`, system dark mode, auto-hiding Windows taskbar styled with Windhawk (`windows-11-taskbar-styler`, `taskbar-auto-hide-speed`, `change-more-fonts`, `explorer-font-changer`), Microsoft Edge WebView2 Runtime, Node.js `v24.14.0`.
- **Ardia Browser**: Nightly channel (`v0.2.54-nightly.4`), dark appearance, custom `graphite-night` theme (`Inter`, `rowHeight: 34`, `rowGap: 3`, hidden `downloads` and `newTab`), Adaptive Dark Mode enabled.
- **Ardia Layout & Preferences**: Vertical left sidebar (`tabLayout: sidebar`, `sidebarSide: left`, `autoHideTabs: true`, `sidebarWidth: 223`), `addressBar: sidebar`, `compactToolbar: true`, `windowButtons: hidden`, `borderlessMode: true`, `pageFrame: 3`, `roundedCorners: false`, `tabCornerRadius: 4`, `pageScrollBars: thin`, `interfaceScale: 1.1`, `defaultPageZoom: 0.9`, `sidebarTextSize: 12`, `newTabOpens: commandBar` (`centredOnClick`), `memorySaverMode: balanced`, `cliControl: true`, `warnBeforeClosingWindow: true`.
- **Custom Patch Defaults**: `command-palette-scale: 90`, `command-palette-rows: 5`, `peek-animation: content` or `0`, `site-ext-icon-size: 15`, 4th site button set to `boosts`.

## Install

1. Copy `tweaks-for-ardia` into `%USERPROFILE%\.config\ardia\plugins\tweaks-for-ardia`.
2. Restart Ardia and approve **Tweaks for Ardia** in **Settings → Plugins**.
3. Open **Settings → Appearance → Tweaks** (and press `Alt+B` or click the Boosts icon in Site Controls for Site Boosts).

Companion repos:
- [`cloudkreme/ardia-window-buttons`](https://github.com/cloudkreme/ardia-window-buttons)
- [`cloudkreme/ardia-ai-panel`](https://github.com/cloudkreme/ardia-ai-panel)
