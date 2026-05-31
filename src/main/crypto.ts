import { randomBytes, createCipheriv, createDecipheriv } from 'crypto'
import argon2 from 'argon2'

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB
  timeCost: 3,
  parallelism: 4,
  hashLength: 32
}

export function generateSalt(): string {
  return randomBytes(32).toString('base64')
}

export function generateNonce(): string {
  return randomBytes(12).toString('base64')
}

export async function deriveKey(password: string, salt: string): Promise<Buffer> {
  const saltBuffer = Buffer.from(salt, 'base64')
  return argon2.hash(password, {
    ...ARGON2_OPTIONS,
    salt: saltBuffer,
    raw: true
  }) as Promise<Buffer>
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const key = await deriveKey(password, salt)
  return key.toString('base64')
}

export async function verifyPassword(
  password: string,
  storedHash: string,
  salt: string
): Promise<boolean> {
  const key = await deriveKey(password, salt)
  return key.toString('base64') === storedHash
}

export function encrypt(plaintext: string, key: Buffer, nonce: string): string {
  const nonceBuffer = Buffer.from(nonce, 'base64')
  const cipher = createCipheriv('aes-256-gcm', key, nonceBuffer)
  let encrypted = cipher.update(plaintext, 'utf8', 'base64')
  encrypted += cipher.final('base64')
  const authTag = cipher.getAuthTag().toString('base64')
  return encrypted + ':' + authTag
}

export function decrypt(ciphertext: string, key: Buffer, nonce: string): string {
  const [encData, authTagB64] = ciphertext.split(':')
  const nonceBuffer = Buffer.from(nonce, 'base64')
  const authTag = Buffer.from(authTagB64, 'base64')
  const decipher = createDecipheriv('aes-256-gcm', key, nonceBuffer)
  decipher.setAuthTag(authTag)
  let decrypted = decipher.update(encData, 'base64', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}
