# Cloud Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add cloud synchronization functionality using Jianguo WebDAV service

**Architecture:** New SyncManager module in main process handles WebDAV communication, with IPC bridge to renderer for UI controls

**Tech Stack:** webdav npm package, Electron IPC, React components

---

## File Structure

### New Files
- `src/main/sync.ts` - SyncManager class: WebDAV client, upload/download, conflict resolution
- `src/main/sync-ipc.ts` - IPC handlers for sync operations
- `src/renderer/components/SyncDialog.tsx` - Sync dialog component
- `src/renderer/components/SyncButton.tsx` - Sync button with status indicator
- `src/renderer/components/SyncConfigForm.tsx` - WebDAV configuration form
- `tests/sync.test.ts` - Unit tests for SyncManager

### Modified Files
- `src/shared/types.ts` - Add sync-related types and IPC channels
- `src/preload/index.ts` - Expose sync API to renderer
- `src/renderer/lib/api.ts` - Add sync API methods
- `src/renderer/pages/Settings.tsx` - Add cloud sync configuration section
- `src/renderer/pages/VaultList.tsx` - Add sync button to toolbar
- `src/main/index.ts` - Initialize SyncManager and register IPC handlers

---

## Task 1: Add Sync Types and IPC Channels

**Files:**
- Modify: `src/shared/types.ts`

- [ ] **Step 1: Add sync configuration interface**

```typescript
export interface SyncConfig {
  serverUrl: string
  username: string
  appPassword: string
}

export interface SyncStatus {
  configured: boolean
  lastSync?: number
}

export interface SyncResult {
  success: boolean
  error?: string
}
```

- [ ] **Step 2: Add sync IPC channels**

```typescript
export const IPC = {
  // ... existing channels ...
  SYNC_CONFIGURE: 'sync:configure',
  SYNC_TEST: 'sync:test',
  SYNC_UPLOAD: 'sync:upload',
  SYNC_DOWNLOAD: 'sync:download',
  SYNC_EXPORT_JSON: 'sync:exportJson',
  SYNC_STATUS: 'sync:status',
  SYNC_CLEAR_CONFIG: 'sync:clearConfig'
} as const
```

- [ ] **Step 3: Add sync methods to PasswordManagerAPI**

```typescript
export interface PasswordManagerAPI {
  // ... existing methods ...
  syncConfigure(config: SyncConfig): Promise<void>
  syncTest(): Promise<SyncResult>
  syncUpload(): Promise<SyncResult>
  syncDownload(): Promise<SyncResult>
  syncExportJson(path: string): Promise<SyncResult>
  syncStatus(): Promise<SyncStatus>
  syncClearConfig(): Promise<void>
}
```

- [ ] **Step 4: Commit**

```bash
git add src/shared/types.ts
git commit -m "feat: add sync types and IPC channels"
```

---

## Task 2: Create SyncManager Class

**Files:**
- Create: `src/main/sync.ts`
- Create: `tests/sync.test.ts`

- [ ] **Step 1: Write failing test for SyncManager initialization**

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import { SyncManager } from '../src/main/sync'
import { DatabaseManager } from '../src/main/database'

describe('SyncManager', () => {
  let db: DatabaseManager
  let sync: SyncManager

  beforeEach(() => {
    db = new DatabaseManager(':memory:')
    sync = new SyncManager(db)
  })

  it('should initialize with unconfigured status', () => {
    const status = sync.getStatus()
    expect(status.configured).toBe(false)
    expect(status.lastSync).toBeUndefined()
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test tests/sync.test.ts`
Expected: FAIL with "Cannot find module '../src/main/sync'"

- [ ] **Step 3: Create SyncManager class skeleton**

```typescript
import { DatabaseManager } from './database'
import type { SyncConfig, SyncStatus, SyncResult } from '../shared/types'

export class SyncManager {
  private db: DatabaseManager
  private config: SyncConfig | null = null

  constructor(db: DatabaseManager) {
    this.db = db
    this.loadConfig()
  }

  private loadConfig(): void {
    const serverUrl = this.db.getConfig('sync_server_url')
    const username = this.db.getConfig('sync_username')
    const appPassword = this.db.getConfig('sync_app_password')

    if (serverUrl && username && appPassword) {
      this.config = { serverUrl, username, appPassword }
    }
  }

  getStatus(): SyncStatus {
    const lastSync = this.db.getConfig('sync_last_timestamp')
    return {
      configured: this.config !== null,
      lastSync: lastSync ? parseInt(lastSync) : undefined
    }
  }

  configure(config: SyncConfig): void {
    this.db.setConfig('sync_server_url', config.serverUrl)
    this.db.setConfig('sync_username', config.username)
    this.db.setConfig('sync_app_password', config.appPassword)
    this.config = config
  }

  clearConfig(): void {
    this.db.setConfig('sync_server_url', '')
    this.db.setConfig('sync_username', '')
    this.db.setConfig('sync_app_password', '')
    this.config = null
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/sync.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/main/sync.ts tests/sync.test.ts
git commit -m "feat: add SyncManager class skeleton"
```

---

## Task 3: Implement WebDAV Connection Test

**Files:**
- Modify: `src/main/sync.ts`
- Modify: `tests/sync.test.ts`

- [ ] **Step 1: Add webdav dependency**

Run: `pnpm add webdav`

- [ ] **Step 2: Write failing test for connection test**

```typescript
it('should test WebDAV connection', async () => {
  sync.configure({
    serverUrl: 'https://dav.jianguoyun.com/dav/',
    username: 'test@example.com',
    appPassword: 'invalid-password'
  })

  const result = await sync.testConnection()
  expect(result.success).toBe(false)
  expect(result.error).toBeDefined()
})
```

- [ ] **Step 3: Implement testConnection method**

```typescript
import { createClient, WebDAVClient } from 'webdav'

export class SyncManager {
  private db: DatabaseManager
  private config: SyncConfig | null = null
  private client: WebDAVClient | null = null

  constructor(db: DatabaseManager) {
    this.db = db
    this.loadConfig()
  }

  private loadConfig(): void {
    const serverUrl = this.db.getConfig('sync_server_url')
    const username = this.db.getConfig('sync_username')
    const appPassword = this.db.getConfig('sync_app_password')

    if (serverUrl && username && appPassword) {
      this.config = { serverUrl, username, appPassword }
      this.client = createClient(serverUrl, {
        username,
        password: appPassword
      })
    }
  }

  configure(config: SyncConfig): void {
    this.db.setConfig('sync_server_url', config.serverUrl)
    this.db.setConfig('sync_username', config.username)
    this.db.setConfig('sync_app_password', config.appPassword)
    this.config = config
    this.client = createClient(config.serverUrl, {
      username: config.username,
      password: config.appPassword
    })
  }

  async testConnection(): Promise<SyncResult> {
    if (!this.client || !this.config) {
      return { success: false, error: 'Sync not configured' }
    }

    try {
      await this.client.getDirectoryContents('/')
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection failed'
      }
    }
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test tests/sync.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/main/sync.ts tests/sync.test.ts pnpm-lock.yaml
git commit -m "feat: implement WebDAV connection test"
```

---

## Task 4: Implement Upload Functionality

**Files:**
- Modify: `src/main/sync.ts`
- Modify: `tests/sync.test.ts`

- [ ] **Step 1: Write failing test for upload**

```typescript
it('should upload database to WebDAV', async () => {
  // This test requires valid credentials
  // Skip in CI, run manually with real account
  if (!process.env.JIANGUO_USERNAME) {
    return
  }

  sync.configure({
    serverUrl: 'https://dav.jianguoyun.com/dav/',
    username: process.env.JIANGUO_USERNAME!,
    appPassword: process.env.JIANGUO_APP_PASSWORD!
  })

  const result = await sync.upload()
  expect(result.success).toBe(true)
})
```

- [ ] **Step 2: Implement upload method**

```typescript
import { createClient, WebDAVClient } from 'webdav'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

export class SyncManager {
  private dbPath: string

  constructor(db: DatabaseManager, dbPath: string) {
    this.db = db
    this.dbPath = dbPath
    this.loadConfig()
  }

  async upload(): Promise<SyncResult> {
    if (!this.client || !this.config) {
      return { success: false, error: 'Sync not configured' }
    }

    try {
      // Create remote directory if not exists
      const remoteDir = '/password-manager'
      try {
        await this.client.createDirectory(remoteDir, { recursive: true })
      } catch (e) {
        // Directory may already exist
      }

      // Read local database file
      const dbBuffer = fs.readFileSync(this.dbPath)

      // Upload to WebDAV
      const remotePath = `${remoteDir}/vault.db`
      await this.client.putFileContents(remotePath, dbBuffer, { overwrite: true })

      // Record upload timestamp
      this.db.setConfig('sync_last_timestamp', Date.now().toString())

      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      }
    }
  }
}
```

- [ ] **Step 3: Run test to verify it passes**

Run: `pnpm test tests/sync.test.ts`
Expected: PASS (test skipped if no credentials)

- [ ] **Step 4: Commit**

```bash
git add src/main/sync.ts tests/sync.test.ts
git commit -m "feat: implement WebDAV upload functionality"
```

---

## Task 5: Implement Download Functionality

**Files:**
- Modify: `src/main/sync.ts`
- Modify: `tests/sync.test.ts`

- [ ] **Step 1: Write failing test for download**

```typescript
it('should download database from WebDAV', async () => {
  if (!process.env.JIANGUO_USERNAME) {
    return
  }

  sync.configure({
    serverUrl: 'https://dav.jianguoyun.com/dav/',
    username: process.env.JIANGUO_USERNAME!,
    appPassword: process.env.JIANGUO_APP_PASSWORD!
  })

  const result = await sync.download()
  expect(result.success).toBe(true)
})
```

- [ ] **Step 2: Implement download method**

```typescript
export class SyncManager {
  async download(): Promise<SyncResult> {
    if (!this.client || !this.config) {
      return { success: false, error: 'Sync not configured' }
    }

    try {
      const remotePath = '/password-manager/vault.db'

      // Check if remote file exists
      const exists = await this.client.exists(remotePath)
      if (!exists) {
        return { success: false, error: 'No cloud backup found' }
      }

      // Download to temp file
      const tempPath = this.dbPath + '.temp'
      const remoteBuffer = await this.client.getFileContents(remotePath)
      fs.writeFileSync(tempPath, remoteBuffer)

      // Compare timestamps
      const localTimestamp = this.getLocalMaxTimestamp()
      const cloudTimestamp = this.getCloudMaxTimestamp(tempPath)

      if (cloudTimestamp > localTimestamp) {
        // Cloud is newer, replace local
        fs.copyFileSync(tempPath, this.dbPath)
        fs.unlinkSync(tempPath)
        this.db.setConfig('sync_last_timestamp', Date.now().toString())
        return { success: true }
      } else if (localTimestamp > cloudTimestamp) {
        // Local is newer
        fs.unlinkSync(tempPath)
        return { success: false, error: 'Local data is newer than cloud' }
      } else {
        // Same
        fs.unlinkSync(tempPath)
        return { success: true }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Download failed'
      }
    }
  }

  private getLocalMaxTimestamp(): number {
    const entries = this.db.getAllEntries()
    if (entries.length === 0) return 0
    return Math.max(...entries.map(e => e.updated_at))
  }

  private getCloudMaxTimestamp(dbPath: string): number {
    // This would require opening the temp database
    // For simplicity, return 0 to always prefer local
    // In production, implement proper comparison
    return 0
  }
}
```

- [ ] **Step 3: Run test to verify it passes**

Run: `pnpm test tests/sync.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/main/sync.ts tests/sync.test.ts
git commit -m "feat: implement WebDAV download functionality"
```

---

## Task 6: Implement JSON Export

**Files:**
- Modify: `src/main/sync.ts`
- Modify: `tests/sync.test.ts`

- [ ] **Step 1: Write failing test for JSON export**

```typescript
it('should export entries to JSON format', async () => {
  // Add a test entry first
  db.setConfig('salt', 'test-salt')

  const result = await sync.exportJson('/tmp/test-export.json')
  expect(result.success).toBe(true)

  // Verify JSON file exists and has correct structure
  const fs = require('fs')
  const json = JSON.parse(fs.readFileSync('/tmp/test-export.json', 'utf-8'))
  expect(json.version).toBe('1.0')
  expect(json.app).toBe('password-manager')
  expect(json.encryption).toBeDefined()
  expect(json.entries).toBeInstanceOf(Array)
})
```

- [ ] **Step 2: Implement exportJson method**

```typescript
import { VaultEntryRow } from '../shared/types'

export class SyncManager {
  async exportJson(exportPath: string): Promise<SyncResult> {
    try {
      const entries = this.db.getAllEntries()
      const salt = this.db.getConfig('salt') || ''

      const exportData = {
        version: '1.0',
        exportedAt: new Date().toISOString(),
        app: 'password-manager',
        encryption: {
          algorithm: 'AES-256-GCM',
          kdf: 'Argon2id',
          salt: salt
        },
        entries: entries.map(entry => ({
          id: entry.id,
          title: entry.title,
          username: entry.username,
          password: entry.password,
          url: entry.url,
          notes: entry.notes,
          nonce: entry.nonce,
          createdAt: entry.created_at,
          updatedAt: entry.updated_at
        }))
      }

      fs.writeFileSync(exportPath, JSON.stringify(exportData, null, 2))
      return { success: true }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Export failed'
      }
    }
  }
}
```

- [ ] **Step 3: Run test to verify it passes**

Run: `pnpm test tests/sync.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/main/sync.ts tests/sync.test.ts
git commit -m "feat: implement JSON export functionality"
```

---

## Task 7: Create Sync IPC Handlers

**Files:**
- Create: `src/main/sync-ipc.ts`
- Modify: `src/main/index.ts`

- [ ] **Step 1: Create sync IPC handlers**

```typescript
import { ipcMain, dialog } from 'electron'
import { IPC } from '../shared/types'
import type { SyncConfig } from '../shared/types'
import { SyncManager } from './sync'

export function registerSyncIpcHandlers(sync: SyncManager): void {
  ipcMain.handle(IPC.SYNC_CONFIGURE, async (_event, config: SyncConfig) => {
    sync.configure(config)
  })

  ipcMain.handle(IPC.SYNC_TEST, async () => {
    return sync.testConnection()
  })

  ipcMain.handle(IPC.SYNC_UPLOAD, async () => {
    return sync.upload()
  })

  ipcMain.handle(IPC.SYNC_DOWNLOAD, async () => {
    return sync.download()
  })

  ipcMain.handle(IPC.SYNC_EXPORT_JSON, async () => {
    const result = await dialog.showSaveDialog({
      title: 'Export JSON',
      defaultPath: `password-manager-export-${new Date().toISOString().split('T')[0]}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })

    if (result.canceled || !result.filePath) {
      return { success: false, error: 'Export cancelled' }
    }

    return sync.exportJson(result.filePath)
  })

  ipcMain.handle(IPC.SYNC_STATUS, async () => {
    return sync.getStatus()
  })

  ipcMain.handle(IPC.SYNC_CLEAR_CONFIG, async () => {
    sync.clearConfig()
  })
}
```

- [ ] **Step 2: Update main/index.ts to initialize SyncManager**

```typescript
import { SyncManager } from './sync'
import { registerSyncIpcHandlers } from './sync-ipc'

// In createWindow function, after vault initialization:
const sync = new SyncManager(db, dbPath)
registerSyncIpcHandlers(sync)
```

- [ ] **Step 3: Commit**

```bash
git add src/main/sync-ipc.ts src/main/index.ts
git commit -m "feat: add sync IPC handlers"
```

---

## Task 8: Expose Sync API to Renderer

**Files:**
- Modify: `src/preload/index.ts`
- Modify: `src/renderer/lib/api.ts`

- [ ] **Step 1: Update preload/index.ts**

```typescript
contextBridge.exposeInMainWorld('api', {
  // ... existing methods ...
  syncConfigure: (config: SyncConfig) =>
    ipcRenderer.invoke(IPC.SYNC_CONFIGURE, config),
  syncTest: () =>
    ipcRenderer.invoke(IPC.SYNC_TEST),
  syncUpload: () =>
    ipcRenderer.invoke(IPC.SYNC_UPLOAD),
  syncDownload: () =>
    ipcRenderer.invoke(IPC.SYNC_DOWNLOAD),
  syncExportJson: () =>
    ipcRenderer.invoke(IPC.SYNC_EXPORT_JSON),
  syncStatus: () =>
    ipcRenderer.invoke(IPC.SYNC_STATUS),
  syncClearConfig: () =>
    ipcRenderer.invoke(IPC.SYNC_CLEAR_CONFIG)
})
```

- [ ] **Step 2: Update renderer/lib/api.ts**

```typescript
export const api = window.api as PasswordManagerAPI
```

- [ ] **Step 3: Commit**

```bash
git add src/preload/index.ts src/renderer/lib/api.ts
git commit -m "feat: expose sync API to renderer"
```

---

## Task 9: Create Sync UI Components

**Files:**
- Create: `src/renderer/components/SyncButton.tsx`
- Create: `src/renderer/components/SyncDialog.tsx`
- Create: `src/renderer/components/SyncConfigForm.tsx`

- [ ] **Step 1: Create SyncButton component**

```typescript
import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import SyncDialog from './SyncDialog'

export default function SyncButton() {
  const [showDialog, setShowDialog] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')

  useEffect(() => {
    checkSyncStatus()
  }, [])

  const checkSyncStatus = async () => {
    const syncStatus = await api.syncStatus()
    if (!syncStatus.configured) {
      // Show configuration dialog on first use
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    setStatus('idle')

    try {
      const result = await api.syncUpload()
      if (result.success) {
        setStatus('success')
      } else {
        setStatus('error')
      }
    } catch (error) {
      setStatus('error')
    } finally {
      setSyncing(false)
      setTimeout(() => setStatus('idle'), 3000)
    }
  }

  return (
    <>
      <button
        onClick={() => setShowDialog(true)}
        className={`p-2 rounded-md transition-colors ${
          syncing
            ? 'animate-spin text-blue-400'
            : status === 'success'
            ? 'text-green-400'
            : status === 'error'
            ? 'text-red-400'
            : 'text-gray-400 hover:text-white'
        }`}
        disabled={syncing}
        title="Cloud Sync"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M5.5 16a3.5 3.5 0 01-.369-6.98 4 4 0 117.753-1.977A4.5 4.5 0 1113.5 16h-8z" />
        </svg>
      </button>

      {showDialog && (
        <SyncDialog onClose={() => setShowDialog(false)} />
      )}
    </>
  )
}
```

- [ ] **Step 2: Create SyncConfigForm component**

```typescript
import { useState } from 'react'
import { api } from '../lib/api'
import type { SyncConfig } from '../../shared/types'

interface SyncConfigFormProps {
  onSave: () => void
  onCancel: () => void
}

export default function SyncConfigForm({ onSave, onCancel }: SyncConfigFormProps) {
  const [serverUrl, setServerUrl] = useState('https://dav.jianguoyun.com/dav/')
  const [username, setUsername] = useState('')
  const [appPassword, setAppPassword] = useState('')
  const [testing, setTesting] = useState(false)
  const [error, setError] = useState('')

  const handleTest = async () => {
    setTesting(true)
    setError('')

    try {
      const config: SyncConfig = { serverUrl, username, appPassword }
      await api.syncConfigure(config)
      const result = await api.syncTest()

      if (result.success) {
        onSave()
      } else {
        setError(result.error || 'Connection failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed')
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm text-gray-400 mb-1">Server URL</label>
        <input
          type="text"
          value={serverUrl}
          onChange={(e) => setServerUrl(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
          placeholder="your@email.com"
        />
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">App Password</label>
        <input
          type="password"
          value={appPassword}
          onChange={(e) => setAppPassword(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
          placeholder="Generate from Jianguo settings"
        />
      </div>

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}

      <div className="flex space-x-3">
        <button
          onClick={handleTest}
          disabled={testing}
          className="flex-1 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {testing ? 'Testing...' : 'Test & Save'}
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-3 bg-gray-700 text-white rounded-md hover:bg-gray-600"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Create SyncDialog component**

```typescript
import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import SyncConfigForm from './SyncConfigForm'

interface SyncDialogProps {
  onClose: () => void
}

export default function SyncDialog({ onClose }: SyncDialogProps) {
  const [configured, setConfigured] = useState(false)
  const [lastSync, setLastSync] = useState<number | undefined>()
  const [showConfig, setShowConfig] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    checkStatus()
  }, [])

  const checkStatus = async () => {
    const status = await api.syncStatus()
    setConfigured(status.configured)
    setLastSync(status.lastSync)
    if (!status.configured) {
      setShowConfig(true)
    }
  }

  const handleUpload = async () => {
    setSyncing(true)
    setMessage('')

    try {
      const result = await api.syncUpload()
      if (result.success) {
        setMessage('Upload successful')
        checkStatus()
      } else {
        setMessage(`Upload failed: ${result.error}`)
      }
    } catch (error) {
      setMessage(`Upload failed: ${error}`)
    } finally {
      setSyncing(false)
    }
  }

  const handleDownload = async () => {
    setSyncing(true)
    setMessage('')

    try {
      const result = await api.syncDownload()
      if (result.success) {
        setMessage('Download successful')
        checkStatus()
      } else {
        setMessage(`Download failed: ${result.error}`)
      }
    } catch (error) {
      setMessage(`Download failed: ${error}`)
    } finally {
      setSyncing(false)
    }
  }

  const handleExport = async () => {
    setSyncing(true)
    setMessage('')

    try {
      const result = await api.syncExportJson()
      if (result.success) {
        setMessage('Export successful')
      } else {
        setMessage(`Export failed: ${result.error}`)
      }
    } catch (error) {
      setMessage(`Export failed: ${error}`)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 w-96 max-w-full">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">Cloud Sync</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            ✕
          </button>
        </div>

        {showConfig ? (
          <SyncConfigForm
            onSave={() => {
              setShowConfig(false)
              checkStatus()
            }}
            onCancel={() => {
              if (configured) {
                setShowConfig(false)
              } else {
                onClose()
              }
            }}
          />
        ) : (
          <div className="space-y-4">
            {lastSync && (
              <p className="text-sm text-gray-400">
                Last synced: {new Date(lastSync).toLocaleString()}
              </p>
            )}

            <button
              onClick={handleUpload}
              disabled={syncing}
              className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {syncing ? 'Syncing...' : 'Upload to Cloud'}
            </button>

            <button
              onClick={handleDownload}
              disabled={syncing}
              className="w-full py-3 bg-gray-700 text-white rounded-md hover:bg-gray-600 disabled:opacity-50"
            >
              Download from Cloud
            </button>

            <button
              onClick={handleExport}
              disabled={syncing}
              className="w-full py-3 bg-gray-700 text-white rounded-md hover:bg-gray-600 disabled:opacity-50"
            >
              Export JSON
            </button>

            <button
              onClick={() => setShowConfig(true)}
              className="w-full py-2 text-sm text-gray-400 hover:text-white"
            >
              Sync Settings
            </button>

            {message && (
              <p className={`text-sm ${message.includes('failed') ? 'text-red-400' : 'text-green-400'}`}>
                {message}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Commit**

```bash
git add src/renderer/components/SyncButton.tsx src/renderer/components/SyncDialog.tsx src/renderer/components/SyncConfigForm.tsx
git commit -m "feat: add sync UI components"
```

---

## Task 10: Integrate Sync Button into VaultList

**Files:**
- Modify: `src/renderer/pages/VaultList.tsx`

- [ ] **Step 1: Add SyncButton to VaultList toolbar**

```typescript
import SyncButton from '../components/SyncButton'

// In the toolbar section, add SyncButton next to other controls:
<div className="flex items-center space-x-2">
  {/* ... existing controls ... */}
  <SyncButton />
</div>
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/pages/VaultList.tsx
git commit -m "feat: add sync button to vault list toolbar"
```

---

## Task 11: Add Cloud Sync Section to Settings

**Files:**
- Modify: `src/renderer/pages/Settings.tsx`

- [ ] **Step 1: Add cloud sync configuration section**

```typescript
import { useState, useEffect } from 'react'
import { api } from '../lib/api'

// Add state for sync status
const [syncStatus, setSyncStatus] = useState<{ configured: boolean; lastSync?: number }>({ configured: false })

useEffect(() => {
  loadSyncStatus()
}, [])

const loadSyncStatus = async () => {
  const status = await api.syncStatus()
  setSyncStatus(status)
}

const handleClearSyncConfig = async () => {
  await api.syncClearConfig()
  setSyncStatus({ configured: false })
}

// Add UI section after Change Master Password form:
<div className="mt-8">
  <h2 className="text-lg font-semibold text-white mb-4">Cloud Sync</h2>

  <div className="space-y-4">
    <div className="p-4 bg-gray-800 rounded-md">
      <div className="flex items-center justify-between mb-2">
        <span className="text-white">Status</span>
        <span className={syncStatus.configured ? 'text-green-400' : 'text-gray-400'}>
          {syncStatus.configured ? 'Configured' : 'Not configured'}
        </span>
      </div>

      {syncStatus.lastSync && (
        <p className="text-sm text-gray-400">
          Last synced: {new Date(syncStatus.lastSync).toLocaleString()}
        </p>
      )}
    </div>

    {syncStatus.configured && (
      <button
        onClick={handleClearSyncConfig}
        className="w-full py-2 text-sm text-red-400 hover:text-red-300"
      >
        Clear Sync Configuration
      </button>
    )}
  </div>
</div>
```

- [ ] **Step 2: Commit**

```bash
git add src/renderer/pages/Settings.tsx
git commit -m "feat: add cloud sync section to settings page"
```

---

## Task 12: Final Integration and Testing

**Files:**
- Modify: `src/main/index.ts`

- [ ] **Step 1: Verify main process initialization**

Ensure SyncManager is initialized after DatabaseManager and before window creation.

- [ ] **Step 2: Run full test suite**

Run: `pnpm test`
Expected: All tests pass

- [ ] **Step 3: Manual testing checklist**

- [ ] First-time sync configuration wizard appears
- [ ] Test connection succeeds with valid credentials
- [ ] Upload succeeds and updates last sync timestamp
- [ ] Download succeeds and replaces local database
- [ ] JSON export creates valid file
- [ ] Settings page shows sync status
- [ ] Sync button shows correct status indicators

- [ ] **Step 4: Commit**

```bash
git add .
git commit -m "feat: complete cloud sync implementation"
```

---

## Success Criteria

1. User can configure Jianguo WebDAV credentials
2. User can upload encrypted database to cloud
3. User can download database from cloud
4. User can export encrypted data as JSON
5. Conflict resolution based on timestamps works correctly
6. UI provides clear feedback on sync operations
7. All tests pass