import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { DatabaseManager } from '../../src/main/database'

describe('DatabaseManager', () => {
  let db: DatabaseManager

  beforeEach(() => {
    db = new DatabaseManager(':memory:')
  })

  afterEach(() => {
    db.close()
  })

  it('initializes tables on construction', () => {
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
