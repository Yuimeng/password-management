# Cloud Sync with Jianguo WebDAV — Design Spec

## Overview

Add cloud synchronization functionality to the password manager using Jianguo (坚果云) WebDAV service. This enables users to backup their encrypted vault to the cloud and sync across multiple devices.

## Requirements

- **Cloud Storage**: Jianguo WebDAV (https://dav.jianguoyun.com/dav/)
- **Sync Strategy**: Manual sync (user-triggered upload/download)
- **Encryption**: Upload locally encrypted data directly (AES-256-GCM + Argon2id)
- **Export Format**: SQLite database (primary) + JSON export (backup/debug)
- **Conflict Resolution**: Timestamp-based, keep latest version
- **UI**: First-time setup wizard, configuration in Settings page

## Architecture

```
┌─────────────────────────────────────────────┐
│                 Electron App                │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│  │ Renderer │  │  Main    │  │  Preload  │ │
│  │          │◄─┤  Process │◄─┤           │ │
│  └──────────┘  └────┬─────┘  └───────────┘ │
│                     │                        │
│              ┌──────┴──────┐                 │
│              │   SQLite    │                 │
│              └─────────────┘                 │
│                     │                        │
│              ┌──────┴──────┐                 │
│              │  SyncManager│                 │
│              │  (新增)      │                 │
│              └──────┬──────┘                 │
└─────────────────────┼───────────────────────┘
                      │ WebDAV (HTTPS)
              ┌───────┴───────┐
              │   坚果云      │
              │   WebDAV      │
              └───────────────┘
```

### New Modules

| Module | Responsibility |
|--------|---------------|
| `sync.ts` | SyncManager class: WebDAV communication, upload/download, conflict resolution |
| `sync-ipc.ts` | IPC handlers for sync operations |

## Sync Flow

### Upload Flow

```
User clicks "Upload to Cloud"
  → Lock database (prevent concurrent modifications)
  → Copy current SQLite file to temp directory
  → Upload to Jianguo /password-manager/vault.db
  → Record upload timestamp to local config
  → Unlock database
  → Show success message
```

### Download Flow

```
User clicks "Download from Cloud"
  → Download vault.db from Jianguo to temp directory
  → Compare local and cloud updated_at timestamps
  → If cloud is newer:
      → Close local database connection
      → Replace local database file
      → Reopen database connection
      → Refresh UI
  → If local is newer: Prompt user to confirm overwrite
  → If same: Prompt "Data is already up to date"
```

### JSON Export

```
User clicks "Export JSON"
  → Read all encrypted entries
  → Export as JSON format (includes encrypted data, nonce, timestamps)
  → Save to user-selected directory
  → Filename: password-manager-export-YYYY-MM-DD.json
```

## Conflict Resolution

### Timestamp Comparison Logic

```typescript
// Compare max updated_at between local and cloud databases
const localMax = Math.max(...localEntries.map(e => e.updated_at))
const cloudMax = Math.max(...cloudEntries.map(e => e.updated_at))

if (cloudMax > localMax) {
  // Cloud is newer, overwrite local
} else if (localMax > cloudMax) {
  // Local is newer, prompt user to confirm upload
} else {
  // Same, no sync needed
}
```

### Conflict Handling Flow

1. Download cloud database to temp file
2. Compare max `updated_at` between both databases
3. If cloud is newer: Replace local database directly
4. If local is newer: Show dialog "Local data is newer, overwrite cloud?"
5. If same: Show "Data is already up to date"

### Edge Cases

- **First sync**: Upload local database directly
- **Cloud file not exists**: Create and upload local database
- **Network error**: Show error message, keep local data unchanged
- **Database corruption**: Keep the intact version, show recovery message

## UI Design

### First-Time Sync Setup Wizard

```
User clicks "Sync" button (first time)
  → Show configuration dialog
  → Display Jianguo WebDAV setup instructions
  → Input: Server URL (default: https://dav.jianguoyun.com/dav/)
  → Input: Username (Jianguo account)
  → Input: App password (Jianguo-generated app-specific password)
  → [Test Connection] button
  → [Save] [Cancel]
```

### Settings Page - New "Cloud Sync" Section

```
Cloud Sync Configuration
├── Server URL: https://dav.jianguoyun.com/dav/
├── Username: user@example.com
├── App Password: ••••••••
├── [Test Connection] [Clear Config]
└── Sync Status: Last synced: 2026-05-30 14:30
```

### Sync Button Location

- In VaultList page top toolbar
- Icon: Cloud + arrows
- Status indicator: Syncing (rotation animation), Success (green), Failed (red)

### Sync Dialog (After Configuration)

```
Cloud Sync
├── [Upload to Cloud] - Upload local data to Jianguo
├── [Download from Cloud] - Download data from Jianguo to overwrite local
├── [Export JSON] - Export encrypted data as JSON
└── [Sync Settings] - Jump to Settings page
```

## JSON Export Format

```json
{
  "version": "1.0",
  "exportedAt": "2026-05-30T14:30:00Z",
  "app": "password-manager",
  "encryption": {
    "algorithm": "AES-256-GCM",
    "kdf": "Argon2id",
    "salt": "base64-encoded-salt"
  },
  "entries": [
    {
      "id": "uuid",
      "title": "GitHub",
      "username": "base64-encrypted",
      "password": "base64-encrypted",
      "url": "github.com",
      "notes": "base64-encrypted",
      "nonce": "base64-nonce",
      "createdAt": 1717074600000,
      "updatedAt": 1717074600000
    }
  ]
}
```

### Design Points

- Includes encryption metadata (algorithm, KDF, salt) for future decryption
- All sensitive fields remain encrypted
- Includes complete timestamps for debugging
- JSON format便于导入到其他工具

## Error Handling

### Network Errors

```
Network error:
  → Show "Network connection failed, please check network settings"
  → Keep local data unchanged
```

### Authentication Errors

```
Authentication failed:
  → Show "Username or app password incorrect"
  → Guide user to reconfigure
```

### File Not Found (First Sync)

```
File not exists:
  → Auto-create cloud file
  → Upload local database
```

### Database Corruption

```
Database corruption detected:
  → Compare local and cloud database integrity
  → Keep the intact version
  → Show "Data corruption detected, recovered to [local/cloud] version"
```

### Concurrent Conflict

```
During sync:
  → Lock database
  → Prevent user modifications
```

## Dependencies

- `webdav` - WebDAV client library for Node.js
- `node-fetch` or built-in `fetch` - HTTP requests

## Testing Strategy

### Unit Tests

- WebDAV client connection, authentication, upload/download
- Timestamp comparison logic
- JSON export format validation

### Integration Tests

- Complete sync flow (upload → download → verify)
- First-time configuration wizard flow
- Conflict resolution scenarios

### Manual Tests

- Actual Jianguo account testing
- Multi-device sync scenarios
- Network exception recovery

## IPC API Extensions

```typescript
// Sync operations
sync:configure  (config: SyncConfig) => void
sync:test       () => { success: boolean, error?: string }
sync:upload     () => { success: boolean, error?: string }
sync:download   () => { success: boolean, error?: string }
sync:exportJson (path: string) => { success: boolean, error?: string }
sync:status     () => { configured: boolean, lastSync?: number }
sync:clearConfig () => void
```

## Project Structure Extensions

```
src/main/
├── sync.ts              # SyncManager class
├── sync-ipc.ts          # Sync IPC handlers
└── ...existing files

src/renderer/
├── components/
│   ├── SyncDialog.tsx   # Sync dialog component
│   └── SyncButton.tsx   # Sync button with status
└── pages/
    └── Settings.tsx     # Extended with cloud sync section
```

## Out of Scope

- Automatic sync on data change
- Real-time sync
- Multiple cloud storage backends
- Incremental sync (only sync changes)
- Biometric authentication for cloud access
- Two-factor authentication integration