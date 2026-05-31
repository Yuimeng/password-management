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
