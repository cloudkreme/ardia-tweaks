# Tweaks for Ardia 2.0

A native Ardia plugin page for your local dark theme. This update replaces the old Appearance section and uses the same plugin ID.

## Windows installation

Extract the ZIP to a separate folder. With the Ardia Command Line plugin enabled, run **Install-Ardia-Tweaks.cmd**. The installer backs up an existing plugin in the standard Windows profile before replacing it. Review the permissions under Settings → Plugins → Tweaks for Ardia. If the plugin is already enabled, leave it on.

Paste `ardia://plugin/tweaks-for-ardia/settings` into Ardia. Bookmark it for quick access. You need a build with manifest 3 and page.root support and an active local JSON theme with a dark palette, such as Ink from version 1. The installer does not replace your theme.

## Editing

Adjust text, tab spacing, sidebar items, corners and colors. A curved arrow restores the value from when you opened this page. Wait for the saving message to clear before closing. If the UI has not refreshed, reopen Ardia. Choose Apply under Dark mode across profiles to use dark mode across profiles and disable website tinting. Your individual profile gradients remain intact.

## Files and recovery

The plugin uses native UI slots and filesystem access. It reads config.json and themes/<active-theme>.json. It never edits session.json or calls a server. Before the first change to each file in a visit, it saves a dated .bak copy beside that file. If another editor changes a file, reopen the page. If both files are edited, each is saved separately.

To roll back, quit Ardia and restore the relevant .bak file under its original name. To restore the previous plugin, replace the tweaks-for-ardia folder in ~/.config/ardia/plugins with its saved copy from ~/.config/ardia/ink-backups.

Run the model tests with Node 24 using `node tests/settings.mjs`.
