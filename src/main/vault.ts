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
