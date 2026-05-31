# Password Manager MVP — Design Spec

## Overview

A local-first password manager built with Electron + React, featuring AES-256-GCM encryption with Argon2id key derivation, and a Chrome extension for browser autofill.

## Architecture

Three independent processes communicating via IPC and Native Messaging:

```
┌─────────────────────────────────────────────┐
│                 Electron App                │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│  │ Renderer │  │  Main    │  │  Preload  │ │
│  │ React +  │◄─┤  Process │◄─┤  (IPC     │ │
│  │ Tailwind │  │          │  │  Bridge)  │ │
│  └──────────┘  └────┬─────┘  └───────────┘ │
│                     │                        │
│              ┌──────┴──────┐                 │
│              │   SQLite    │                 │
│              │  (加密数据)  │                 │
│              └─────────────┘                 │
└─────────────────────────────────────────────┘
          ▲
          │ Native Messaging
┌─────────┴───────────┐
│   Chrome Extension  │
│   (Manifest V3)     │
│   Content Script +  │
│   Popup UI          │
└─────────────────────┘
```

## Data Model

### SQLite Tables

```sql
-- Crypto configuration (created once when vault is initialized)
CREATE TABLE crypto_config (
  key   TEXT PRIMARY KEY,  -- 'salt', 'argon2_params'
  value TEXT NOT NULL
);

-- Encrypted vault entries
CREATE TABLE vault_entries (
  id          TEXT PRIMARY KEY,   -- UUID
  title       TEXT NOT NULL,      -- display name, e.g. "GitHub"
  username    TEXT NOT NULL,      -- encrypted (Base64)
  password    TEXT NOT NULL,      -- encrypted (Base64)
  url         TEXT,               -- plaintext, used for domain matching
  notes       TEXT,               -- encrypted (Base64)
  nonce       TEXT NOT NULL,      -- Base64-encoded IV, unique per entry
  created_at  INTEGER NOT NULL,   -- Unix timestamp ms
  updated_at  INTEGER NOT NULL    -- Unix timestamp ms
);
```

### Encryption Flow

```
master password + salt → Argon2id → 256-bit derived key
derived key + nonce (per entry) → AES-256-GCM(plaintext) → ciphertext (Base64)
```

- `salt` is generated once during vault creation, stored in `crypto_config`
- Each entry has a unique `nonce` (random 12 bytes)
- Master password verification: Argon2id(input, stored_salt) → compare hash with stored verification hash

### Argon2id Parameters (MVP defaults)

- memory: 64 MB
- iterations: 3
- parallelism: 4
- hash length: 32 bytes

## Electron App

### Main Process Modules

| Module | Responsibility |
|--------|---------------|
| `crypto.ts` | Argon2id key derivation, AES-256-GCM encrypt/decrypt, salt/nonce generation |
| `database.ts` | SQLite connection, table initialization, CRUD operations |
| `vault.ts` | Business logic: unlock, lock, add/edit/delete entries, search |
| `ipc.ts` | Register all IPC handlers, expose API to renderer via preload |

### IPC API Surface

```typescript
// Vault lifecycle
vault:create    (masterPassword: string) => void
vault:unlock    (masterPassword: string) => boolean
vault:lock      () => void
vault:status    () => { initialized: boolean, unlocked: boolean }

// Entry CRUD
entry:list      () => Entry[]
entry:get       (id: string) => Entry | null
entry:create    (data: EntryInput) => Entry
entry:update    (id: string, data: EntryInput) => Entry
entry:delete    (id: string) => void
entry:search    (query: string) => Entry[]

// Settings
settings:changeMasterPassword (old: string, newPwd: string) => boolean
```

### Renderer Pages (4 pages)

1. **Unlock Page** — Master password input. First-time setup creates the master password.
2. **Vault List** — Search bar + scrollable list of entries (title, username, URL favicon placeholder).
3. **Entry Detail/Edit** — View/edit a single entry. Password masked by default, with show/copy buttons. Copy clears clipboard after 30 seconds.
4. **Settings** — Change master password.

### Security Rules

- `contextIsolation: true`, `nodeIntegration: false`
- Master password exists only in memory, never written to disk
- Clipboard auto-clear after 30 seconds on password copy
- Renderer cannot access SQLite directly — all data through IPC
- Lock on window close / idle timeout (future enhancement)

## Chrome Extension

### Communication: Native Messaging

The extension communicates with the Electron app via Chrome Native Messaging. A native messaging host manifest is registered at install time.

### Components

| Component | Role |
|-----------|------|
| `background.js` (Service Worker) | Maintains native connection, routes messages |
| `content.js` | Injected into pages, detects login forms (`<input type="password">`), performs autofill |
| `popup.html/js` | Click extension icon → show matched entries for current domain |

### Autofill Flow

```
1. User navigates to a login page
2. User clicks extension icon
3. popup.js gets current tab URL
4. popup → background → Native Host: query entries matching domain
5. Native Host returns matching entries
6. popup displays list, user selects one
7. popup → background → content script: inject username + password
8. content script finds <input> fields and fills values
```

### Domain Matching Strategy (MVP)

- Store the domain portion of the URL (strip protocol, path, query)
- Match against current tab's domain:
  - Exact match: `github.com` === `github.com`
  - Subdomain match: `login.github.com` contains `github.com`
- No fuzzy matching in MVP

## Tech Stack

```
Runtime:       Electron
UI:            React 18 + Tailwind CSS + shadcn/ui
Database:      better-sqlite3
Encryption:    argon2 (npm) + Node.js crypto (AES-256-GCM)
Build:         electron-vite + TypeScript
Extension:     Chrome Manifest V3 + Native Messaging
```

## Project Structure

```
password-manager/
├── src/
│   ├── main/                    # Electron Main Process
│   │   ├── index.ts             # Entry point, create window
│   │   ├── crypto.ts            # Encryption/decryption
│   │   ├── database.ts          # SQLite operations
│   │   ├── vault.ts             # Business logic
│   │   └── ipc.ts               # IPC handlers
│   ├── renderer/                # React UI
│   │   ├── App.tsx
│   │   ├── pages/
│   │   │   ├── Unlock.tsx
│   │   │   ├── VaultList.tsx
│   │   │   ├── EntryDetail.tsx
│   │   │   └── Settings.tsx
│   │   └── components/
│   ├── preload/                 # IPC Bridge
│   │   └── index.ts
│   └── shared/                  # Shared types
│       └── types.ts
├── extension/                   # Chrome Extension
│   ├── manifest.json
│   ├── background.js
│   ├── content.js
│   ├── popup/
│   │   ├── popup.html
│   │   └── popup.js
│   └── native-messaging/
│       └── host.json
├── package.json
├── electron.vite.config.ts
└── tsconfig.json
```

## Out of Scope (MVP)

- Multi-device sync
- Browser autofill for non-Chrome browsers
- Password strength analysis / Watchtower
- Secure notes, credit cards, identity entries
- Auto-save new passwords from login forms
- Folders / tags / categories
- Import/export
- Biometric unlock
- TOTP / 2FA code storage
