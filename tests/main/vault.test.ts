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

    vault.lock()
    const unlocked = await vault.unlock('new-password')
    expect(unlocked).toBe(true)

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
