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
