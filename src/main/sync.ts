import { DatabaseManager } from './database'
import { createClient, WebDAVClient } from 'webdav'
import fs from 'fs'
import type { SyncConfig, SyncStatus, SyncResult } from '../shared/types'

export class SyncManager {
  private db: DatabaseManager
  private dbPath: string
  private config: SyncConfig | null = null
  private client: WebDAVClient | null = null

  constructor(db: DatabaseManager, dbPath: string) {
    this.db = db
    this.dbPath = dbPath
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
    this.client = createClient(config.serverUrl, {
      username: config.username,
      password: config.appPassword
    })
  }

  clearConfig(): void {
    this.db.setConfig('sync_server_url', '')
    this.db.setConfig('sync_username', '')
    this.db.setConfig('sync_app_password', '')
    this.config = null
    this.client = null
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
