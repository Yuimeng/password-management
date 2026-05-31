# Password Manager MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first Electron password manager with AES-256-GCM encryption, Argon2id key derivation, and a Chrome extension for browser autofill.

**Architecture:** Electron app with three processes (main/renderer/preload). Main process owns SQLite and encryption. Renderer is React UI communicating via IPC. Chrome extension communicates via Native Messaging.

**Tech Stack:** Electron, React 18, Tailwind CSS, shadcn/ui, better-sqlite3, argon2, electron-vite, TypeScript, Chrome Manifest V3

---

## File Map

| File | Responsibility |
|------|---------------|
| `src/shared/types.ts` | Shared TypeScript types and IPC channel constants |
| `src/main/crypto.ts` | Argon2id key derivation, AES-256-GCM encrypt/decrypt |
| `src/main/database.ts` | SQLite connection, schema init, CRUD operations |
| `src/main/vault.ts` | Business logic: unlock/lock, entry management, search |
| `src/main/ipc.ts` | Register all IPC handlers |
| `src/main/index.ts` | Electron app entry point, window creation |
| `src/preload/index.ts` | Context bridge exposing IPC API to renderer |
| `src/renderer/App.tsx` | Root component with routing |
| `src/renderer/pages/Unlock.tsx` | Master password entry / first-time setup |
| `src/renderer/pages/VaultList.tsx` | Search + entry list |
| `src/renderer/pages/EntryDetail.tsx` | View/edit single entry |
| `src/renderer/pages/Settings.tsx` | Change master password |
| `src/renderer/lib/api.ts` | Typed wrapper around preload IPC calls |
| `extension/manifest.json` | Chrome extension manifest |
| `extension/background.js` | Service worker, native messaging bridge |
| `extension/content.js` | Login form detection and autofill |
| `extension/popup/popup.html` | Popup UI |
| `extension/popup/popup.js` | Popup logic |
| `tests/main/crypto.test.ts` | Crypto module tests |
| `tests/main/database.test.ts` | Database module tests |
| `tests/main/vault.test.ts` | Vault business logic tests |

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `electron.vite.config.ts`, `.gitignore`
- Create: `src/main/index.ts` (stub), `src/renderer/index.html`, `src/renderer/main.tsx` (stub), `src/preload/index.ts` (stub)

- [ ] **Step 1: Initialize npm project**

```bash
cd C:/Users/ok/Desktop/code/electron/password-manager
npm init -y
```

- [ ] **Step 2: Install core dependencies**

```bash
npm install electron better-sqlite3 argon2 react react-dom react-router-dom
npm install -D typescript electron-vite @types/react @types/react-dom @types/better-sqlite3 vite
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "outDir": "./dist",
    "rootDir": "./src",
    "baseUrl": ".",
    "paths": {
      "@shared/*": ["src/shared/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create electron.vite.config.ts**

```typescript
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/main/index.ts') }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/preload/index.ts') }
      }
    }
  },
  renderer: {
    plugins: [react()],
    root: resolve(__dirname, 'src/renderer'),
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/renderer/index.html') }
      }
    }
  }
})
```

- [ ] **Step 5: Create .gitignore**

```
node_modules/
dist/
out/
*.db
```

- [ ] **Step 6: Create src/main/index.ts (minimal stub)**

```typescript
import { app, BrowserWindow } from 'electron'
import { join } from 'path'

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(createWindow)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
```

- [ ] **Step 7: Create src/renderer/index.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Password Manager</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="./main.tsx"></script>
</body>
</html>
```

- [ ] **Step 8: Create src/renderer/main.tsx (minimal)**

```tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

- [ ] **Step 9: Create src/renderer/App.tsx (placeholder)**

```tsx
export default function App() {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
      <h1 className="text-2xl font-bold">Password Manager</h1>
    </div>
  )
}
```

- [ ] **Step 10: Create src/preload/index.ts (stub)**

```typescript
import { contextBridge } from 'electron'

contextBridge.exposeInMainWorld('api', {
  // IPC methods will be added in Task 6
})
```

- [ ] **Step 11: Create src/renderer/index.css (Tailwind placeholder)**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
```

- [ ] **Step 12: Add scripts to package.json**

Read the current `package.json`, then update the `scripts` field:

```json
{
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "preview": "electron-vite preview"
  }
}
```

- [ ] **Step 13: Verify dev server starts**

```bash
npm run dev
```

Expected: Electron window opens showing "Password Manager" text. Close the window and Ctrl+C the process.

- [ ] **Step 14: Initialize git and commit**

```bash
git init
git add -A
git commit -m "chore: scaffold electron-vite project with React"
```

---

### Task 2: Shared Types

**Files:**
- Create: `src/shared/types.ts`

- [ ] **Step 1: Create shared types**

```typescript
// === Data Types ===

export interface VaultEntry {
  id: string
  title: string
  username: string    // decrypted
  password: string    // decrypted
  url: string | null
  notes: string | null
  createdAt: number
  updatedAt: number
}

export interface VaultEntryInput {
  title: string
  username: string
  password: string
  url?: string
  notes?: string
}

// === Database row types (pre-decryption) ===

export interface VaultEntryRow {
  id: string
  title: string
  username: string    // encrypted Base64
  password: string    // encrypted Base64
  url: string | null
  notes: string | null
  nonce: string       // Base64
  created_at: number
  updated_at: number
}

// === IPC Channel Names ===

export const IPC = {
  VAULT_CREATE: 'vault:create',
  VAULT_UNLOCK: 'vault:unlock',
  VAULT_LOCK: 'vault:lock',
  VAULT_STATUS: 'vault:status',
  ENTRY_LIST: 'entry:list',
  ENTRY_GET: 'entry:get',
  ENTRY_CREATE: 'entry:create',
  ENTRY_UPDATE: 'entry:update',
  ENTRY_DELETE: 'entry:delete',
  ENTRY_SEARCH: 'entry:search',
  SETTINGS_CHANGE_PASSWORD: 'settings:changeMasterPassword'
} as const

// === API Interface (exposed via preload) ===

export interface PasswordManagerAPI {
  vaultCreate(masterPassword: string): Promise<void>
  vaultUnlock(masterPassword: string): Promise<boolean>
  vaultLock(): Promise<void>
  vaultStatus(): Promise<{ initialized: boolean; unlocked: boolean }>
  entryList(): Promise<VaultEntry[]>
  entryGet(id: string): Promise<VaultEntry | null>
  entryCreate(data: VaultEntryInput): Promise<VaultEntry>
  entryUpdate(id: string, data: VaultEntryInput): Promise<VaultEntry>
  entryDelete(id: string): Promise<void>
  entrySearch(query: string): Promise<VaultEntry[]>
  settingsChangeMasterPassword(oldPassword: string, newPassword: string): Promise<boolean>
}
```

- [ ] **Step 2: Commit**

```bash
git add src/shared/types.ts
git commit -m "feat: add shared types and IPC channel constants"
```

---

### Task 3: Crypto Module

**Files:**
- Create: `src/main/crypto.ts`
- Create: `tests/main/crypto.test.ts`

- [ ] **Step 1: Install test runner**

```bash
npm install -D vitest
```

- [ ] **Step 2: Write failing tests for crypto module**

```typescript
// tests/main/crypto.test.ts
import { describe, it, expect } from 'vitest'
import {
  generateSalt,
  generateNonce,
  deriveKey,
  encrypt,
  decrypt,
  hashPassword,
  verifyPassword
} from '../../src/main/crypto'

describe('crypto', () => {
  const masterPassword = 'test-master-password-123'

  it('generates a 32-byte salt as Base64', () => {
    const salt = generateSalt()
    const decoded = Buffer.from(salt, 'base64')
    expect(decoded.length).toBe(32)
  })

  it('generates a 12-byte nonce as Base64', () => {
    const nonce = generateNonce()
    const decoded = Buffer.from(nonce, 'base64')
    expect(decoded.length).toBe(12)
  })

  it('derives a 32-byte key from password and salt', async () => {
    const salt = generateSalt()
    const key = await deriveKey(masterPassword, salt)
    expect(key.length).toBe(32)
  })

  it('derives the same key for same password and salt', async () => {
    const salt = generateSalt()
    const key1 = await deriveKey(masterPassword, salt)
    const key2 = await deriveKey(masterPassword, salt)
    expect(Buffer.from(key1).equals(Buffer.from(key2))).toBe(true)
  })

  it('derives different keys for different salts', async () => {
    const salt1 = generateSalt()
    const salt2 = generateSalt()
    const key1 = await deriveKey(masterPassword, salt1)
    const key2 = await deriveKey(masterPassword, salt2)
    expect(Buffer.from(key1).equals(Buffer.from(key2))).toBe(false)
  })

  it('encrypts and decrypts a string', async () => {
    const salt = generateSalt()
    const key = await deriveKey(masterPassword, salt)
    const nonce = generateNonce()
    const plaintext = 'my-secret-password'

    const ciphertext = encrypt(plaintext, key, nonce)
    expect(ciphertext).not.toBe(plaintext)

    const decrypted = decrypt(ciphertext, key, nonce)
    expect(decrypted).toBe(plaintext)
  })

  it('fails to decrypt with wrong key', async () => {
    const salt = generateSalt()
    const key = await deriveKey(masterPassword, salt)
    const wrongKey = await deriveKey('wrong-password', salt)
    const nonce = generateNonce()
    const plaintext = 'my-secret-password'

    const ciphertext = encrypt(plaintext, key, nonce)
    expect(() => decrypt(ciphertext, wrongKey, nonce)).toThrow()
  })

  it('hashes and verifies password', async () => {
    const salt = generateSalt()
    const hash = await hashPassword(masterPassword, salt)
    const valid = await verifyPassword(masterPassword, hash, salt)
    expect(valid).toBe(true)
  })

  it('rejects wrong password in verification', async () => {
    const salt = generateSalt()
    const hash = await hashPassword(masterPassword, salt)
    const valid = await verifyPassword('wrong-password', hash, salt)
    expect(valid).toBe(false)
  })
})
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
npx vitest run tests/main/crypto.test.ts
```

Expected: FAIL — module `../../src/main/crypto` not found.

- [ ] **Step 4: Implement crypto module**

```typescript
// src/main/crypto.ts
import { randomBytes, createCipheriv, createDecipheriv } from 'crypto'
import argon2 from 'argon2'

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB
  timeCost: 3,
  parallelism: 4,
  hashLength: 32
}

export function generateSalt(): string {
  return randomBytes(32).toString('base64')
}

export function generateNonce(): string {
  return randomBytes(12).toString('base64')
}

export async function deriveKey(password: string, salt: string): Promise<Buffer> {
  const saltBuffer = Buffer.from(salt, 'base64')
  return argon2.hash(password, {
    ...ARGON2_OPTIONS,
    salt: saltBuffer,
    raw: true
  }) as Promise<Buffer>
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await deriveKey(password, salt)
  return key.toString('base64')
}

export async function verifyPassword(
  password: string,
  storedHash: string,
  salt: string
): Promise<boolean> {
  const key = await deriveKey(password, salt)
  return key.toString('base64') === storedHash
}

export function encrypt(plaintext: string, key: Buffer, nonce: string): string {
  const nonceBuffer = Buffer.from(nonce, 'base64')
  const cipher = createCipheriv('aes-256-gcm', key, nonceBuffer)
  let encrypted = cipher.update(plaintext, 'utf8', 'base64')
  encrypted += cipher.final('base64')
  const authTag = cipher.getAuthTag().toString('base64')
  // Append authTag to ciphertext
  return encrypted + ':' + authTag
}

export function decrypt(ciphertext: string, key: Buffer, nonce: string): string {
  const [encData, authTagB64] = ciphertext.split(':')
  const nonceBuffer = Buffer.from(nonce, 'base64')
  const authTag = Buffer.from(authTagB64, 'base64')
  const decipher = createDecipheriv('aes-256-gcm', key, nonceBuffer)
  decipher.setAuthTag(authTag)
  let decrypted = decipher.update(encData, 'base64', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
npx vitest run tests/main/crypto.test.ts
```

Expected: All 9 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/main/crypto.ts tests/main/crypto.test.ts
git commit -m "feat: add crypto module with Argon2id + AES-256-GCM"
```

---

### Task 4: Database Module

**Files:**
- Create: `src/main/database.ts`
- Create: `tests/main/database.test.ts`

- [ ] **Step 1: Write failing tests for database module**

```typescript
// tests/main/database.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { DatabaseManager } from '../../src/main/database'

describe('DatabaseManager', () => {
  let db: DatabaseManager

  beforeEach(() => {
    // Use in-memory SQLite for tests
    db = new DatabaseManager(':memory:')
  })

  afterEach(() => {
    db.close()
  })

  it('initializes tables on construction', () => {
    // Should not throw — tables are created in constructor
    const tables = db.raw().prepare(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    ).all() as { name: string }[]
    const tableNames = tables.map(t => t.name)
    expect(tableNames).toContain('crypto_config')
    expect(tableNames).toContain('vault_entries')
  })

  it('gets and sets crypto config', () => {
    db.setConfig('salt', 'test-salt-value')
    const value = db.getConfig('salt')
    expect(value).toBe('test-salt-value')
  })

  it('returns null for missing config key', () => {
    const value = db.getConfig('nonexistent')
    expect(value).toBeNull()
  })

  it('inserts and retrieves a vault entry', () => {
    const entry = {
      id: 'test-uuid-1',
      title: 'GitHub',
      username: 'encrypted-user',
      password: 'encrypted-pass',
      url: 'https://github.com',
      notes: null,
      nonce: 'test-nonce',
      created_at: Date.now(),
      updated_at: Date.now()
    }
    db.insertEntry(entry)
    const rows = db.getAllEntries()
    expect(rows).toHaveLength(1)
    expect(rows[0].id).toBe('test-uuid-1')
    expect(rows[0].title).toBe('GitHub')
  })

  it('gets entry by id', () => {
    const entry = {
      id: 'test-uuid-2',
      title: 'GitLab',
      username: 'encrypted-user',
      password: 'encrypted-pass',
      url: 'https://gitlab.com',
      notes: null,
      nonce: 'test-nonce',
      created_at: Date.now(),
      updated_at: Date.now()
    }
    db.insertEntry(entry)
    const row = db.getEntryById('test-uuid-2')
    expect(row).not.toBeNull()
    expect(row!.title).toBe('GitLab')
  })

  it('returns null for non-existent entry', () => {
    const row = db.getEntryById('nonexistent')
    expect(row).toBeNull()
  })

  it('updates an entry', () => {
    const entry = {
      id: 'test-uuid-3',
      title: 'Old Title',
      username: 'encrypted-user',
      password: 'encrypted-pass',
      url: null,
      notes: null,
      nonce: 'test-nonce',
      created_at: Date.now(),
      updated_at: Date.now()
    }
    db.insertEntry(entry)
    db.updateEntry('test-uuid-3', {
      title: 'New Title',
      username: 'new-user',
      password: 'new-pass',
      url: 'https://example.com',
      notes: null,
      nonce: 'new-nonce',
      updated_at: Date.now()
    })
    const row = db.getEntryById('test-uuid-3')
    expect(row!.title).toBe('New Title')
    expect(row!.url).toBe('https://example.com')
  })

  it('deletes an entry', () => {
    const entry = {
      id: 'test-uuid-4',
      title: 'ToDelete',
      username: 'u',
      password: 'p',
      url: null,
      notes: null,
      nonce: 'n',
      created_at: Date.now(),
      updated_at: Date.now()
    }
    db.insertEntry(entry)
    db.deleteEntry('test-uuid-4')
    const row = db.getEntryById('test-uuid-4')
    expect(row).toBeNull()
  })

  it('searches entries by title', () => {
    const now = Date.now()
    db.insertEntry({ id: '1', title: 'GitHub', username: 'u', password: 'p', url: null, notes: null, nonce: 'n', created_at: now, updated_at: now })
    db.insertEntry({ id: '2', title: 'GitLab', username: 'u', password: 'p', url: null, notes: null, nonce: 'n', created_at: now, updated_at: now })
    db.insertEntry({ id: '3', title: 'Twitter', username: 'u', password: 'p', url: null, notes: null, nonce: 'n', created_at: now, updated_at: now })

    const results = db.searchEntries('git')
    expect(results).toHaveLength(2)
  })

  it('searches entries by url', () => {
    const now = Date.now()
    db.insertEntry({ id: '1', title: 'GitHub', username: 'u', password: 'p', url: 'https://github.com', notes: null, nonce: 'n', created_at: now, updated_at: now })

    const results = db.searchEntries('github')
    expect(results).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run tests/main/database.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement database module**

```typescript
// src/main/database.ts
import Database from 'better-sqlite3'
import type { VaultEntryRow } from '../shared/types'

interface EntryInsert {
  id: string
  title: string
  username: string
  password: string
  url: string | null
  notes: string | null
  nonce: string
  created_at: number
  updated_at: number
}

interface EntryUpdate {
  title: string
  username: string
  password: string
  url: string | null
  notes: string | null
  nonce: string
  updated_at: number
}

export class DatabaseManager {
  private db: Database.Database

  constructor(dbPath: string) {
    this.db = new Database(dbPath)
    this.db.pragma('journal_mode = WAL')
    this.init()
  }

  private init() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS crypto_config (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vault_entries (
        id          TEXT PRIMARY KEY,
        title       TEXT NOT NULL,
        username    TEXT NOT NULL,
        password    TEXT NOT NULL,
        url         TEXT,
        notes       TEXT,
        nonce       TEXT NOT NULL,
        created_at  INTEGER NOT NULL,
        updated_at  INTEGER NOT NULL
      );
    `)
  }

  raw(): Database.Database {
    return this.db
  }

  // --- crypto_config ---

  getConfig(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM crypto_config WHERE key = ?').get(key) as
      | { value: string }
      | undefined
    return row?.value ?? null
  }

  setConfig(key: string, value: string): void {
    this.db.prepare('INSERT OR REPLACE INTO crypto_config (key, value) VALUES (?, ?)').run(key, value)
  }

  // --- vault_entries ---

  getAllEntries(): VaultEntryRow[] {
    return this.db.prepare('SELECT * FROM vault_entries ORDER BY title ASC').all() as VaultEntryRow[]
  }

  getEntryById(id: string): VaultEntryRow | null {
    const row = this.db.prepare('SELECT * FROM vault_entries WHERE id = ?').get(id) as
      | VaultEntryRow
      | undefined
    return row ?? null
  }

  insertEntry(entry: EntryInsert): void {
    this.db.prepare(
      'INSERT INTO vault_entries (id, title, username, password, url, notes, nonce, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      entry.id, entry.title, entry.username, entry.password,
      entry.url, entry.notes, entry.nonce, entry.created_at, entry.updated_at
    )
  }

  updateEntry(id: string, entry: EntryUpdate): void {
    this.db.prepare(
      'UPDATE vault_entries SET title = ?, username = ?, password = ?, url = ?, notes = ?, nonce = ?, updated_at = ? WHERE id = ?'
    ).run(
      entry.title, entry.username, entry.password,
      entry.url, entry.notes, entry.nonce, entry.updated_at, id
    )
  }

  deleteEntry(id: string): void {
    this.db.prepare('DELETE FROM vault_entries WHERE id = ?').run(id)
  }

  searchEntries(query: string): VaultEntryRow[] {
    const pattern = `%${query}%`
    return this.db.prepare(
      'SELECT * FROM vault_entries WHERE title LIKE ? OR url LIKE ? ORDER BY title ASC'
    ).all(pattern, pattern) as VaultEntryRow[]
  }

  close(): void {
    this.db.close()
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run tests/main/database.test.ts
```

Expected: All 9 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main/database.ts tests/main/database.test.ts
git commit -m "feat: add database module with SQLite CRUD and search"
```

---

### Task 5: Vault Business Logic

**Files:**
- Create: `src/main/vault.ts`
- Create: `tests/main/vault.test.ts`

- [ ] **Step 1: Write failing tests for vault module**

```typescript
// tests/main/vault.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { VaultManager } from '../../src/main/vault'
import { DatabaseManager } from '../../src/main/database'

describe('VaultManager', () => {
  let db: DatabaseManager
  let vault: VaultManager

  beforeEach(() => {
    db = new DatabaseManager(':memory:')
    vault = new VaultManager(db)
  })

  afterEach(() => {
    db.close()
  })

  it('reports uninitialized status when no master password set', () => {
    const status = vault.getStatus()
    expect(status.initialized).toBe(false)
    expect(status.unlocked).toBe(false)
  })

  it('creates a vault with master password', async () => {
    await vault.create('my-master-password')
    const status = vault.getStatus()
    expect(status.initialized).toBe(true)
    expect(status.unlocked).toBe(true)
  })

  it('rejects creating vault when already initialized', async () => {
    await vault.create('my-master-password')
    await expect(vault.create('another-password')).rejects.toThrow('Vault already initialized')
  })

  it('unlocks vault with correct password', async () => {
    await vault.create('my-master-password')
    vault.lock()
    const result = await vault.unlock('my-master-password')
    expect(result).toBe(true)
    expect(vault.getStatus().unlocked).toBe(true)
  })

  it('rejects unlock with wrong password', async () => {
    await vault.create('my-master-password')
    vault.lock()
    const result = await vault.unlock('wrong-password')
    expect(result).toBe(false)
    expect(vault.getStatus().unlocked).toBe(false)
  })

  it('locks the vault', async () => {
    await vault.create('my-master-password')
    vault.lock()
    expect(vault.getStatus().unlocked).toBe(false)
  })

  it('creates and retrieves an entry', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({
      title: 'GitHub',
      username: 'user@example.com',
      password: 'secret123',
      url: 'https://github.com'
    })
    expect(entry.title).toBe('GitHub')
    expect(entry.username).toBe('user@example.com')
    expect(entry.password).toBe('secret123')
    expect(entry.url).toBe('https://github.com')

    const entries = await vault.listEntries()
    expect(entries).toHaveLength(1)
    expect(entries[0].id).toBe(entry.id)
  })

  it('gets entry by id', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({
      title: 'GitHub',
      username: 'user',
      password: 'pass'
    })
    const fetched = await vault.getEntry(entry.id)
    expect(fetched).not.toBeNull()
    expect(fetched!.title).toBe('GitHub')
  })

  it('updates an entry', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({
      title: 'GitHub',
      username: 'user',
      password: 'pass'
    })
    const updated = await vault.updateEntry(entry.id, {
      title: 'GitHub Updated',
      username: 'newuser',
      password: 'newpass'
    })
    expect(updated.title).toBe('GitHub Updated')
    expect(updated.username).toBe('newuser')
    expect(updated.password).toBe('newpass')
  })

  it('deletes an entry', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({
      title: 'GitHub',
      username: 'user',
      password: 'pass'
    })
    await vault.deleteEntry(entry.id)
    const entries = await vault.listEntries()
    expect(entries).toHaveLength(0)
  })

  it('searches entries', async () => {
    await vault.create('my-master-password')
    await vault.addEntry({ title: 'GitHub', username: 'u', password: 'p' })
    await vault.addEntry({ title: 'GitLab', username: 'u', password: 'p' })
    await vault.addEntry({ title: 'Twitter', username: 'u', password: 'p' })

    const results = await vault.searchEntries('git')
    expect(results).toHaveLength(2)
  })

  it('rejects operations when locked', async () => {
    await vault.create('my-master-password')
    vault.lock()
    await expect(vault.listEntries()).rejects.toThrow('Vault is locked')
  })

  it('changes master password', async () => {
    await vault.create('old-password')
    await vault.addEntry({ title: 'Test', username: 'u', password: 'p' })

    const result = await vault.changeMasterPassword('old-password', 'new-password')
    expect(result).toBe(true)

    // Can unlock with new password
    vault.lock()
    const unlocked = await vault.unlock('new-password')
    expect(unlocked).toBe(true)

    // Entries are still accessible and decrypted correctly
    const entries = await vault.listEntries()
    expect(entries).toHaveLength(1)
    expect(entries[0].title).toBe('Test')
    expect(entries[0].password).toBe('p')
  })

  it('rejects password change with wrong old password', async () => {
    await vault.create('old-password')
    const result = await vault.changeMasterPassword('wrong', 'new-password')
    expect(result).toBe(false)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run tests/main/vault.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement vault module**

```typescript
// src/main/vault.ts
import { randomUUID } from 'crypto'
import { DatabaseManager } from './database'
import {
  generateSalt,
  generateNonce,
  deriveKey,
  hashPassword,
  verifyPassword,
  encrypt,
  decrypt
} from './crypto'
import type { VaultEntry, VaultEntryInput, VaultEntryRow } from '../shared/types'

export class VaultManager {
  private db: DatabaseManager
  private derivedKey: Buffer | null = null
  private initialized = false

  constructor(db: DatabaseManager) {
    this.db = db
    const salt = this.db.getConfig('salt')
    this.initialized = salt !== null
  }

  getStatus(): { initialized: boolean; unlocked: boolean } {
    return {
      initialized: this.initialized,
      unlocked: this.derivedKey !== null
    }
  }

  async create(masterPassword: string): Promise<void> {
    if (this.initialized) {
      throw new Error('Vault already initialized')
    }
    const salt = generateSalt()
    this.db.setConfig('salt', salt)
    const hash = await hashPassword(masterPassword, salt)
    this.db.setConfig('password_hash', hash)
    this.derivedKey = await deriveKey(masterPassword, salt)
    this.initialized = true
  }

  async unlock(masterPassword: string): Promise<boolean> {
    const salt = this.db.getConfig('salt')
    const storedHash = this.db.getConfig('password_hash')
    if (!salt || !storedHash) return false

    const valid = await verifyPassword(masterPassword, storedHash, salt)
    if (!valid) return false

    this.derivedKey = await deriveKey(masterPassword, salt)
    return true
  }

  lock(): void {
    this.derivedKey = null
  }

  private assertUnlocked(): Buffer {
    if (!this.derivedKey) throw new Error('Vault is locked')
    return this.derivedKey
  }

  private encryptField(value: string, key: Buffer, nonce: string): string {
    return encrypt(value, key, nonce)
  }

  private decryptField(value: string, key: Buffer, nonce: string): string {
    return decrypt(value, key, nonce)
  }

  private decryptRow(row: VaultEntryRow, key: Buffer): VaultEntry {
    return {
      id: row.id,
      title: row.title,
      username: this.decryptField(row.username, key, row.nonce),
      password: this.decryptField(row.password, key, row.nonce),
      url: row.url,
      notes: row.notes ? this.decryptField(row.notes, key, row.nonce) : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
  }

  async listEntries(): Promise<VaultEntry[]> {
    const key = this.assertUnlocked()
    const rows = this.db.getAllEntries()
    return rows.map(row => this.decryptRow(row, key))
  }

  async getEntry(id: string): Promise<VaultEntry | null> {
    const key = this.assertUnlocked()
    const row = this.db.getEntryById(id)
    if (!row) return null
    return this.decryptRow(row, key)
  }

  async addEntry(data: VaultEntryInput): Promise<VaultEntry> {
    const key = this.assertUnlocked()
    const nonce = generateNonce()
    const now = Date.now()
    const id = randomUUID()

    this.db.insertEntry({
      id,
      title: data.title,
      username: this.encryptField(data.username, key, nonce),
      password: this.encryptField(data.password, key, nonce),
      url: data.url ?? null,
      notes: data.notes ? this.encryptField(data.notes, key, nonce) : null,
      nonce,
      created_at: now,
      updated_at: now
    })

    return {
      id,
      title: data.title,
      username: data.username,
      password: data.password,
      url: data.url ?? null,
      notes: data.notes ?? null,
      createdAt: now,
      updatedAt: now
    }
  }

  async updateEntry(id: string, data: VaultEntryInput): Promise<VaultEntry> {
    const key = this.assertUnlocked()
    const existing = this.db.getEntryById(id)
    if (!existing) throw new Error('Entry not found')

    const nonce = generateNonce()
    const now = Date.now()

    this.db.updateEntry(id, {
      title: data.title,
      username: this.encryptField(data.username, key, nonce),
      password: this.encryptField(data.password, key, nonce),
      url: data.url ?? null,
      notes: data.notes ? this.encryptField(data.notes, key, nonce) : null,
      nonce,
      updated_at: now
    })

    return {
      id,
      title: data.title,
      username: data.username,
      password: data.password,
      url: data.url ?? null,
      notes: data.notes ?? null,
      createdAt: existing.created_at,
      updatedAt: now
    }
  }

  async deleteEntry(id: string): Promise<void> {
    this.assertUnlocked()
    this.db.deleteEntry(id)
  }

  async searchEntries(query: string): Promise<VaultEntry[]> {
    const key = this.assertUnlocked()
    const rows = this.db.searchEntries(query)
    return rows.map(row => this.decryptRow(row, key))
  }

  async changeMasterPassword(oldPassword: string, newPassword: string): Promise<boolean> {
    const salt = this.db.getConfig('salt')
    const storedHash = this.db.getConfig('password_hash')
    if (!salt || !storedHash) return false

    const valid = await verifyPassword(oldPassword, storedHash, salt)
    if (!valid) return false

    // Re-encrypt all entries with new key
    const oldKey = await deriveKey(oldPassword, salt)
    const newSalt = generateSalt()
    const newKey = await deriveKey(newPassword, newSalt)
    const newHash = await hashPassword(newPassword, newSalt)

    const rows = this.db.getAllEntries()
    for (const row of rows) {
      const decrypted = this.decryptRow(row, oldKey)
      const nonce = generateNonce()
      this.db.updateEntry(row.id, {
        title: decrypted.title,
        username: this.encryptField(decrypted.username, newKey, nonce),
        password: this.encryptField(decrypted.password, newKey, nonce),
        url: decrypted.url,
        notes: decrypted.notes ? this.encryptField(decrypted.notes, newKey, nonce) : null,
        nonce,
        updated_at: Date.now()
      })
    }

    this.db.setConfig('salt', newSalt)
    this.db.setConfig('password_hash', newHash)
    this.derivedKey = newKey
    return true
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run tests/main/vault.test.ts
```

Expected: All 13 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/main/vault.ts tests/main/vault.test.ts
git commit -m "feat: add vault business logic with encrypt/decrypt lifecycle"
```

---

### Task 6: IPC Handlers + Preload Bridge

**Files:**
- Create: `src/main/ipc.ts`
- Modify: `src/preload/index.ts`
- Modify: `src/main/index.ts`

- [ ] **Step 1: Create IPC handler registration**

```typescript
// src/main/ipc.ts
import { ipcMain } from 'electron'
import { IPC } from '../shared/types'
import type { VaultEntryInput } from '../shared/types'
import { VaultManager } from './vault'

export function registerIpcHandlers(vault: VaultManager): void {
  // Vault lifecycle
  ipcMain.handle(IPC.VAULT_CREATE, async (_event, masterPassword: string) => {
    await vault.create(masterPassword)
  })

  ipcMain.handle(IPC.VAULT_UNLOCK, async (_event, masterPassword: string) => {
    return vault.unlock(masterPassword)
  })

  ipcMain.handle(IPC.VAULT_LOCK, async () => {
    vault.lock()
  })

  ipcMain.handle(IPC.VAULT_STATUS, async () => {
    return vault.getStatus()
  })

  // Entry CRUD
  ipcMain.handle(IPC.ENTRY_LIST, async () => {
    return vault.listEntries()
  })

  ipcMain.handle(IPC.ENTRY_GET, async (_event, id: string) => {
    return vault.getEntry(id)
  })

  ipcMain.handle(IPC.ENTRY_CREATE, async (_event, data: VaultEntryInput) => {
    return vault.addEntry(data)
  })

  ipcMain.handle(IPC.ENTRY_UPDATE, async (_event, id: string, data: VaultEntryInput) => {
    return vault.updateEntry(id, data)
  })

  ipcMain.handle(IPC.ENTRY_DELETE, async (_event, id: string) => {
    return vault.deleteEntry(id)
  })

  ipcMain.handle(IPC.ENTRY_SEARCH, async (_event, query: string) => {
    return vault.searchEntries(query)
  })

  // Settings
  ipcMain.handle(IPC.SETTINGS_CHANGE_PASSWORD, async (_event, oldPwd: string, newPwd: string) => {
    return vault.changeMasterPassword(oldPwd, newPwd)
  })
}
```

- [ ] **Step 2: Update preload with full API bridge**

```typescript
// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/types'
import type { PasswordManagerAPI, VaultEntryInput } from '../shared/types'

const api: PasswordManagerAPI = {
  vaultCreate: (masterPassword: string) =>
    ipcRenderer.invoke(IPC.VAULT_CREATE, masterPassword),
  vaultUnlock: (masterPassword: string) =>
    ipcRenderer.invoke(IPC.VAULT_UNLOCK, masterPassword),
  vaultLock: () =>
    ipcRenderer.invoke(IPC.VAULT_LOCK),
  vaultStatus: () =>
    ipcRenderer.invoke(IPC.VAULT_STATUS),
  entryList: () =>
    ipcRenderer.invoke(IPC.ENTRY_LIST),
  entryGet: (id: string) =>
    ipcRenderer.invoke(IPC.ENTRY_GET, id),
  entryCreate: (data: VaultEntryInput) =>
    ipcRenderer.invoke(IPC.ENTRY_CREATE, data),
  entryUpdate: (id: string, data: VaultEntryInput) =>
    ipcRenderer.invoke(IPC.ENTRY_UPDATE, id, data),
  entryDelete: (id: string) =>
    ipcRenderer.invoke(IPC.ENTRY_DELETE, id),
  entrySearch: (query: string) =>
    ipcRenderer.invoke(IPC.ENTRY_SEARCH, query),
  settingsChangeMasterPassword: (oldPassword: string, newPassword: string) =>
    ipcRenderer.invoke(IPC.SETTINGS_CHANGE_PASSWORD, oldPassword, newPassword)
}

contextBridge.exposeInMainWorld('api', api)
```

- [ ] **Step 3: Update main/index.ts to wire up vault and IPC**

```typescript
// src/main/index.ts
import { app, BrowserWindow } from 'electron'
import { join } from 'path'
import { DatabaseManager } from './database'
import { VaultManager } from './vault'
import { registerIpcHandlers } from './ipc'

let db: DatabaseManager
let vault: VaultManager

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  const dbPath = join(app.getPath('userData'), 'vault.db')
  db = new DatabaseManager(dbPath)
  vault = new VaultManager(db)
  registerIpcHandlers(vault)
  createWindow()
})

app.on('window-all-closed', () => {
  db?.close()
  if (process.platform !== 'darwin') app.quit()
})
```

- [ ] **Step 4: Add TypeScript type declaration for window.api**

Create `src/renderer/env.d.ts`:

```typescript
import type { PasswordManagerAPI } from '../shared/types'

declare global {
  interface Window {
    api: PasswordManagerAPI
  }
}
```

- [ ] **Step 5: Verify the app still starts**

```bash
npm run dev
```

Expected: Electron window opens, no console errors. Close and Ctrl+C.

- [ ] **Step 6: Commit**

```bash
git add src/main/ipc.ts src/preload/index.ts src/main/index.ts src/renderer/env.d.ts
git commit -m "feat: wire up IPC handlers and preload bridge"
```

---

### Task 7: Renderer — API Client + Router

**Files:**
- Create: `src/renderer/lib/api.ts`
- Modify: `src/renderer/App.tsx`
- Modify: `src/renderer/index.css`

- [ ] **Step 1: Install Tailwind and shadcn/ui dependencies**

```bash
npm install -D tailwindcss @tailwindcss/vite postcss autoprefixer
npx shadcn@latest init -d
```

When prompted by shadcn init, select:
- Style: Default
- Base color: Slate
- CSS variables: Yes

- [ ] **Step 2: Create API client wrapper**

```typescript
// src/renderer/lib/api.ts
import type { PasswordManagerAPI } from '../../shared/types'

export const api: PasswordManagerAPI = window.api
```

- [ ] **Step 3: Install react-router-dom if not already installed**

```bash
npm install react-router-dom
```

- [ ] **Step 4: Update App.tsx with routing**

```tsx
// src/renderer/App.tsx
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { api } from './lib/api'
import Unlock from './pages/Unlock'
import VaultList from './pages/VaultList'
import EntryDetail from './pages/EntryDetail'
import Settings from './pages/Settings'

export default function App() {
  const [status, setStatus] = useState<{ initialized: boolean; unlocked: boolean } | null>(null)

  useEffect(() => {
    api.vaultStatus().then(setStatus)
  }, [])

  if (!status) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
        Loading...
      </div>
    )
  }

  if (!status.initialized || !status.unlocked) {
    return <Unlock initialized={status.initialized} onUnlock={() => {
      api.vaultStatus().then(setStatus)
    }} />
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<VaultList />} />
        <Route path="/entry/:id" element={<EntryDetail />} />
        <Route path="/entry/new" element={<EntryDetail />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </HashRouter>
  )
}
```

- [ ] **Step 5: Update index.css with Tailwind + dark theme**

```css
@import "tailwindcss";

:root {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  --card: 222.2 84% 4.9%;
  --card-foreground: 210 40% 98%;
  --primary: 210 40% 98%;
  --primary-foreground: 222.2 47.4% 11.2%;
  --muted: 217.2 32.6% 17.5%;
  --muted-foreground: 215 20.2% 65.1%;
  --border: 217.2 32.6% 17.5%;
  --input: 217.2 32.6% 17.5%;
  --ring: 212.7 26.8% 83.9%;
  --radius: 0.5rem;
}

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background-color: hsl(var(--background));
  color: hsl(var(--foreground));
}
```

- [ ] **Step 6: Verify app starts with routing**

```bash
npm run dev
```

Expected: App shows Unlock page (since no vault exists yet). Close and Ctrl+C.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add Tailwind, shadcn/ui, router, and API client"
```

---

### Task 8: Unlock Page

**Files:**
- Create: `src/renderer/pages/Unlock.tsx`

- [ ] **Step 1: Implement Unlock page**

```tsx
// src/renderer/pages/Unlock.tsx
import { useState } from 'react'
import { api } from '../lib/api'

interface UnlockProps {
  initialized: boolean
  onUnlock: () => void
}

export default function Unlock({ initialized, onUnlock }: UnlockProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (!initialized) {
        // First-time setup
        if (password.length < 8) {
          setError('Master password must be at least 8 characters')
          setLoading(false)
          return
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match')
          setLoading(false)
          return
        }
        await api.vaultCreate(password)
        onUnlock()
      } else {
        // Unlock existing vault
        const success = await api.vaultUnlock(password)
        if (success) {
          onUnlock()
        } else {
          setError('Incorrect master password')
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center h-screen bg-gray-900">
      <div className="w-full max-w-sm p-8 bg-gray-800 rounded-lg shadow-lg">
        <h1 className="text-2xl font-bold text-white text-center mb-2">
          Password Manager
        </h1>
        <p className="text-gray-400 text-center mb-6">
          {initialized ? 'Enter your master password' : 'Create a master password'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="password"
              placeholder="Master password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700 text-white rounded-md border border-gray-600 focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>

          {!initialized && (
            <div>
              <input
                type="password"
                placeholder="Confirm master password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700 text-white rounded-md border border-gray-600 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Working...' : initialized ? 'Unlock' : 'Create Vault'}
          </button>
        </form>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verify the page renders**

```bash
npm run dev
```

Expected: Unlock page shows with "Create a master password" message, two password fields, and a button.

- [ ] **Step 3: Test vault creation flow**

In the running app:
1. Enter a master password (e.g., "testpassword123")
2. Confirm it
3. Click "Create Vault"
4. Should transition to VaultList (currently empty/placeholder)

- [ ] **Step 4: Test unlock flow**

1. Close and reopen the app
2. Should show "Enter your master password"
3. Enter correct password → should unlock
4. Enter wrong password → should show error

- [ ] **Step 5: Commit**

```bash
git add src/renderer/pages/Unlock.tsx
git commit -m "feat: add unlock page with create/unlock flows"
```

---

### Task 9: Vault List Page

**Files:**
- Create: `src/renderer/pages/VaultList.tsx`
- Create: `src/renderer/components/EntryCard.tsx`

- [ ] **Step 1: Create EntryCard component**

```tsx
// src/renderer/components/EntryCard.tsx
import { useNavigate } from 'react-router-dom'
import type { VaultEntry } from '../../../shared/types'

interface EntryCardProps {
  entry: VaultEntry
}

export default function EntryCard({ entry }: EntryCardProps) {
  const navigate = useNavigate()

  // Extract domain for favicon placeholder
  const domain = entry.url
    ? entry.url.replace(/^https?:\/\//, '').split('/')[0]
    : null

  return (
    <button
      onClick={() => navigate(`/entry/${entry.id}`)}
      className="w-full flex items-center gap-4 p-4 bg-gray-800 hover:bg-gray-750 rounded-lg border border-gray-700 hover:border-gray-600 transition-colors text-left"
    >
      <div className="w-10 h-10 rounded-full bg-gray-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
        {entry.title.charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-white font-medium truncate">{entry.title}</div>
        <div className="text-gray-400 text-sm truncate">{entry.username}</div>
      </div>
      {domain && (
        <div className="text-gray-500 text-xs truncate max-w-[120px]">{domain}</div>
      )}
    </button>
  )
}
```

- [ ] **Step 2: Create VaultList page**

```tsx
// src/renderer/pages/VaultList.tsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { VaultEntry } from '../../../shared/types'
import EntryCard from '../components/EntryCard'

export default function VaultList() {
  const [entries, setEntries] = useState<VaultEntry[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    loadEntries()
  }, [])

  const loadEntries = async () => {
    setLoading(true)
    const data = await api.entryList()
    setEntries(data)
    setLoading(false)
  }

  const handleSearch = async (q: string) => {
    setQuery(q)
    if (q.trim() === '') {
      await loadEntries()
    } else {
      const results = await api.entrySearch(q)
      setEntries(results)
    }
  }

  const handleLock = async () => {
    await api.vaultLock()
    window.location.reload()
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-white">Vault</h1>
        <div className="flex gap-2">
          <button
            onClick={() => navigate('/settings')}
            className="px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-md"
          >
            Settings
          </button>
          <button
            onClick={handleLock}
            className="px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-md"
          >
            Lock
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-4">
        <input
          type="text"
          placeholder="Search entries..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Entry list */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {loading ? (
          <div className="text-gray-400 text-center mt-8">Loading...</div>
        ) : entries.length === 0 ? (
          <div className="text-gray-400 text-center mt-8">
            {query ? 'No entries found' : 'No entries yet. Add your first password!'}
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>

      {/* Add button */}
      <div className="p-4 border-t border-gray-800">
        <button
          onClick={() => navigate('/entry/new')}
          className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          + Add Entry
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Verify the page renders and works**

```bash
npm run dev
```

Expected: After unlock, shows empty vault list with search bar and "Add Entry" button.

- [ ] **Step 4: Commit**

```bash
git add src/renderer/pages/VaultList.tsx src/renderer/components/EntryCard.tsx
git commit -m "feat: add vault list page with search and entry cards"
```

---

### Task 10: Entry Detail/Edit Page

**Files:**
- Create: `src/renderer/pages/EntryDetail.tsx`

- [ ] **Step 1: Implement EntryDetail page**

```tsx
// src/renderer/pages/EntryDetail.tsx
import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import type { VaultEntry, VaultEntryInput } from '../../../shared/types'

export default function EntryDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isNew = !id

  const [form, setForm] = useState<VaultEntryInput>({
    title: '',
    username: '',
    password: '',
    url: '',
    notes: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (id) {
      api.entryGet(id).then((entry) => {
        if (entry) {
          setForm({
            title: entry.title,
            username: entry.username,
            password: entry.password,
            url: entry.url ?? '',
            notes: entry.notes ?? ''
          })
        }
        setLoading(false)
      })
    }
  }, [id])

  const handleSave = async () => {
    if (!form.title || !form.username || !form.password) return
    setSaving(true)
    try {
      if (isNew) {
        await api.entryCreate(form)
      } else {
        await api.entryUpdate(id!, form)
      }
      navigate('/')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!id) return
    if (confirm('Delete this entry?')) {
      await api.entryDelete(id)
      navigate('/')
    }
  }

  const handleCopyPassword = async () => {
    await navigator.clipboard.writeText(form.password)
    // Auto-clear after 30 seconds
    setTimeout(() => {
      navigator.clipboard.writeText('')
    }, 30000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900 text-white">
        Loading...
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <button
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-white"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-white">
          {isNew ? 'New Entry' : 'Edit Entry'}
        </h1>
        <div className="w-12" />
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Title</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            placeholder="e.g. GitHub"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Username</label>
          <input
            type="text"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            placeholder="user@example.com"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Password</label>
          <div className="flex gap-2">
            <input
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="flex-1 px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            />
            <button
              onClick={() => setShowPassword(!showPassword)}
              className="px-3 py-2.5 bg-gray-800 text-gray-400 hover:text-white rounded-md border border-gray-700"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
            <button
              onClick={handleCopyPassword}
              className="px-3 py-2.5 bg-gray-800 text-gray-400 hover:text-white rounded-md border border-gray-700"
            >
              Copy
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">URL</label>
          <input
            type="text"
            value={form.url ?? ''}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
            placeholder="https://github.com"
          />
        </div>

        <div>
          <label className="block text-sm text-gray-400 mb-1">Notes</label>
          <textarea
            value={form.notes ?? ''}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={3}
            className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-gray-800 space-y-2">
        <button
          onClick={handleSave}
          disabled={saving || !form.title || !form.username || !form.password}
          className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : isNew ? 'Create' : 'Save Changes'}
        </button>
        {!isNew && (
          <button
            onClick={handleDelete}
            className="w-full py-3 bg-red-600/20 text-red-400 rounded-md hover:bg-red-600/30"
          >
            Delete Entry
          </button>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Test full CRUD flow**

```bash
npm run dev
```

Expected flow:
1. Unlock vault
2. Click "+ Add Entry"
3. Fill in title, username, password, URL
4. Click "Create"
5. Entry appears in list
6. Click entry → see details with masked password
7. Click "Show" → password revealed
8. Click "Copy" → password copied
9. Edit title → save → see updated title in list
10. Delete entry → entry removed from list

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/EntryDetail.tsx
git commit -m "feat: add entry detail page with CRUD, show/copy password"
```

---

### Task 11: Settings Page

**Files:**
- Create: `src/renderer/pages/Settings.tsx`

- [ ] **Step 1: Implement Settings page**

```tsx
// src/renderer/pages/Settings.tsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

export default function Settings() {
  const navigate = useNavigate()
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    setLoading(true)
    try {
      const result = await api.settingsChangeMasterPassword(oldPassword, newPassword)
      if (result) {
        setSuccess('Master password changed successfully')
        setOldPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setError('Current password is incorrect')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      <div className="flex items-center justify-between p-4 border-b border-gray-800">
        <button
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-white"
        >
          ← Back
        </button>
        <h1 className="text-lg font-bold text-white">Settings</h1>
        <div className="w-12" />
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-md mx-auto">
          <h2 className="text-lg text-white mb-4">Change Master Password</h2>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Current Password</label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-400 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-gray-800 text-white rounded-md border border-gray-700 focus:outline-none focus:border-blue-500"
              />
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}
            {success && <p className="text-green-400 text-sm">{success}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Test password change flow**

```bash
npm run dev
```

Expected: Change password works, old password no longer works, new password works, entries still accessible.

- [ ] **Step 3: Commit**

```bash
git add src/renderer/pages/Settings.tsx
git commit -m "feat: add settings page with master password change"
```

---

### Task 12: Chrome Extension — Manifest + Background

**Files:**
- Create: `extension/manifest.json`
- Create: `extension/background.js`
- Create: `extension/native-messaging/host.json`

- [ ] **Step 1: Create extension manifest**

```json
{
  "manifest_version": 3,
  "name": "Password Manager",
  "version": "1.0.0",
  "description": "Autofill passwords from your local vault",
  "permissions": [
    "activeTab",
    "nativeMessaging"
  ],
  "action": {
    "default_popup": "popup/popup.html",
    "default_title": "Password Manager"
  },
  "background": {
    "service_worker": "background.js"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"],
      "run_at": "document_idle"
    }
  ]
}
```

- [ ] **Step 2: Create native messaging host manifest template**

```json
{
  "name": "com.passwordmanager.native",
  "description": "Password Manager Native Host",
  "path": "",
  "type": "stdio",
  "allowed_origins": [
    "chrome-extension://YOUR_EXTENSION_ID/"
  ]
}
```

Note: The `path` field must be filled with the absolute path to the native messaging host executable. The `allowed_origins` must use the actual extension ID after loading.

- [ ] **Step 3: Create background service worker**

```javascript
// extension/background.js
let nativePort = null

function connectNative() {
  nativePort = chrome.runtime.connectNative('com.passwordmanager.native')

  nativePort.onMessage.addListener((message) => {
    // Forward response back to popup
    chrome.runtime.sendMessage(message)
  })

  nativePort.onDisconnect.addListener(() => {
    console.log('Native host disconnected:', chrome.runtime.lastError)
    nativePort = null
  })
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'query') {
    if (!nativePort) connectNative()
    nativePort.postMessage(message)
  }
  if (message.type === 'fill') {
    // Forward fill command to active tab's content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, message)
      }
    })
  }
})
```

- [ ] **Step 4: Commit**

```bash
mkdir -p extension/popup extension/native-messaging
git add extension/
git commit -m "feat: add Chrome extension manifest and background script"
```

---

### Task 13: Chrome Extension — Content Script + Popup

**Files:**
- Create: `extension/content.js`
- Create: `extension/popup/popup.html`
- Create: `extension/popup/popup.js`
- Create: `extension/popup/popup.css`

- [ ] **Step 1: Create content script**

```javascript
// extension/content.js

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'fill') {
    fillCredentials(message.username, message.password)
    sendResponse({ success: true })
  }
})

function fillCredentials(username, password) {
  // Find username/email inputs
  const usernameSelectors = [
    'input[type="email"]',
    'input[type="text"][name*="user"]',
    'input[type="text"][name*="email"]',
    'input[type="text"][name*="login"]',
    'input[type="text"][autocomplete="username"]',
    'input[type="text"]'
  ]

  // Find password inputs
  const passwordSelectors = [
    'input[type="password"]'
  ]

  let usernameInput = null
  for (const selector of usernameSelectors) {
    const inputs = document.querySelectorAll(selector)
    if (inputs.length > 0) {
      usernameInput = inputs[0]
      break
    }
  }

  let passwordInput = null
  for (const selector of passwordSelectors) {
    const inputs = document.querySelectorAll(selector)
    if (inputs.length > 0) {
      passwordInput = inputs[0]
      break
    }
  }

  if (usernameInput) {
    setInputValue(usernameInput, username)
  }
  if (passwordInput) {
    setInputValue(passwordInput, password)
  }
}

function setInputValue(input, value) {
  // Use native input setter to trigger React/Vue/Angular change detection
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype, 'value'
  ).set
  nativeInputValueSetter.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
```

- [ ] **Step 2: Create popup HTML**

```html
<!-- extension/popup/popup.html -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <link rel="stylesheet" href="popup.css" />
</head>
<body>
  <div class="popup">
    <h1 class="title">Password Manager</h1>
    <div id="status" class="status"></div>
    <div id="entries" class="entries"></div>
  </div>
  <script src="popup.js"></script>
</body>
</html>
```

- [ ] **Step 3: Create popup CSS**

```css
/* extension/popup/popup.css */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  width: 350px;
  min-height: 200px;
  max-height: 400px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #1a1a2e;
  color: #eee;
}

.popup {
  padding: 16px;
}

.title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}

.status {
  font-size: 13px;
  color: #aaa;
  text-align: center;
  padding: 20px 0;
}

.entry-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.15s;
}

.entry-item:hover {
  background: #16213e;
}

.entry-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #0f3460;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 14px;
  color: #53a8b6;
}

.entry-info {
  flex: 1;
  min-width: 0;
}

.entry-title {
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.entry-username {
  font-size: 12px;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

- [ ] **Step 4: Create popup JS**

```javascript
// extension/popup/popup.js
const statusEl = document.getElementById('status')
const entriesEl = document.getElementById('entries')

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  return tab
}

function getDomain(url) {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

function matchesDomain(entryUrl, tabDomain) {
  if (!entryUrl || !tabDomain) return false
  const entryDomain = getDomain(entryUrl)
  if (!entryDomain) return false
  return tabDomain === entryDomain || tabDomain.endsWith('.' + entryDomain)
}

async function init() {
  const tab = await getCurrentTab()
  const tabDomain = getDomain(tab?.url)

  if (!tabDomain) {
    statusEl.textContent = 'Cannot detect current website'
    return
  }

  statusEl.textContent = 'Loading entries...'

  // Query native host for entries
  chrome.runtime.sendMessage(
    { type: 'query', domain: tabDomain },
    (response) => {
      if (chrome.runtime.lastError) {
        statusEl.textContent = 'Cannot connect to Password Manager app. Is it running?'
        return
      }

      if (!response || !response.entries || response.entries.length === 0) {
        statusEl.textContent = `No entries found for ${tabDomain}`
        return
      }

      // Filter entries matching current domain
      const matched = response.entries.filter(e => matchesDomain(e.url, tabDomain))

      if (matched.length === 0) {
        statusEl.textContent = `No entries found for ${tabDomain}`
        return
      }

      statusEl.style.display = 'none'
      entriesEl.innerHTML = ''

      matched.forEach(entry => {
        const item = document.createElement('div')
        item.className = 'entry-item'
        item.innerHTML = `
          <div class="entry-icon">${entry.title.charAt(0).toUpperCase()}</div>
          <div class="entry-info">
            <div class="entry-title">${entry.title}</div>
            <div class="entry-username">${entry.username}</div>
          </div>
        `
        item.addEventListener('click', () => {
          chrome.runtime.sendMessage({
            type: 'fill',
            username: entry.username,
            password: entry.password
          })
          window.close()
        })
        entriesEl.appendChild(item)
      })
    }
  )
}

init()
```

- [ ] **Step 5: Test extension loading**

1. Open Chrome → `chrome://extensions`
2. Enable "Developer mode"
3. Click "Load unpacked" → select the `extension/` folder
4. Note the extension ID from the card
5. Update `extension/native-messaging/host.json` with the real extension ID in `allowed_origins`

- [ ] **Step 6: Commit**

```bash
git add extension/
git commit -m "feat: add content script, popup UI, and domain matching"
```

---

### Task 14: Native Messaging Host (Electron Bridge)

**Files:**
- Create: `src/main/native-host.ts`
- Modify: `src/main/index.ts`

- [ ] **Step 1: Implement native messaging host in main process**

The native messaging host is a separate entry point that reads/writes JSON messages on stdin/stdout. Create it as a companion script to the Electron app.

```typescript
// src/main/native-host.ts
import { DatabaseManager } from './database'
import { VaultManager } from './vault'
import { join } from 'path'
import { app } from 'electron'

// Native messaging protocol: 4-byte length prefix + JSON
function readMessage(): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let totalLength = 0

    process.stdin.on('data', (chunk: Buffer) => {
      chunks.push(chunk)
      totalLength += chunk.length

      if (totalLength >= 4) {
        const header = Buffer.concat(chunks).slice(0, 4)
        const messageLength = header.readUInt32LE(0)

        if (totalLength >= 4 + messageLength) {
          const fullBuffer = Buffer.concat(chunks)
          const json = fullBuffer.slice(4, 4 + messageLength).toString('utf8')
          resolve(JSON.parse(json))
        }
      }
    })

    process.stdin.on('error', reject)
    process.stdin.on('end', () => reject(new Error('stdin closed')))
  })
}

function sendMessage(message: any): void {
  const json = JSON.stringify(message)
  const buffer = Buffer.from(json, 'utf8')
  const header = Buffer.alloc(4)
  header.writeUInt32LE(buffer.length, 0)
  process.stdout.write(Buffer.concat([header, buffer]))
}

async function main() {
  const dbPath = join(app.getPath('userData'), 'vault.db')
  const db = new DatabaseManager(dbPath)
  const vault = new VaultManager(db)

  // Auto-unlock with stored session (for MVP, require the app to be unlocked)
  // In production, this would use a shared session mechanism

  while (true) {
    try {
      const message = await readMessage()

      if (message.type === 'query') {
        const status = vault.getStatus()
        if (!status.unlocked) {
          sendMessage({ type: 'error', message: 'Vault is locked' })
          continue
        }
        const entries = await vault.listEntries()
        sendMessage({ type: 'entries', entries })
      }
    } catch (err) {
      break
    }
  }

  db.close()
}

main()
```

- [ ] **Step 2: Add native host entry to build config**

Update `electron.vite.config.ts` to also build the native host:

```typescript
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'src/main/index.ts'),
          'native-host': resolve(__dirname, 'src/main/native-host.ts')
        }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/preload/index.ts') }
      }
    }
  },
  renderer: {
    plugins: [react()],
    root: resolve(__dirname, 'src/renderer'),
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'src/renderer/index.html') }
      }
    }
  }
})
```

- [ ] **Step 3: Update native-messaging host.json path**

Set the `path` field in `extension/native-messaging/host.json` to point to the built native-host script. This varies by platform:

- **Windows**: `C:\\path\\to\\out\\main\\native-host.js` (run with `node`)
- **macOS/Linux**: `/path/to/out/main/native-host.js` (run with `node`)

Since the native host needs to be run with Node.js, create a wrapper script:

```bash
# For Windows, create native-host.cmd
# For macOS/Linux, create native-host.sh
```

- [ ] **Step 4: Commit**

```bash
git add src/main/native-host.ts electron.vite.config.ts
git commit -m "feat: add native messaging host for Chrome extension bridge"
```

---

### Task 15: End-to-End Verification

- [ ] **Step 1: Build the project**

```bash
npm run build
```

Expected: Build completes without errors.

- [ ] **Step 2: Run the full app flow**

```bash
npm run dev
```

Manual verification checklist:
- [ ] App opens to Unlock page
- [ ] Create master password works
- [ ] Vault list is empty
- [ ] Add a new entry (GitHub) with title, username, password, URL
- [ ] Entry appears in list
- [ ] Click entry → details show correctly
- [ ] Password is masked by default
- [ ] Show button reveals password
- [ ] Copy button copies to clipboard
- [ ] Edit entry → save → changes reflected
- [ ] Search works
- [ ] Delete entry works
- [ ] Lock button works → returns to unlock page
- [ ] Unlock with correct password works
- [ ] Unlock with wrong password shows error
- [ ] Settings → change password works
- [ ] New password unlocks vault, old password doesn't

- [ ] **Step 3: Test Chrome extension**

1. `npm run build`
2. Load `extension/` as unpacked in Chrome
3. Configure native messaging host
4. Open a site with a login form (e.g., github.com)
5. Click extension icon
6. Verify entries appear (or connection error if native host not fully wired)

- [ ] **Step 4: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: end-to-end verification complete"
```
