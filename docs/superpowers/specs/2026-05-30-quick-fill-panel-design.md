# Quick Fill Panel Design

## Overview

Add a global hotkey (`Ctrl+Shift+Space`) that opens a Spotlight-style quick selection panel. Users can search entries by title and fill passwords or usernames directly into the currently focused application.

## Requirements

- **Hotkey**: `Ctrl+Shift+Space` toggles the quick panel
- **Default fill**: password (on Enter or click row)
- **Username fill**: click the user icon per entry
- **Fill method**: clipboard paste via `Ctrl+V` first, fallback to `nut-js` keyboard typing
- **Vault locked**: show the existing main window on the Unlock page; after unlock, close main window and open quick panel
- **Clipboard**: no auto-clear
- **Search**: filter entries by title using `LIKE %query%` (reuse existing `searchEntries` in `VaultManager`, filter client-side by title)

## Architecture

```
┌─────────────────────────────────────────────┐
│                 Main Process                │
│                                             │
│  globalShortcut.register('Ctrl+Shift+Space')│
│         ↓                                   │
│  quick-panel.ts (window management)         │
│         ↓                                   │
│  fill.ts (clipboard + nut-js fallback)      │
├─────────────────────────────────────────────┤
│              Quick Panel Window             │
│  React: search input + entry list           │
│  IPC → main: entryList / entrySearch        │
│  IPC → main: fillPassword / fillUsername    │
└─────────────────────────────────────────────┘
```

## New Modules

### `src/main/quick-panel.ts`

Manages the quick panel BrowserWindow lifecycle:

- Create a frameless, transparent, always-on-top BrowserWindow (400×500px)
- `skipTaskbar: true`, `show: false` initially
- Centered on screen
- Toggle show/hide on hotkey press
- Auto-hide on blur (reuse window instance, don't destroy)
- Load renderer route `/quick-panel`

Window config:
```ts
{
  width: 400,
  height: 500,
  frame: false,
  transparent: true,
  alwaysOnTop: true,
  skipTaskbar: true,
  resizable: false,
  show: false,
  webPreferences: { preload, contextIsolation: true, nodeIntegration: false }
}
```

### `src/main/fill.ts`

Encapsulates the fill-to-active-app logic:

1. Hide quick panel window
2. Wait ~100ms for target app to regain focus
3. Write text to clipboard via `clipboard.writeText()`
4. Simulate `Ctrl+V` via `nut-js` `keyboard.press(Key.LeftControl, Key.V)`
5. If `nut-js` fails → fallback to `keyboard.type(text)` character by character
6. Return success/failure status to renderer

Special character handling for `keyboard.type()` fallback:
- Characters requiring Shift (e.g., `@`, `!`, `#`) must be mapped to correct key combos
- Use a lookup table for common special characters

### `src/renderer/pages/QuickPanel.tsx`

React UI for the quick panel:

- Search input at top, auto-focused on mount
- Entry list below, sorted by title
- Each row: `[Title]  [👤] [🔑]`
  - Click row or press Enter → fill password (default)
  - Click 👤 icon → fill username
- Keyboard navigation: Up/Down arrows, Enter to confirm
- Empty state: "No matching entries" placeholder
- Real-time filtering as user types (fetch all entries via `entryList`, filter client-side by title match)

## Changes to Existing Modules

### `src/main/index.ts`

- Register `globalShortcut.register('Ctrl+Shift+Space', togglePanel)`
- Import and initialize `QuickPanelManager`
- Handle vault-locked state: show unlock window before opening panel

### `src/main/ipc.ts`

Add new IPC handlers:
- `IPC.QUICKPANEL_FILL_PASSWORD` — fill password for entry id
- `IPC.QUICKPANEL_FILL_USERNAME` — fill username for entry id

### `src/shared/types.ts`

Add IPC channels:
```ts
QUICKPANEL_FILL_PASSWORD: 'quickpanel:fillPassword'
QUICKPANEL_FILL_USERNAME: 'quickpanel:fillUsername'
```

Extend `PasswordManagerAPI`:
```ts
quickPanelFillPassword(id: string): Promise<void>
quickPanelFillUsername(id: string): Promise<void>
```

### `src/preload/index.ts`

Expose new API methods via contextBridge.

## Fill Flow

```
User selects entry
    ↓
IPC to main (fillPassword or fillUsername)
    ↓
Hide quick panel window
    ↓
Wait ~100ms
    ↓
clipboard.writeText(text)
    ↓
nut-js: keyboard.press(Key.LeftControl, Key.V)
    ↓
[on failure] nut-js: keyboard.type(text) fallback
    ↓
IPC response to renderer (success/failure)
```

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Vault locked on hotkey | Show main window (Unlock page), auto-open panel after unlock |
| Vault not initialized | Ignore hotkey, no window |
| `nut-js` load failure | Clipboard-only fill, log warning |
| Panel open + hotkey again | Toggle: hide panel |
| No search results | Show "No matching entries" placeholder |
| Panel loses focus | Auto-hide (preserve window instance) |
| Target app changed during fill | Paste goes to current focus (OS limitation) |

## Dependencies

- `@nut-tree/nut-js` — cross-platform keyboard simulation and clipboard control
- `electron` built-in `globalShortcut` — global hotkey registration
- `electron` built-in `clipboard` — clipboard read/write

## Testing

- Verify `Ctrl+Shift+Space` opens quick panel from any application
- Verify password fill works via clipboard paste
- Verify username fill works via icon click
- Verify `nut-js` keyboard fallback works when clipboard paste fails
- Verify vault-locked flow shows unlock then opens panel
- Verify panel toggle (open/close on repeated hotkey)
- Verify search filtering works correctly
- Verify keyboard navigation (arrows + Enter)
