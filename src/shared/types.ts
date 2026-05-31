// === Sync Types ===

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
  SETTINGS_CHANGE_PASSWORD: 'settings:changeMasterPassword',
  QUICKPANEL_FILL_PASSWORD: 'quickpanel:fillPassword',
  QUICKPANEL_FILL_USERNAME: 'quickpanel:fillUsername',
  SYNC_CONFIGURE: 'sync:configure',
  SYNC_TEST: 'sync:test',
  SYNC_UPLOAD: 'sync:upload',
  SYNC_DOWNLOAD: 'sync:download',
  SYNC_EXPORT_JSON: 'sync:exportJson',
  SYNC_STATUS: 'sync:status',
  SYNC_CLEAR_CONFIG: 'sync:clearConfig'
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
  quickPanelFillPassword(id: string): Promise<{ success: boolean; method: string }>
  quickPanelFillUsername(id: string): Promise<{ success: boolean; method: string }>
  syncConfigure(config: SyncConfig): Promise<void>
  syncTest(): Promise<SyncResult>
  syncUpload(): Promise<SyncResult>
  syncDownload(): Promise<SyncResult>
  syncExportJson(path: string): Promise<SyncResult>
  syncStatus(): Promise<SyncStatus>
  syncClearConfig(): Promise<void>
}
