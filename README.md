# Tweaks for Ardia

I wanted Inter in Ardia, tighter tabs, and a darker sidebar. I also got tired of editing JSON every time I wanted to change a corner by a couple of points. This puts those settings on one native page.

**Made for Ardia 0.2.54-nightly.2 (build 15001) on Windows x64.**

> **Disclaimer** · This plugin is entirely vibecoded and **unmaintained**. I only tested it on my own Windows PC with the build above. The manifest check, isolated installation, and automated settings tests passed. I haven’t verified the full interface in Ardia. Future updates may break it. Back up your files before trying it. This is an unofficial project.

[Download the ZIP](https://github.com/cloudkreme/ardia-tweaks/archive/refs/tags/v1.0.0.zip) · [My configuration](#my-configuration) · [All settings](#all-settings) · [Removal](#privacy-and-removal)

## What's in it

| Section | What you can change |
| --- | --- |
| **Text size and font** | Pick a browser font, scale the interface text, and adjust sidebar text separately. Websites keep their own fonts. |
| **Tab spacing** | Change the height of each tab and the gap between tabs below the pinned section. |
| **Show in the sidebar** | Hide individual buttons or the entire pinned section without losing your pins. |
| **Corner radius** | Give tabs, tiles, controls, menus, and dialogs different corner sizes. |
| **Dark theme colors** | Adjust backgrounds, tab highlights, text, and icons. |
| **Dark mode across profiles** | Use dark mode everywhere and stop websites from tinting the toolbar. Profiles keep their own accent colors. |

## Install on Windows

1. In **Settings → Plugins**, enable **Command Line**.
2. Make sure you have an active local JSON theme with a dark palette. If you don’t, use [the example below](#my-configuration) first. The installer doesn’t create a theme.
3. [Download the ZIP](https://github.com/cloudkreme/ardia-tweaks/archive/refs/tags/v1.0.0.zip), extract the entire folder, and run **`Install-Ardia-Tweaks.cmd`**.
4. In **Settings → Plugins**, review the permissions and enable **Tweaks for Ardia**.
5. Paste this into the address bar and bookmark it.

```text
ardia://plugin/tweaks-for-ardia/settings
```

Changes save automatically. Wait for **Saving…** to disappear before closing the page. Click **↶** to go back to the value you had when you opened the page. Reopen Ardia if a change doesn’t show up immediately.

## My configuration

Here’s a compact version of my setup. I use **Inter**, 12 pt sidebar text, a 3 pt gap between tabs, and a dark background with a faint purple highlight on the active tab.

Press **Win+R**, paste `%USERPROFILE%\.config\ardia`, and press **Enter**. Quit Ardia and back up this folder before editing. If you already have a theme you like, you can skip this section.

**1. Create `themes/ink.json`** inside that folder. Create the `themes` folder if needed. If `ink.json` already exists, use a different filename and match it in the next step. Install Inter first or substitute a font you have.

```json
{
  "type": { "family": "Inter", "scale": 1 },
  "metrics": {
    "rowHeight": 34,
    "rowGap": 3,
    "radius": {
      "row": 2,
      "pinned": 2,
      "tile": 4,
      "control": 2,
      "toolbar": 2,
      "panel": 2,
      "sheet": 2
    }
  },
  "layout": { "hide": [] },
  "dark": {
    "panel": "#0B0B10",
    "card": "#111117",
    "popoverFill": "#111117",
    "tabSelected": "#E4E3FF18",
    "tabHover": "#E4E3FF0F",
    "textPrimary": "#F0EFF9",
    "textTab": "#E1E0EF",
    "icon": "#C2C1D2"
  }
}
```

**2. Edit `config.json`** in the main Ardia config folder. Merge these keys into the existing file. Keep your other settings and avoid creating a second `settings` object.

```json
{
  "theme": "ink",
  "settings": {
    "sidebarTextSize": 12,
    "appearance": "dark",
    "spacesFollowAppearance": true,
    "extendWebsiteColor": false
  }
}
```

**3. Reopen Ardia.** The theme name is the filename without `.json`. For example, `"theme": "graphite"` loads `themes/graphite.json`. Tweaks edits whichever local theme you have selected.

## All settings

<details>
<summary><strong>Font and spacing</strong></summary>

| Control | JSON key | Values |
| --- | --- | --- |
| Browser font | `type.family` | Installed font name |
| Browser text size | `type.scale` | 0.85–1.30, where 1 means 100% |
| Sidebar text size | `settings.sidebarTextSize` in `config.json` | 11–20 pt before scaling |
| Tab height | `metrics.rowHeight` | 24–56 pt |
| Space between tabs | `metrics.rowGap` | 0–12 pt |

</details>

<details>
<summary><strong>Sidebar visibility</strong></summary>

The switches show what’s visible. The theme stores the inverse in `layout.hide`. For example, `"hide": ["downloads", "profile"]` hides only the Downloads button and profile switcher.

| Item | Value in `layout.hide` |
| --- | --- |
| Back, Forward and Reload | `navButtons` |
| Address bar | `addressField` |
| Pinned tabs | `pinned` |
| New Tab button | `newTab` |
| Downloads button | `downloads` |
| Profile switcher | `profile` |

**Ctrl+L** still opens the address field and **Ctrl+T** still opens a new tab.

</details>

<details>
<summary><strong>Corner radius</strong></summary>

All seven keys live inside `metrics.radius`. Set any of them to 0 for square corners.

| Item | Key | Range |
| --- | --- | --- |
| Sidebar tabs | `row` | 0–24 pt |
| Pinned tabs | `pinned` | 0–24 pt |
| App tiles | `tile` | 0–24 pt |
| Buttons and fields | `control` | 0–12 pt |
| Toolbar | `toolbar` | 0–24 pt |
| Menus and panels | `panel` | 0–28 pt |
| Dialogs | `sheet` | 0–32 pt |

</details>

<details>
<summary><strong>Dark theme colors and profiles</strong></summary>

Use `#RRGGBB` for a solid color or `#RRGGBBAA` to include opacity. In `#E4E3FF18`, the final `18` is hexadecimal for about 9% opacity.

| Item | Theme key |
| --- | --- |
| Panel background | `dark.panel` |
| Card background | `dark.card` |
| Menu background | `dark.popoverFill` |
| Active tab | `dark.tabSelected` |
| Tab on hover | `dark.tabHover` |
| Main text | `dark.textPrimary` |
| Tab titles | `dark.textTab` |
| Icons | `dark.icon` |

**Dark mode across profiles** applies three values in `config.json` under `settings`. It sets `appearance` to `"dark"`, `spacesFollowAppearance` to `true`, and `extendWebsiteColor` to `false`. It leaves profile gradients alone.

</details>

## Privacy and removal

Tweaks requests filesystem access to edit `config.json` and the active theme. The plugin makes no network requests and leaves `session.json` alone. Before the first edit to each file during a visit, it saves a timestamped `.bak` copy beside that file.

To uninstall, open **Settings → Plugins → Tweaks for Ardia** and choose **Remove**. Your saved changes stay in place. To undo them, quit Ardia and restore the backups you made before installation. To undo a later edit, restore the corresponding `.bak` copy under its original filename.

Run `node tests/settings.mjs` with Node.js 24 from the repository root to test the settings logic with simulated files.
