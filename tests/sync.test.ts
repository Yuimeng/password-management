import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { SyncManager } from '../src/main/sync'
import { DatabaseManager } from '../src/main/database'

describe('SyncManager', () => {
  let db: DatabaseManager
  let sync: SyncManager

  beforeEach(() => {
    db = new DatabaseManager(':memory:')
    sync = new SyncManager(db, ':memory:')
  })

  afterEach(() => {
    db.close()
  })

  it('should initialize with unconfigured status', () => {
    const status = sync.getStatus()
    expect(status.configured).toBe(false)
    expect(status.lastSync).toBeUndefined()
  })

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
})
