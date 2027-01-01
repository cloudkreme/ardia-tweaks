# Ardia settings inventory

This development reference covers 194 row definitions in [Ardia’s desktop settings source](https://github.com/ardia-browser/ardia/blob/main/crates/ui/src/settings/rows.rs), including conditional and platform-specific entries. The installed Windows build may show a subset. A row can contain several controls.

Tweaks leaves sidebar text size and tab corners to Appearance and the profile switcher to Profiles. The Graphite preset changes the actual profile gradient, which the dark mode switch alone leaves intact.

## General

| Section | Setting | ID |
| --- | --- | --- |
| Default browser | Default browser | `general.defaultBrowser` |
| Language | Language | `general.language` |
| Startup and quitting | Open Ardia at login | `general.openAtLogin` |
| Startup and quitting | When Ardia quits | `general.windowsAndTabs` |
| Startup and quitting | Quitting with ⌘Q | `general.quitShortcut` |
| Startup and quitting | Ask before | `general.askBefore` |
| Web engine | Engine | `general.engineMode` |
| Search | An extension is controlling this setting | `general.searchControlled` |
| Search | Search engine | `general.searchEngine` |
| Search | Site search | `general.siteSearch` |
| Search | Other search engines | `general.otherEngines` |
| Search | Suggest while typing | `general.suggestWhileTyping` |
| Search | Switch to open tabs first | `general.commandBarSwitchToTab` |
| Search | Search button on selected text | `general.showSelectionSearch` |
| Downloads | Downloads folder | `general.downloadsFolder` |
| Downloads | Separate folder for each profile | `general.separateDownloadFolders` |
| Downloads | Ask where to save each file | `general.askWhereToSave` |
| Content blocking | Block ads | `general.blockAds` |
| Content blocking | Block trackers | `general.blockTrackers` |
| Content blocking | Block cookie banners | `general.blockCookieBanners` |
| Content blocking | Filters and exceptions | `general.filterLists` |
| Sync | Sync | `general.sync` |
| Sync | Sync folder | `general.syncFolder` |
| Sync | What syncs | `general.whatSyncs` |
| Sync | Devices | `general.syncDevices` |
| Updates | Automatic updates | `general.autoUpdate` |
| Updates | Update channel | `general.updateChannel` |
| Updates | Version | `general.version` |
| Privacy | Use secure DNS | `general.secureDns` |
| Privacy | Share diagnostics | `general.shareDiagnostics` |
| Privacy | What's sent | `general.crashDetails` |
| Import | Import from another browser | `general.importBrowser` |
| Import | Set up Ardia again | `general.redoSetup` |

## Profiles

| Section | Setting | ID |
| --- | --- | --- |
| Profiles | Profiles | `profiles.profiles` |
| This profile | Name | `profiles.name` |
| This profile | Icon | `profiles.icon` |
| This profile | Sync this profile | `profiles.syncThisProfile` |
| This profile | Downloads folder | `profiles.profileDownloadsFolder` |
| This profile | Preload pages | `profiles.preloadPages` |
| This profile | Site settings | `profiles.siteSettings` |
| This profile | Color | `profiles.themeColor` |
| Containers | Containers | `profiles.containers` |
| Containers | Tab indicator | `profiles.containerIndicator` |
| Passwords and autofill | Password manager | `profiles.passwordManager` |
| Passwords and autofill | Save and fill passwords | `profiles.offerToSavePasswords` |
| Passwords and autofill | Saved passwords | `profiles.passwords` |
| Passwords and autofill | Save and fill addresses | `profiles.addresses` |
| Passwords and autofill | Saved addresses | `profiles.savedAddresses` |
| Passwords and autofill | Save and fill cards | `profiles.cards` |
| Passwords and autofill | Saved cards | `profiles.savedCards` |
| Extensions | Installed extensions | `profiles.extensions` |
| Extensions | Get extensions | `profiles.webStore` |
| Data | Export bookmarks | `profiles.exportBookmarks` |
| Data | Clear browsing data | `profiles.clearBrowsingData` |
| Data | Delete profile | `profiles.deleteProfile` |
| All profiles | Default profile | `profiles.defaultProfile` |
| All profiles | Show the profile switcher in the sidebar | `profiles.showProfileDots` |
| All profiles | Switch profiles with the mouse's back and forward buttons | `profiles.mouseButtonsSwitchProfiles` |
| All profiles | Share Top Apps | `profiles.shareTopApps` |
| All profiles | Use Ardia’s light or dark mode in every profile | `profiles.spacesFollowAppearance` |

## Tabs

| Section | Setting | ID |
| --- | --- | --- |
| Layout | Tab layout | `tabs.layout` |
| Layout | Auto-hide tabs | `tabs.autoHideTabs` |
| Layout | Sidebar position | `tabs.sidebarSide` |
| Layout | Show buttons | `tabs.buttons` |
| Layout | Tabs across the top | `tabs.tabStripMode` |
| Tabs and Top Apps | Unread badges | `tabs.badges` |
| Tabs and Top Apps | Sleeping and unloaded tabs | `tabs.sleepingTabs` |
| Tabs and Top Apps | Reopen closed pinned tabs at their pinned URL | `tabs.pinnedTabsReopenAtPinnedUrl` |
| Tabs and Top Apps | Draw tiles for closed Top Apps | `tabs.closedTopAppTiles` |
| Tabs and Top Apps | Grow Top Apps as the sidebar widens | `tabs.balancedTopApps` |
| Tabs and Top Apps | Make folders in Top Apps | `tabs.topAppFolders` |
| Tabs and Top Apps | Holding a tab over another tab | `tabs.tabHold` |
| Tabs and Top Apps | Haptic feedback when reordering tabs | `tabs.tabReorderHaptics` |
| Tabs and Top Apps | Swipe between tabs | `tabs.swipeBetweenTabs` |
| Tabs and Top Apps | Show tab hover menu | `tabs.showTabHoverMenu` |
| Tabs and Top Apps | Show full address in tab hover menu | `tabs.showFullUrlInTabHoverMenu` |
| Media | Automatic Picture in Picture | `tabs.autoPictureInPicture` |
| Media | Close button pauses Picture in Picture video | `tabs.pipClosePausesVideo` |
| Media | Keep Playing now across profiles | `tabs.playingNowAcrossProfiles` |
| Media | Video upscaling | `tabs.videoUpscaling` |
| Picture in Picture captions | Preview | `tabs.pipCaptions` |
| Picture in Picture captions | Text size | `tabs.pipCaptionSize` |
| Picture in Picture captions | Background opacity | `tabs.pipCaptionOpacity` |
| Picture in Picture captions | Text weight | `tabs.pipCaptionWeight` |
| Picture in Picture captions | Position | `tabs.pipCaptionPosition` |
| Picture in Picture captions | Maximum lines | `tabs.pipCaptionLines` |
| New tabs | Add new tabs | `tabs.newTabPosition` |
| New tabs | Show tab menu button | `tabs.showTabMenuButton` |
| New tabs | Share tabs across windows | `tabs.shareTabsAcrossWindows` |
| Switching tabs | ⌃Tab goes to | `tabs.ctrlTab` |
| Switching tabs | Recent tabs come from | `tabs.tabSwitcherProfiles` |
| Switching tabs | Tab switcher shows | `tabs.tabSwitcherView` |
| Switching tabs | Slide the selected tab highlight | `tabs.slidingTabHighlight` |
| Switching tabs | After closing a tab | `tabs.afterClosingTab` |
| Links | Put external links first when they open as tabs | `tabs.appLinksFirst` |
| Links | Open links in installed apps | `tabs.openLinksInApps` |
| Links | Links to other sites open in | `tabs.peekLinksToOtherSites` |
| Links | Links that would open a new tab | `tabs.newTabLinksOpenIn` |
| Links | Switch to existing tabs | `tabs.switchToExistingTab` |
| Links | Open pop-ups as tabs | `tabs.popupsOpenAsTabs` |
| Links | Show Peek buttons | `tabs.peekButtons` |
| Clean up | Close unused tabs after | `tabs.cleanUp` |
| Clean up | Suggest a clean-up | `tabs.suggestCleanUp` |
| Clean up | Tidy Tabs | `tabs.tidyTabs` |
| Links | Open links from other apps in Little Ardia | `tabs.openLinksInLittleArdia` |
| Links | Keep new-tab links inside a Little Ardia window | `tabs.littleArdiaOpensNewTabLinks` |
| Links | Shortcut opens Little Ardia from other apps | `tabs.littleArdiaShortcutFromAnyApp` |
| Links | Keep Little Ardia on top of other windows | `tabs.littleArdiaStaysOnTop` |
| New tabs | New tab opens | `tabs.newTabOpens` |
| New tabs | Custom address | `tabs.newTabUrl` |

## Appearance

| Section | Setting | ID |
| --- | --- | --- |
| Look | Theme | `appearance.theme` |
| Look | Adaptive Dark Mode | `appearance.adaptiveDarkMode` |
| Look | Interface style | `appearance.interfaceStyle` |
| Look | Glass tint | `appearance.glassTint` |
| Look | Outlines around tiles and fields | `appearance.elementOutlines` |
| Look | Extend website color into tab bar | `appearance.extendWebsiteColor` |
| Look | Glow around the selected tab | `appearance.selectedTabGlow` |
| Look | Selected Top App | `appearance.selectedTopApp` |
| Look | App Icon | `appearance.appIcon` |
| Look | Tint the Default icon with the profile color | `appearance.appIconTintWithTheme` |
| Size and text | Interface size | `appearance.interfaceScale` |
| Size and text | Default page zoom | `appearance.defaultPageZoom` |
| Size and text | Sidebar text size | `appearance.sidebarTextSize` |
| Size and text | Higher contrast sidebar text | `appearance.sidebarTextContrast` |
| Toolbar | Address bar quick action | `appearance.addressBarAction` |
| Toolbar | Minimalism mode | `appearance.minimalismMode` |
| Toolbar | Minimalism tiles | `appearance.minimalismPinnedIcons` |
| Toolbar | Address bar | `appearance.addressBar` |
| Toolbar | Compact toolbar | `appearance.compactToolbar` |
| Toolbar | Shrink toolbar while scrolling | `appearance.hideToolbarWhileScrolling` |
| Toolbar | Show full address | `appearance.showFullUrl` |
| Toolbar | Address bar buttons | `appearance.addressBarButtons` |
| Toolbar | Bookmarks bar | `appearance.bookmarksBar` |
| Page frame | Drag the window from the top of any site | `appearance.dragWindowFromAnySite` |
| Page frame | Tab corners | `appearance.tabCornerRadius` |
| Window buttons | Window buttons | `appearance.windowButtons` |
| Toolbar | ⌘L opens the command bar | `appearance.commandBarPlacement` |
| Toolbar | Also center when clicking the address | `appearance.commandBarOnClick` |
| New tabs | Command bar style | `appearance.newTabCommandBar` |
| New tabs | Show pinned tab suggestions | `appearance.commandBarShowPinned` |
| Page frame | Frame around the page | `appearance.pageFrame` |
| Page frame | Rounded corners | `appearance.roundedCorners` |
| Page frame | In full screen | `appearance.fullScreenFrame` |
| New tabs | New tab opens | `appearance.newTabOpens` |

## Automations

| Section | Setting | ID |
| --- | --- | --- |
| Calendar | Calendar access | `automations.calendarAccess` |
| Calendar | Meeting alert | `automations.meetingAlert` |
| Calendar | Show alerts | `automations.meetingAlertCondition` |
| Calendar | Show calendar preview | `automations.calendarPreview` |
| Calendar | Countdown to next meeting | `automations.countdown` |
| Calendar | Group tabs for meetings | `automations.groupMeetingTabs` |
| Live folders | Live folders | `automations.liveFolders` |
| Live folders | GitHub | `automations.github` |
| Live folders | Bitbucket | `automations.bitbucket` |
| Live folders | Notion | `automations.notion` |
| Live folders | Confluence | `automations.confluence` |
| Live folders | Google Drive | `automations.gdrive` |
| Link routing | Rules | `automations.linkRules` |
| Link routing | Links no rule catches | `automations.linkFallback` |
| Link routing | Tab group | `automations.linkFallbackGroup` |
| Link routing | Test a link | `automations.testLink` |
| Link routing | Sites allowed to open apps | `automations.appLinks` |

## Plugins

| Section | Setting | ID |
| --- | --- | --- |
| Official | Official plugins | `plugins.official` |
| Official | Command Line | `plugins.cli` |
| Official | AI | `plugins.ai` |
| Your plugins | Plugins | `plugins.plugins` |

## Shortcuts

| Section | Setting | ID |
| --- | --- | --- |
| Keyboard | ⌃Tab goes to | `shortcuts.ctrlTab` |
| Keyboard | ⌘Z undoes closing and moving tabs | `shortcuts.undoReopensClosedTab` |
| Keyboard | Extension commands | `shortcuts.extensionShortcuts` |
| Keyboard | Keyboard shortcuts | `shortcuts.menuCommands` |
| Clicks | Peek a link with | `shortcuts.peekModifier` |
| Clicks | Open a link in split view with | `shortcuts.splitLinkModifier` |
| Clicks | ⌘-clicking links creates tab groups | `shortcuts.cmdClickCreatesTabGroup` |
| Clicks | ⌥⇧-click a tab to group it with the current tab | `shortcuts.optShiftClickOpensInGroup` |
| Clicks | Mouse gestures | `shortcuts.mouseGestures` |
| Clicks | Middle-click autoscroll | `shortcuts.middleClickAutoscroll` |

## Advanced

| Section | Setting | ID |
| --- | --- | --- |
| Browsing | Zoom pages with ⌘-scroll | `advanced.commandScrollZoom` |
| Browsing | Chromium settings | `advanced.chromeSettings` |
| Performance | Memory Saver | `advanced.memorySaver` |
| Performance | Sleep tabs unused for | `advanced.sleepUnusedTabsAfter` |
| Performance | Keep these sites awake | `advanced.keepActiveSites` |
| Performance | Battery Saver | `advanced.batterySaver` |
| Performance | Warn about busy background tabs | `advanced.busyTabWarnings` |
| Web engine | Default engine in Automatic mode | `advanced.pageEngine` |
| Web engine | Engine per site | `advanced.websiteEngines` |
| Web engine | Offer WebKit when a video won't play | `advanced.offerWebKitForProtectedVideo` |
| Switching engines | Keep the page on screen while it switches | `advanced.engineSwitchKeepsPage` |
| Switching engines | Ask before reloading a page you've typed in | `advanced.engineSwitchAsksAboutUnsavedWork` |
| Switching engines | Bring sign-ins along | `advanced.engineSwitchCarriesSiteData` |
| WebKit pages | Warn about fraudulent websites | `advanced.webKitFraudWarnings` |
| WebKit pages | How engines differ | `advanced.enginesDiffer` |
| Automation | Let programs control Ardia | `advanced.programControl` |
| Automation | Let programs open private windows | `advanced.cliPrivateWindows` |
| Automation | Show the control pill | `advanced.showCliPill` |
| Automation | Automation rules | `advanced.automationRules` |

