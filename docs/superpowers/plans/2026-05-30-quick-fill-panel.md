# Quick Fill Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a global hotkey (`Ctrl+Shift+Space`) that opens a Spotlight-style quick panel for searching entries and filling passwords/usernames into the active application.

**Architecture:** Main process manages a frameless always-on-top BrowserWindow for the quick panel. Fill logic uses Electron clipboard + `@nut-tree/nut-js` for keyboard simulation with fallback. React renderer provides search and entry selection UI.

**Tech Stack:** Electron, React, TypeScript, `@nut-tree/nut-js`, Tailwind CSS

---

## File Structure

| File | Action | Purpose |
|------|--------|---------|
| `src/shared/types.ts` | Modify | Add IPC channels and API methods for quick panel fill |
| `src/preload/index.ts` | Modify | Expose new fill API methods via contextBridge |
| `src/main/fill.ts` | Create | Fill logic: clipboard write → Ctrl+V → keyboard.type fallback |
| `src/main/quick-panel.ts` | Create | QuickPanel BrowserWindow lifecycle management |
| `src/main/ipc.ts` | Modify | Register fill IPC handlers |
| `src/main/index.ts` | Modify | Register global shortcut, initialize QuickPanelManager |
| `src/renderer/pages/QuickPanel.tsx` | Create | Quick panel UI: search + entry list + keyboard nav |
| `src/renderer/App.tsx` | Modify | Add `/quick-panel` route |
| `src/renderer/index.css` | Modify | Add quick panel styles |

---

### Task 1: Install @nut-tree/nut-js

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Install dependency**

```bash
cd C:\Users\ok\Desktop\code\electron\password-manager
pnpm add @nut-tree/nut-js
```

- [ ] **Step 2: Verify installation**

```bash
pnpm list @nut-tree/nut-js
```

Expected: `@nut-tree/nut-js` listed with version.

- [ ] **Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "deps: add @nut-tree/nut-js for keyboard simulation"
```

---

### Task 2: Add IPC channels and types

**Files:**
- Modify: `src/shared/types.ts`

- [ ] **Step 1: Add IPC channels**

In `src/shared/types.ts`, add to the `IPC` object:

```ts
QUICKPANEL_FILL_PASSWORD: 'quickpanel:fillPassword',
QUICKPANEL_FILL_USERNAME: 'quickpanel:fillUsername'
```

- [ ] **Step 2: Extend PasswordManagerAPI interface**

Add to the `PasswordManagerAPI` interface in `src/shared/types.ts`:

```ts
quickPanelFillPassword(id: string): Promise<{ success: boolean; method: string }>
quickPanelFillUsername(id: string): Promise<{ success: boolean; method: string }>
```

- [ ] **Step 3: Commit**

```bash
git add src/shared/types.ts
git commit -m "feat: add quick panel IPC channels and API types"
```

---

### Task 3: Update preload bridge

**Files:**
- Modify: `src/preload/index.ts`

- [ ] **Step 1: Add IPC channel constants**

In `src/preload/index.ts`, add to the `IPC` constant object:

```ts
QUICKPANEL_FILL_PASSWORD: 'quickpanel:fillPassword',
QUICKPANEL_FILL_USERNAME: 'quickpanel:fillUsername'
```

- [ ] **Step 2: Expose new API methods**

Add to the `contextBridge.exposeInMainWorld` object in `src/preload/index.ts`:

```ts
quickPanelFillPassword: (id: string) =>
  ipcRenderer.invoke(IPC.QUICKPANEL_FILL_PASSWORD, id),
quickPanelFillUsername: (id: string) =>
  ipcRenderer.invoke(IPC.QUICKPANEL_FILL_USERNAME, id)
```

- [ ] **Step 3: Commit**

```bash
git add src/preload/index.ts
git commit -m "feat: expose quick panel fill API in preload bridge"
```

---

### Task 4: Create fill module

**Files:**
- Create: `src/main/fill.ts`

- [ ] **Step 1: Create fill.ts with clipboard + nut-js logic**

Create `src/main/fill.ts`:

```ts
import { clipboard } from 'electron'

let keyboard: any = null
let Key: any = null

async function getKeyboard() {
  if (keyboard) return { keyboard, Key }
  try {
    const nut = await import('@nut-tree/nut-js')
    keyboard = nut.keyboard
    Key = nut.Key
    return { keyboard, Key }
  } catch (err) {
    console.error('Failed to load @nut-tree/nut-js:', err)
    return null
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function fillText(text: string): Promise<{ success: boolean; method: string }> {
  // Write to clipboard
  clipboard.writeText(text)

  // Try nut-js Ctrl+V
  const nut = await getKeyboard()
  if (nut) {
    try {
      await delay(100)
      await nut.keyboard.press(nut.Key.LeftControl, nut.Key.V)
      return { success: true, method: 'clipboard' }
    } catch (err) {
      console.warn('nut-js Ctrl+V failed, falling back to keyboard.type:', err)
      try {
        await delay(50)
        await nut.keyboard.type(text)
        return { success: true, method: 'keyboard' }
      } catch (err2) {
        console.error('nut-js keyboard.type failed:', err2)
        return { success: true, method: 'clipboard-only' }
      }
    }
  }

  // nut-js unavailable — clipboard only
  console.warn('nut-js unavailable, using clipboard-only fill')
  return { success: true, method: 'clipboard-only' }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/main/fill.ts
git commit -m "feat: add fill module with clipboard + nut-js keyboard simulation"
```

---

### Task 5: Create quick panel window manager

**Files:**
- Create: `src/main/quick-panel.ts`

- [ ] **Step 1: Create QuickPanelManager class**

Create `src/main/quick-panel.ts`:

```ts
import { BrowserWindow, screen } from 'electron'
import { join } from 'path'

export class QuickPanelManager {
  private window: BrowserWindow | null = null
  private preloadPath: string
  private rendererUrl: string | undefined

  constructor(preloadPath: string, rendererUrl?: string) {
    this.preloadPath = preloadPath
    this.rendererUrl = rendererUrl
  }

  private createWindow(): BrowserWindow {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize
    const winWidth = 400
    const winHeight = 500

    const win = new BrowserWindow({
      width: winWidth,
      height: winHeight,
      x: Math.round((width - winWidth) / 2),
      y: Math.round((height - winHeight) / 2),
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      show: false,
      webPreferences: {
        preload: this.preloadPath,
        contextIsolation: true,
        nodeIntegration: false
      }
    })

    win.on('blur', () => {
      win.hide()
    })

    if (this.rendererUrl) {
      win.loadURL(`${this.rendererUrl}#/quick-panel`)
    } else {
      win.loadFile(join(__dirname, '../renderer/index.html'), {
        hash: '/quick-panel'
      })
    }

    return win
  }

  toggle(): void {
    if (this.window && this.window.isVisible()) {
      this.window.hide()
    } else {
      this.show()
    }
  }

  show(): void {
    if (!this.window) {
      this.window = this.createWindow()
    }
    this.window.show()
    this.window.focus()
  }

  hide(): void {
    if (this.window) {
      this.window.hide()
    }
  }

  isVisible(): boolean {
    return this.window?.isVisible() ?? false
  }

  getWindow(): BrowserWindow | null {
    return this.window
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/main/quick-panel.ts
git commit -m "feat: add QuickPanelManager for frameless quick panel window"
```

---

### Task 6: Add fill IPC handlers

**Files:**
- Modify: `src/main/ipc.ts`

- [ ] **Step 1: Register fill handlers**

In `src/main/ipc.ts`, add imports and handlers:

```ts
import { fillText } from './fill'
import { QuickPanelManager } from './quick-panel'
```

Add to `registerIpcHandlers` function signature to accept `quickPanel`:

```ts
export function registerIpcHandlers(vault: VaultManager, quickPanel: QuickPanelManager): void {
```

Add the new handlers at the end of the function body:

```ts
ipcMain.handle(IPC.QUICKPANEL_FILL_PASSWORD, async (_event, id: string) => {
  const entry = await vault.getEntry(id)
  if (!entry) throw new Error('Entry not found')
  quickPanel.hide()
  return fillText(entry.password)
})

ipcMain.handle(IPC.QUICKPANEL_FILL_USERNAME, async (_event, id: string) => {
  const entry = await vault.getEntry(id)
  if (!entry) throw new Error('Entry not found')
  quickPanel.hide()
  return fillText(entry.username)
})
```

- [ ] **Step 2: Commit**

```bash
git add src/main/ipc.ts
git commit -m "feat: add fill IPC handlers for quick panel"
```

---

### Task 7: Wire up in main process

**Files:**
- Modify: `src/main/index.ts`

- [ ] **Step 1: Import QuickPanelManager and register global shortcut**

In `src/main/index.ts`, add imports:

```ts
import { globalShortcut } from 'electron'
import { QuickPanelManager } from './quick-panel'
```

Add a `quickPanel` variable after the existing `let` declarations:

```ts
let quickPanel: QuickPanelManager
```

In `app.whenReady()`, after `registerIpcHandlers(vault)`, initialize QuickPanelManager and register the shortcut:

```ts
const preloadPath = join(__dirname, '../preload/index.js')
quickPanel = new QuickPanelManager(preloadPath, process.env.ELECTRON_RENDERER_URL)
registerIpcHandlers(vault, quickPanel)

globalShortcut.register('CommandOrControl+Shift+Space', () => {
  const status = vault.getStatus()
  if (!status.initialized) return

  if (!status.unlocked) {
    // Show main window on unlock page, then open quick panel after unlock
    const wins = BrowserWindow.getAllWindows()
    if (wins.length > 0) {
      wins[0].show()
      wins[0].focus()
    }
    return
  }

  quickPanel.toggle()
})
```

- [ ] **Step 2: Add cleanup on app quit**

In the `window-all-closed` handler, before `app.quit()`:

```ts
globalShortcut.unregisterAll()
```

- [ ] **Step 3: Commit**

```bash
git add src/main/index.ts
git commit -m "feat: register global shortcut and wire up quick panel in main process"
```

---

### Task 8: Create QuickPanel React page

**Files:**
- Create: `src/renderer/pages/QuickPanel.tsx`

- [ ] **Step 1: Create QuickPanel component**

Create `src/renderer/pages/QuickPanel.tsx`:

```tsx
import { useState, useEffect, useRef, useCallback } from 'react'
import type { VaultEntry } from '../../shared/types'

export default function QuickPanel() {
  const [entries, setEntries] = useState<VaultEntry[]>([])
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.api.entryList().then(setEntries).catch(console.error)
    inputRef.current?.focus()
  }, [])

  const filtered = entries.filter(e =>
    e.title.toLowerCase().includes(query.toLowerCase())
  )

  const fillPassword = useCallback(async (id: string) => {
    await window.api.quickPanelFillPassword(id)
  }, [])

  const fillUsername = useCallback(async (id: string) => {
    await window.api.quickPanelFillUsername(id)
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(i => Math.min(i + 1, filtered.length - 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(i => Math.max(i - 1, 0))
        break
      case 'Enter':
        e.preventDefault()
        if (filtered[selectedIndex]) {
          fillPassword(filtered[selectedIndex].id)
        }
        break
      case 'Escape':
        e.preventDefault()
        // Blur triggers hide via the main process
        window.blur()
        break
    }
  }, [filtered, selectedIndex, fillPassword])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.children[selectedIndex] as HTMLElement
      selected?.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex])

  return (
    <div className="quick-panel">
      <input
        ref={inputRef}
        type="text"
        className="quick-panel-search"
        placeholder="Search entries..."
        value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
      />
      <div className="quick-panel-list" ref={listRef}>
        {filtered.length === 0 ? (
          <div className="quick-panel-empty">No matching entries</div>
        ) : (
          filtered.map((entry, index) => (
            <div
              key={entry.id}
              className={`quick-panel-item ${index === selectedIndex ? 'selected' : ''}`}
              onClick={() => fillPassword(entry.id)}
            >
              <span className="quick-panel-item-title">{entry.title}</span>
              <div className="quick-panel-item-actions">
                <button
                  className="quick-panel-icon-btn"
                  title="Fill username"
                  onClick={e => { e.stopPropagation(); fillUsername(entry.id) }}
                >
                  👤
                </button>
                <button
                  className="quick-panel-icon-btn"
                  title="Fill password"
                  onClick={e => { e.stopPropagation(); fillPassword(entry.id) }}
                >
                  🔑
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Add quick panel styles**

In `src/renderer/index.css`, append:

```css
.quick-panel {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: rgba(17, 24, 39, 0.95);
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.quick-panel-search {
  width: 100%;
  padding: 16px;
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  color: white;
  font-size: 16px;
  outline: none;
  box-sizing: border-box;
}

.quick-panel-search::placeholder {
  color: #6b7280;
}

.quick-panel-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}

.quick-panel-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  cursor: pointer;
  color: #e5e7eb;
  transition: background 0.1s;
}

.quick-panel-item:hover,
.quick-panel-item.selected {
  background: rgba(255, 255, 255, 0.08);
}

.quick-panel-item-title {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.quick-panel-item-actions {
  display: flex;
  gap: 4px;
  margin-left: 8px;
}

.quick-panel-icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: 4px;
  font-size: 14px;
  opacity: 0.6;
  transition: opacity 0.1s;
}

.quick-panel-icon-btn:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.1);
}

.quick-panel-empty {
  padding: 32px 16px;
  text-align: center;
  color: #6b7280;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/QuickPanel.tsx src/renderer/index.css
git commit -m "feat: add QuickPanel React page with search and keyboard navigation"
```

---

### Task 9: Add quick panel route to App.tsx

**Files:**
- Modify: `src/renderer/App.tsx`

- [ ] **Step 1: Import QuickPanel and add route**

In `src/renderer/App.tsx`, add import:

```ts
import QuickPanel from './pages/QuickPanel'
```

Add a new route inside the `<Routes>` block, before the other routes:

```tsx
<Route path="/quick-panel" element={<QuickPanel />} />
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/App.tsx
git commit -m "feat: add /quick-panel route to App"
```

---

### Task 10: Manual testing

- [ ] **Step 1: Run the dev server and verify**

```bash
cd C:\Users\ok\Desktop\code\electron\password-manager
pnpm dev
```

- [ ] **Step 2: Test hotkey**

With the app running and vault unlocked, press `Ctrl+Shift+Space`. Verify the quick panel appears centered on screen.

- [ ] **Step 3: Test search**

Type in the search box. Verify entries filter by title in real-time.

- [ ] **Step 4: Test password fill**

Select an entry (click or Enter). Verify the password is filled into the previously focused application.

- [ ] **Step 5: Test username fill**

Click the 👤 icon on an entry. Verify the username is filled.

- [ ] **Step 6: Test keyboard navigation**

Use Up/Down arrows to navigate, Enter to select, Escape to close.

- [ ] **Step 7: Test toggle**

Press `Ctrl+Shift+Space` again while panel is open. Verify it closes.

- [ ] **Step 8: Test vault locked flow**

Lock the vault, press `Ctrl+Shift+Space`. Verify the main window shows the Unlock page. After unlock, verify the quick panel opens.

- [ ] **Step 9: Commit any fixes**

```bash
git add -A && git commit -m "fix: address test findings for quick fill panel"
```
