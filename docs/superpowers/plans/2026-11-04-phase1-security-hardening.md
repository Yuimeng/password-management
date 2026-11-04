# 第一阶段：安全止血 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 消除三个致命安全缺陷——存储的校验值等同加密密钥、本地 HTTP API 无鉴权且 CORS 通配、AES-GCM 同行内复用 nonce——并让旧数据库无损升级。

**Architecture:** 从 Argon2id 根密钥经 HKDF-SHA256 派生出两把用途隔离的子密钥（域标签 `pm:enc:v1` / `pm:ver:v1`）。加密子密钥只留在 `VaultManager` 内存中；校验子密钥再经一次 Argon2id 编码后落盘，磁盘上不再存在可直接解密条目的材料。密文格式升级为自描述信封 `pm1:<nonce>:<ciphertext>:<tag>`，每个字段独立随机 nonce，旧格式按 `enc_version` 分支兼容解密。本地 HTTP 通路改为「每次启动生成的内存 token + 强制 Origin 白名单」，且默认只返回元数据，明文密码必须按 id 单独取用。

**Tech Stack:** Electron 40 · TypeScript 6 · better-sqlite3 12（内置 SQLite 3.53.1）· argon2 0.44 · Node `crypto`（`hkdfSync` / `randomBytes` / `timingSafeEqual`）· vitest 4 · Chrome MV3 扩展

## Global Constraints

- Node.js ≥ 22 运行测试（`crypto.hkdfSync` 需要）；当前环境 Node v24.15.0 / ABI 137。
- 不得新增任何 npm 依赖；全部密码学能力使用 Node 内置 `crypto` 与现有 `argon2`。
- Argon2id 参数保持不变，逐字复制：`memoryCost: 65536`、`timeCost: 3`、`parallelism: 4`、`hashLength: 32`、`type: argon2.argon2id`。
- 加密算法保持 AES-256-GCM，密钥 32 字节，nonce 12 字节（`randomBytes(12)`）。
- 主进程 ↔ 渲染进程的既有 IPC 通道名**不得修改**；只允许新增通道。
- 数据库 schema 升级必须走 `PRAGMA user_version`，且旧库升级后条目必须仍可解密。
- 测试文件位置沿用现有约定：`tests/main/*.test.ts`、`tests/sync.test.ts`。
- 代码注释与 commit message 用英文；UI 文案保持英文（与现有界面一致）。
- 每个 Task 一次 commit，Conventional Commits 格式。

> ⚠️ **原生模块 ABI 切换（贯穿全程，务必记住）**
> `better-sqlite3` 与 `argon2` 是原生模块，**同一份 `.node` 文件无法同时被 Node 和 Electron 加载**。
> - 跑 `pnpm test` 前需要 `pnpm rebuild:node`（面向 Node ABI 137）
> - 跑 `pnpm dev` / `pnpm build` 前需要 `pnpm rebuild:electron`（面向 Electron ABI 143）
> 忘记切换会出现 `NODE_MODULE_VERSION` 不匹配。本计划中每个需要切换的地方都会显式标注。

---

## 背景：三个缺陷与修复后的不变量（实施者必读）

**缺陷 1 —— 校验值即密钥。** `src/main/crypto.ts:29-32` 的 `hashPassword()` 直接返回 `deriveKey()` 的 Base64 结果；`src/main/vault.ts:39` 把它写进 `crypto_config` 表的 `password_hash` 行。攻击者拿到 `vault.db` 文件即可把该值当 AES 密钥直接解密全部条目，主密码完全不参与。

**缺陷 2 —— HTTP 旁路无鉴权。** `src/main/index.ts:97` 设置 `Access-Control-Allow-Origin: *`，`/entries` 直接返回含明文密码的完整条目。任何网页在保险库解锁期间都能静默 `fetch('http://127.0.0.1:18945/entries')` 拿走全部凭据。

**缺陷 3 —— GCM nonce 复用。** `src/main/vault.ts:101-113` 对 `username`/`password`/`notes` 三个字段使用同一个 nonce 和同一把密钥。GCM 在 nonce 复用下会泄露明文异或关系，并使认证性失效。

修复后必须成立的三条不变量：

1. 磁盘上不存在能直接解密条目的材料——加密密钥只存在于进程内存。
2. 每个字段的每条密文都带自己独立的随机 nonce。
3. 本地 HTTP 通路的每个敏感请求都必须同时通过 token 与 Origin 校验，且列表接口不返回明文密码。

## 文件结构

| 文件 | 动作 | 职责 |
|---|---|---|
| `vitest.config.ts` | **新建** | 测试入口配置（当前仓库缺失） |
| `src/main/crypto.ts` | 重写 | 纯密码学原语：双密钥派生、带 nonce 的加解密、信封编解码 |
| `src/main/database.ts` | 修改 | `user_version` 迁移、事务辅助、`setConfigMany`、`enc_version` 列 |
| `src/main/vault.ts` | 修改 | 密钥生命周期改持 `VaultKeys`；字段级 nonce；旧格式透明解密 |
| `src/main/api-server.ts` | **新建** | 本地 HTTP 服务：token 签发/校验、Origin 白名单、路由 |
| `src/main/index.ts` | 修改 | 移除内联 HTTP server，改为装配 `ApiServer` |
| `src/main/ipc.ts` | 修改 | 新增 `EXTENSION_TOKEN` 通道 |
| `src/shared/types.ts` | 修改 | `VaultEntryRow.enc_version`、`IPC.EXTENSION_TOKEN`、`PasswordManagerAPI.extensionToken` |
| `src/preload/index.ts` | 修改 | 新增 `extensionToken()` |
| `extension/manifest.json` | 修改 | 增加 `storage` 权限 |
| `extension/background.js` | 重写 | 携带 bearer token；元数据接口 + 按需取凭据 |
| `extension/content.js` | 修改 | 点击时按 id 拉取凭据；`textContent` 替代 `innerHTML` |
| `extension/popup/popup.js` | 修改 | 同上 |
| `tests/main/crypto.test.ts` | 重写 | 新原语与信封格式 |
| `tests/main/database.test.ts` | 修改 | 迁移、事务、`enc_version` 默认值 |
| `tests/main/vault.test.ts` | 修改 | 磁盘无解密材料、字段级 nonce、旧格式兼容 |
| `tests/main/api-server.test.ts` | **新建** | token / Origin / 路由鉴权 |

---

### Task 0: 建立可运行的测试基线

**Files:**
- Create: `vitest.config.ts`
- Modify: `package.json`（新增 `typecheck` 脚本）

**Interfaces:**
- Consumes: 无
- Produces: `pnpm test` 在 Node 24 下全绿；`pnpm typecheck` 可执行

**为什么先做这个：** 当前 `better-sqlite3`/`argon2` 是按 Electron ABI 143 编译的，Node 24（ABI 137）加载失败，`vitest run` 有 29 个用例失败全部源于此。没有可信基线，后续 TDD 无从谈起。

- [ ] **Step 1: 新建 `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Argon2id at 64MB/3 passes costs ~150-300ms per derivation; several tests
    // derive multiple times, so keep a generous ceiling.
    testTimeout: 30000,
    hookTimeout: 30000
  }
})
```

- [ ] **Step 2: 重建原生模块以匹配 Node ABI**

```bash
pnpm rebuild:node
```

- [ ] **Step 3: 验证原生模块可加载**

```bash
node -e "const D=require('better-sqlite3'); const d=new D(':memory:'); console.log('sqlite', d.prepare('select sqlite_version() v').get().v); d.close(); require('argon2'); console.log('argon2 ok')"
```

Expected 输出：
```
sqlite 3.53.1
argon2 ok
```

若 `pnpm rebuild:node` 因缺少 node-gyp 工具链失败，改用 `pnpm exec electron-rebuild -f -w better-sqlite3,argon2` 后重跑上面的验证。若仍失败，**停下来向用户报告**，不要继续后续 Task。

- [ ] **Step 4: 跑测试，确认基线全绿**

```bash
pnpm test
```

Expected: `Test Files  4 passed (4)` / `Tests  38 passed (38)`。

- [ ] **Step 5: 新增 typecheck 脚本**

修改 `package.json` 的 `scripts`，在 `"test"` 行后插入一行：

```json
    "typecheck": "tsc --noEmit -p tsconfig.json",
```

- [ ] **Step 6: 记录当前类型错误基线**

```bash
pnpm typecheck
```

Expected: 失败，共 6 条错误：`src/main/sync.ts:124`、`src/renderer/components/EntryCard.tsx:2`、`src/renderer/components/SyncDialog.tsx:75`、`src/renderer/main.tsx:4`、`src/renderer/pages/EntryDetail.tsx:4`、`src/renderer/pages/VaultList.tsx:4`。

这 6 条属第三阶段处理。本阶段的目标是**不新增**错误。把这个数字（6）记下来，Task 6 会用它做回归对照。

- [ ] **Step 7: Commit**

```bash
git add vitest.config.ts package.json
git commit -m "chore: add vitest config and typecheck script, establish green test baseline"
```

---

### Task 1: 重写密码学原语（双密钥派生 + 自描述密文信封）

**Files:**
- Modify: `src/main/crypto.ts`（整文件替换）
- Test: `tests/main/crypto.test.ts`（整文件替换）

**Interfaces:**
- Consumes: 无
- Produces:
  - `interface VaultKeys { encKey: Buffer; verifier: string }`
  - `deriveVaultKeys(masterPassword: string, salt: string): Promise<VaultKeys>`
  - `verifyMasterPassword(masterPassword: string, storedVerifier: string, salt: string): Promise<boolean>`
  - `encryptField(plaintext: string, key: Buffer): string` → `pm1:<nonceB64>:<cipherB64>:<tagB64>`
  - `decryptField(payload: string, key: Buffer, legacyNonce?: string): string`
  - `generateSalt(): string`、`generateNonce(): string`（保留）
- 移除: `deriveKey`、`hashPassword`、`verifyPassword`、`encrypt`、`decrypt`（旧 API 无其他调用方，`vault.ts` 在本 Task 之后由 Task 3 改造）

**安全设计（实施者必须理解为什么这样拆）：**

```
masterPassword ──Argon2id(64MB,t=3,p=4,32B)──▶ rootKey          （仅内存，用完清零）
                                                  │
                        HKDF-SHA256(hkdfSalt, "pm:enc:v1") ──▶ encKey(32B)   ── 只留内存
                        HKDF-SHA256(hkdfSalt, "pm:ver:v1") ──▶ verKey(32B)   ── 只留内存
                                                                  │
                                              Argon2id(verKey, 独立盐) ──▶ verifier(字符串)
                                                                  │
                                                     落盘：verifier + hkdfSalt + 主 salt
```

落盘的是 `verifier`（`pmv1:<hkdfSaltB64>:<argon2Encoded>`），攻击者要从它拿到 `encKey`，必须先反推 `verKey` 的 Argon2id 原像，再反推 `rootKey`，等价于暴力破解主密码。这正是缺陷 1 的修复点。

- [ ] **Step 1: 写失败的测试**

整文件替换 `tests/main/crypto.test.ts`：

```ts
import { describe, it, expect } from 'vitest'
import { createCipheriv } from 'crypto'
import {
  generateSalt,
  generateNonce,
  deriveVaultKeys,
  verifyMasterPassword,
  encryptField,
  decryptField
} from '../../src/main/crypto'

describe('crypto', () => {
  const masterPassword = 'test-master-password-123'

  it('generates a 32-byte salt as Base64', () => {
    const salt = generateSalt()
    expect(Buffer.from(salt, 'base64').length).toBe(32)
  })

  it('generates a 12-byte nonce as Base64', () => {
    const nonce = generateNonce()
    expect(Buffer.from(nonce, 'base64').length).toBe(12)
  })

  it('derives a 32-byte encryption key', async () => {
    const salt = generateSalt()
    const keys = await deriveVaultKeys(masterPassword, salt)
    expect(keys.encKey.length).toBe(32)
  })

  it('produces a self-describing verifier that is not the raw key', async () => {
    const keys = await deriveVaultKeys(masterPassword, generateSalt())
    expect(keys.verifier.startsWith('pmv1:')).toBe(true)
    expect(keys.verifier.split(':')).toHaveLength(3)
    // The whole point of the fix: the persisted value must not be the AES key.
    expect(keys.verifier).not.toContain(keys.encKey.toString('base64'))
    expect(Buffer.from(keys.verifier, 'base64').length).not.toBe(32)
  })

  it('derives different encryption keys on every call (fresh HKDF salt)', async () => {
    const salt = generateSalt()
    const a = await deriveVaultKeys(masterPassword, salt)
    const b = await deriveVaultKeys(masterPassword, salt)
    expect(a.encKey.equals(b.encKey)).toBe(false)
  })

  it('verifies the correct master password', async () => {
    const salt = generateSalt()
    const keys = await deriveVaultKeys(masterPassword, salt)
    expect(await verifyMasterPassword(masterPassword, keys.verifier, salt)).toBe(true)
  })

  it('rejects a wrong master password', async () => {
    const salt = generateSalt()
    const keys = await deriveVaultKeys(masterPassword, salt)
    expect(await verifyMasterPassword('wrong-password', keys.verifier, salt)).toBe(false)
  })

  it('rejects a malformed verifier instead of throwing past the caller', async () => {
    const salt = generateSalt()
    await expect(verifyMasterPassword(masterPassword, 'not-a-verifier', salt)).rejects.toThrow(
      'Unsupported verifier format'
    )
  })

  it('encrypts into a self-describing pm1 envelope with a 12-byte nonce', async () => {
    const keys = await deriveVaultKeys(masterPassword, generateSalt())
    const payload = encryptField('my-secret-password', keys.encKey)
    const parts = payload.split(':')
    expect(parts[0]).toBe('pm1')
    expect(parts).toHaveLength(4)
    expect(Buffer.from(parts[1], 'base64').length).toBe(12)
    expect(payload).not.toContain('my-secret-password')
  })

  it('uses a distinct nonce for every encryption', async () => {
    const keys = await deriveVaultKeys(masterPassword, generateSalt())
    const a = encryptField('same-value', keys.encKey)
    const b = encryptField('same-value', keys.encKey)
    expect(a.split(':')[1]).not.toBe(b.split(':')[1])
    expect(a).not.toBe(b)
  })

  it('round-trips a value', async () => {
    const keys = await deriveVaultKeys(masterPassword, generateSalt())
    const payload = encryptField('my-secret-password', keys.encKey)
    expect(decryptField(payload, keys.encKey)).toBe('my-secret-password')
  })

  it('rejects a wrong key', async () => {
    const salt = generateSalt()
    const keys = await deriveVaultKeys(masterPassword, salt)
    const other = await deriveVaultKeys('other-password', salt)
    const payload = encryptField('secret', keys.encKey)
    expect(() => decryptField(payload, other.encKey)).toThrow()
  })

  it('rejects a tampered ciphertext', async () => {
    const keys = await deriveVaultKeys(masterPassword, generateSalt())
    const parts = encryptField('secret', keys.encKey).split(':')
    const flipped = Buffer.from(parts[2], 'base64')
    flipped[0] ^= 0xff
    parts[2] = flipped.toString('base64')
    expect(() => decryptField(parts.join(':'), keys.encKey)).toThrow()
  })

  it('rejects a truncated envelope', async () => {
    const keys = await deriveVaultKeys(masterPassword, generateSalt())
    expect(() => decryptField('pm1:only-two', keys.encKey)).toThrow('Malformed ciphertext envelope')
  })

  it('decrypts legacy rows that share one nonce across fields', async () => {
    // Legacy format: "<cipherB64>:<tagB64>", nonce stored in the `nonce` column.
    const key = Buffer.alloc(32, 7)
    const nonce = Buffer.alloc(12, 3)
    const cipher = createCipheriv('aes-256-gcm', key, nonce)
    const ct = cipher.update('legacy-value', 'utf8', 'base64') + cipher.final('base64')
    const legacyPayload = ct + ':' + cipher.getAuthTag().toString('base64')

    expect(decryptField(legacyPayload, key, nonce.toString('base64'))).toBe('legacy-value')
  })

  it('refuses legacy payloads without a nonce', async () => {
    const key = Buffer.alloc(32, 7)
    expect(() => decryptField('abc:def', key)).toThrow('Legacy ciphertext requires a nonce')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
pnpm test -- tests/main/crypto.test.ts
```

Expected: FAIL，报错形如 `SyntaxError: The requested module '../../src/main/crypto' does not provide an export named 'deriveVaultKeys'`。

- [ ] **Step 3: 整文件替换 `src/main/crypto.ts`**

```ts
import { randomBytes, createCipheriv, createDecipheriv, hkdfSync } from 'crypto'
import argon2 from 'argon2'

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64 MB
  timeCost: 3,
  parallelism: 4,
  hashLength: 32
}

const HKDF_HASH = 'sha256'
const HKDF_INFO_ENC = 'pm:enc:v1'
const HKDF_INFO_VER = 'pm:ver:v1'
const ENVELOPE_PREFIX = 'pm1'
const VERIFIER_PREFIX = 'pmv1'

export interface VaultKeys {
  /** AES-256-GCM key. Lives only in process memory, never persisted. */
  encKey: Buffer
  /**
   * "pmv1:<hkdfSaltB64>:<argon2Verifier>" — self-contained and safe to persist.
   * It cannot be used as a key to decrypt the vault.
   */
  verifier: string
}

export function generateSalt(): string {
  return randomBytes(32).toString('base64')
}

export function generateNonce(): string {
  return randomBytes(12).toString('base64')
}

/** Argon2id → 32-byte root key. Never persisted; callers should zero it. */
async function deriveRootKey(password: string, salt: string): Promise<Buffer> {
  return argon2.hash(password, {
    ...ARGON2_OPTIONS,
    salt: Buffer.from(salt, 'base64'),
    raw: true
  }) as Promise<Buffer>
}

function hkdf(rootKey: Buffer, hkdfSalt: Buffer, info: string): Buffer {
  return Buffer.from(hkdfSync(HKDF_HASH, rootKey, hkdfSalt, info, 32))
}

/**
 * Derives the encryption key and the on-disk verifier from a master password.
 * Purpose-separated subkeys: the verifier is an Argon2id encoding of a derived
 * verification key, so the persisted value cannot decrypt the vault.
 */
export async function deriveVaultKeys(masterPassword: string, salt: string): Promise<VaultKeys> {
  const rootKey = await deriveRootKey(masterPassword, salt)
  const hkdfSalt = randomBytes(16)
  const encKey = hkdf(rootKey, hkdfSalt, HKDF_INFO_ENC)
  const verKey = hkdf(rootKey, hkdfSalt, HKDF_INFO_VER)
  rootKey.fill(0)

  const argon2Verifier = await argon2.hash(verKey, {
    ...ARGON2_OPTIONS,
    salt: randomBytes(32)
  })
  verKey.fill(0)

  return {
    encKey,
    verifier: [VERIFIER_PREFIX, hkdfSalt.toString('base64'), argon2Verifier].join(':')
  }
}

export async function verifyMasterPassword(
  masterPassword: string,
  storedVerifier: string,
  salt: string
): Promise<boolean> {
  const parts = storedVerifier.split(':')
  if (parts[0] !== VERIFIER_PREFIX || parts.length !== 3) {
    throw new Error('Unsupported verifier format')
  }

  const hkdfSalt = Buffer.from(parts[1], 'base64')
  const rootKey = await deriveRootKey(masterPassword, salt)
  const verKey = hkdf(rootKey, hkdfSalt, HKDF_INFO_VER)
  rootKey.fill(0)

  try {
    return await argon2.verify(parts[2], verKey)
  } catch {
    return false
  } finally {
    verKey.fill(0)
  }
}

export function encryptField(plaintext: string, key: Buffer): string {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, nonce)
  let ciphertext = cipher.update(plaintext, 'utf8', 'base64')
  ciphertext += cipher.final('base64')
  const tag = cipher.getAuthTag().toString('base64')
  return [ENVELOPE_PREFIX, nonce.toString('base64'), ciphertext, tag].join(':')
}

export function decryptField(payload: string, key: Buffer, legacyNonce?: string): string {
  const parts = payload.split(':')

  if (parts[0] === ENVELOPE_PREFIX) {
    if (parts.length !== 4) throw new Error('Malformed ciphertext envelope')
    const [, nonceB64, ciphertext, tagB64] = parts
    return decipher(ciphertext, key, Buffer.from(nonceB64, 'base64'), Buffer.from(tagB64, 'base64'))
  }

  // Legacy format written before the envelope existed: "<cipherB64>:<tagB64>"
  // with a single shared nonce kept in the `nonce` column.
  if (parts.length !== 2) throw new Error('Malformed legacy ciphertext')
  if (!legacyNonce) throw new Error('Legacy ciphertext requires a nonce')
  return decipher(parts[0], key, Buffer.from(legacyNonce, 'base64'), Buffer.from(parts[1], 'base64'))
}

function decipher(ciphertext: string, key: Buffer, nonce: Buffer, tag: Buffer): string {
  const decipher = createDecipheriv('aes-256-gcm', key, nonce)
  decipher.setAuthTag(tag)
  return decipher.update(ciphertext, 'base64', 'utf8') + decipher.final('utf8')
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
pnpm test -- tests/main/crypto.test.ts
```

Expected: `Tests  16 passed (16)`。

注意：`src/main/vault.ts` 此刻仍在 import 已删除的 `deriveKey`/`hashPassword` 等，`tests/main/vault.test.ts` 会失败。**这是预期的中间态**，Task 3 会修复。本步只需 crypto 测试通过。

- [ ] **Step 5: Commit**

```bash
git add src/main/crypto.ts tests/main/crypto.test.ts
git commit -m "feat(crypto): derive separate enc/verifier keys via HKDF and emit per-field nonce envelopes"
```

---

### Task 2: 数据库 schema 迁移到 v2

**Files:**
- Modify: `src/main/database.ts`（`init()` 与配置区、条目区）
- Modify: `src/shared/types.ts:42-52`（`VaultEntryRow`）
- Test: `tests/main/database.test.ts`（追加用例）

**Interfaces:**
- Consumes: 无（不依赖 Task 1）
- Produces:
  - `DatabaseManager.getUserVersion(): number`
  - `DatabaseManager.transaction<T>(fn: () => T): T`
  - `DatabaseManager.setConfigMany(pairs: Record<string, string>): void`
  - `EntryInsert.enc_version?: number`（可选，缺省落库为 1）
  - `EntryUpdate.enc_version?: number`（同上）
  - `vault_entries` 新增列 `enc_version INTEGER NOT NULL DEFAULT 1`

**为什么需要 `enc_version`：** 旧库条目是「三字段共享一个 nonce」的旧格式，新写入的是 `pm1:` 信封。读取时必须知道走哪条解密分支。`1` = 旧格式（用 `nonce` 列），`2` = 信封格式。**不要用字符串前缀探测代替它**——旧密文也可能碰巧含冒号，显式版本号才是可靠判据。

- [ ] **Step 1: 写失败的测试**

先把 `tests/main/database.test.ts` 顶部第 2 行的 import 改为（原文件已 import 了 `Database` 但未使用，这里正好用上）：

```ts
import Database from 'better-sqlite3'
import { unlinkSync } from 'fs'
```

然后在 `describe` 块末尾（第 139 行 `})` 之前）追加：

```ts
  it('reports schema version 2 after migration', () => {
    expect(db.getUserVersion()).toBe(2)
  })

  it('defaults enc_version to 1 when the caller omits it', () => {
    const now = Date.now()
    db.insertEntry({ id: 'v', title: 'T', username: 'u', password: 'p', url: null, notes: null, nonce: 'n', created_at: now, updated_at: now })
    expect((db.getEntryById('v') as any).enc_version).toBe(1)
  })

  it('migrates a v1 database in place and preserves its rows', () => {
    const tmpPath = `/tmp/pm-migrate-${Date.now()}.db`
    const legacy = new Database(tmpPath)
    legacy.exec(`
      CREATE TABLE crypto_config (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE vault_entries (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, username TEXT NOT NULL,
        password TEXT NOT NULL, url TEXT, notes TEXT, nonce TEXT NOT NULL,
        created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
      );
      PRAGMA user_version = 1;
      INSERT INTO vault_entries VALUES ('legacy-1','GitHub','u','p',NULL,NULL,'nonce-1',1,1);
    `)
    legacy.close()

    const migrated = new DatabaseManager(tmpPath)
    expect(migrated.getUserVersion()).toBe(2)
    const row = migrated.getEntryById('legacy-1') as any
    expect(row.title).toBe('GitHub')
    expect(row.enc_version).toBe(1)
    migrated.close()
    unlinkSync(tmpPath)
  })

  it('rolls back a transaction that throws', () => {
    const now = Date.now()
    expect(() =>
      db.transaction(() => {
        db.insertEntry({ id: 'tx-1', title: 'T', username: 'u', password: 'p', url: null, notes: null, nonce: 'n', created_at: now, updated_at: now })
        throw new Error('boom')
      })
    ).toThrow('boom')
    expect(db.getEntryById('tx-1')).toBeNull()
  })

  it('writes several config keys atomically', () => {
    db.setConfigMany({ a: '1', b: '2' })
    expect(db.getConfig('a')).toBe('1')
    expect(db.getConfig('b')).toBe('2')
  })
```

- [ ] **Step 2: 运行测试确认失败**

```bash
pnpm test -- tests/main/database.test.ts
```

Expected: FAIL，`db.getUserVersion is not a function`。

- [ ] **Step 3: 重写 `src/main/database.ts` 的 `init()` 并新增方法**

把 `private init()` 整块（第 35-53 行）替换为：

```ts
  private init() {
    const version = this.getUserVersion()
    if (version < 1) this.migrateToV1()
    if (version < 2) this.migrateToV2()
  }

  getUserVersion(): number {
    return this.db.pragma('user_version', { simple: true }) as number
  }

  private migrateToV1() {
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
    this.db.pragma('user_version = 1')
  }

  private migrateToV2() {
    this.db.transaction(() => {
      const columns = this.db.prepare('PRAGMA table_info(vault_entries)').all() as { name: string }[]
      if (!columns.some(c => c.name === 'enc_version')) {
        this.db.exec('ALTER TABLE vault_entries ADD COLUMN enc_version INTEGER NOT NULL DEFAULT 1')
      }
      this.db.pragma('user_version = 2')
    })()
  }

  transaction<T>(fn: () => T): T {
    return this.db.transaction(fn)()
  }

  setConfigMany(pairs: Record<string, string>): void {
    const stmt = this.db.prepare('INSERT OR REPLACE INTO crypto_config (key, value) VALUES (?, ?)')
    this.db.transaction(() => {
      for (const [key, value] of Object.entries(pairs)) stmt.run(key, value)
    })()
  }
```

两条路径都正确：全新空库（`user_version = 0`）→ `migrateToV1` 建表升到 1 → `migrateToV2` 加列升到 2；已有 v1 库 → 跳过 V1，直接加列。

- [ ] **Step 4: 让 `enc_version` 在写入接口里可选**

修改 `src/main/database.ts` 顶部的 `EntryInsert` 与 `EntryUpdate` 接口，各在 `nonce: string` 后插入：

```ts
  enc_version?: number
```

并把 `insertEntry` 与 `updateEntry` 改为：

```ts
  insertEntry(entry: EntryInsert): void {
    this.db.prepare(
      'INSERT INTO vault_entries (id, title, username, password, url, notes, nonce, enc_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      entry.id, entry.title, entry.username, entry.password,
      entry.url, entry.notes, entry.nonce, entry.enc_version ?? 1,
      entry.created_at, entry.updated_at
    )
  }

  updateEntry(id: string, entry: EntryUpdate): void {
    this.db.prepare(
      'UPDATE vault_entries SET title = ?, username = ?, password = ?, url = ?, notes = ?, nonce = ?, enc_version = ?, updated_at = ? WHERE id = ?'
    ).run(
      entry.title, entry.username, entry.password,
      entry.url, entry.notes, entry.nonce, entry.enc_version ?? 1,
      entry.updated_at, id
    )
  }
```

- [ ] **Step 5: 更新 `VaultEntryRow` 类型**

修改 `src/shared/types.ts:42-52`，在 `nonce: string       // Base64` 之后插入：

```ts
  enc_version: number // 1 = legacy shared-nonce format, 2 = pm1 envelope
```

- [ ] **Step 6: 运行测试确认通过**

```bash
pnpm test -- tests/main/database.test.ts
```

Expected: `Tests  15 passed (15)`（原 10 条 + 新增 5 条）。

- [ ] **Step 7: Commit**

```bash
git add src/main/database.ts src/shared/types.ts tests/main/database.test.ts
git commit -m "feat(db): migrate schema to v2 with enc_version column and transaction helpers"
```

---

### Task 3: VaultManager 切换到双密钥与字段级 nonce

**Files:**
- Modify: `src/main/vault.ts`（整文件替换）
- Test: `tests/main/vault.test.ts`（改 import + 追加用例）

**Interfaces:**
- Consumes: Task 1 的 `deriveVaultKeys`/`verifyMasterPassword`/`encryptField`/`decryptField`；Task 2 的 `setConfigMany`/`transaction`/`enc_version`
- Produces: `VaultManager` 的公开方法签名**保持不变**——`create`/`unlock`/`lock`/`getStatus`/`listEntries`/`getEntry`/`addEntry`/`updateEntry`/`deleteEntry`/`searchEntries`/`changeMasterPassword`。`ipc.ts`、`native-host.ts`、`api-server.ts` 全部依赖这组签名，**不得改动**。

**性能说明（预期内的代价）：** `unlock()` 会执行 4 次 Argon2id 运算（`verifyMasterPassword` 里 2 次：raw 派生 + verify；`deriveVaultKeys` 里 2 次：raw 派生 + verifier 编码），单次约 150-300ms，总解锁耗时约 0.6-1.2s。本阶段接受这个代价；优化（复用 rootKey、按需延迟派生 verifier）留到后续阶段。

- [ ] **Step 1: 写失败的测试**

把 `tests/main/vault.test.ts` 顶部的 import 区改为：

```ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createCipheriv } from 'crypto'
import { VaultManager } from '../../src/main/vault'
import { DatabaseManager } from '../../src/main/database'
import { decryptField, generateSalt, deriveVaultKeys } from '../../src/main/crypto'
```

在 `describe` 块末尾（第 155 行 `})` 之前）追加：

```ts
  it('never persists anything usable as an AES key', async () => {
    await vault.create('my-master-password')
    const created = await vault.addEntry({
      title: 'GitHub', username: 'user', password: 'secret123'
    })

    const verifier = db.getConfig('password_hash')!
    expect(verifier.startsWith('pmv1:')).toBe(true)
    expect(Buffer.from(verifier, 'base64').length).not.toBe(32)

    // Even if an attacker takes the stored value as a raw key, decryption must fail.
    const row = db.getEntryById(created.id)!
    expect(row.password.startsWith('pm1:')).toBe(true)
    expect(() => decryptField(row.password, Buffer.from(verifier, 'base64'))).toThrow()
  })

  it('writes a distinct nonce per field instead of sharing one', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({
      title: 'GitHub',
      username: 'user@example.com',
      password: 'secret123',
      notes: 'note text'
    })
    const row = db.getEntryById(entry.id)!
    const nonceOf = (payload: string) => payload.split(':')[1]
    const nonces = [row.username, row.password, row.notes!].map(nonceOf)
    expect(new Set(nonces).size).toBe(3)
  })

  it('stores new rows with enc_version 2', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({ title: 'T', username: 'u', password: 'p' })
    expect(db.getEntryById(entry.id)!.enc_version).toBe(2)
  })

  it('upgrades a legacy row to the envelope format on update', async () => {
    await vault.create('my-master-password')
    const entry = await vault.addEntry({ title: 'T', username: 'u', password: 'p' })
    // Force the row back to legacy shape to simulate a pre-upgrade database.
    const nonce = Buffer.alloc(12, 5)
    const legacy = (v: string) => {
      const c = createCipheriv('aes-256-gcm', vault['derivedKey'] as Buffer, nonce)
      return c.update(v, 'utf8', 'base64') + c.final('base64') + ':' + c.getAuthTag().toString('base64')
    }
    db.updateEntry(entry.id, {
      title: 'T', username: legacy('u'), password: legacy('p'), url: null, notes: null,
      nonce: nonce.toString('base64'), enc_version: 1, updated_at: Date.now()
    })
    expect(db.getEntryById(entry.id)!.enc_version).toBe(1)

    await vault.updateEntry(entry.id, { title: 'T', username: 'u2', password: 'p2' })
    const migrated = db.getEntryById(entry.id)!
    expect(migrated.enc_version).toBe(2)
    expect(migrated.password.startsWith('pm1:')).toBe(true)
  })

  it('still decrypts legacy rows after the format change', async () => {
    // Build a v1-style vault by hand: one shared nonce, "<ct>:<tag>" per field.
    const salt = generateSalt()
    const keys = await deriveVaultKeys('legacy-master', salt)
    db.setConfig('salt', salt)
    db.setConfig('password_hash', keys.verifier)

    const nonce = Buffer.alloc(12, 9)
    const enc = (v: string) => {
      const c = createCipheriv('aes-256-gcm', keys.encKey, nonce)
      return c.update(v, 'utf8', 'base64') + c.final('base64') + ':' + c.getAuthTag().toString('base64')
    }
    db.insertEntry({
      id: 'legacy-1', title: 'Legacy', username: enc('old-user'), password: enc('old-pass'),
      url: null, notes: null, nonce: nonce.toString('base64'), enc_version: 1,
      created_at: 1, updated_at: 1
    })

    const legacyVault = new VaultManager(db)
    expect(await legacyVault.unlock('legacy-master')).toBe(true)
    const entry = await legacyVault.getEntry('legacy-1')
    expect(entry!.username).toBe('old-user')
    expect(entry!.password).toBe('old-pass')
  })

  it('re-encrypts every entry when the master password changes', async () => {
    await vault.create('old-password')
    const entry = await vault.addEntry({ title: 'T', username: 'u', password: 'p' })
    const before = db.getEntryById(entry.id)!.password

    expect(await vault.changeMasterPassword('old-password', 'new-password')).toBe(true)
    const after = db.getEntryById(entry.id)!.password
    expect(after).not.toBe(before)
    expect((await vault.getEntry(entry.id))!.password).toBe('p')
  })
```

- [ ] **Step 2: 运行测试确认失败**

```bash
pnpm test -- tests/main/vault.test.ts
```

Expected: FAIL。此刻 `vault.ts` 仍 import 已删除的 `deriveKey`/`hashPassword`，测试文件加载即报 `does not provide an export named 'deriveKey'`。

- [ ] **Step 3: 整文件替换 `src/main/vault.ts`**

```ts
import { randomUUID } from 'crypto'
import { DatabaseManager } from './database'
import {
  generateSalt,
  deriveVaultKeys,
  verifyMasterPassword,
  encryptField,
  decryptField
} from './crypto'
import type { VaultEntry, VaultEntryInput, VaultEntryRow } from '../shared/types'

const ENC_VERSION_LEGACY = 1
const ENC_VERSION_ENVELOPE = 2

export class VaultManager {
  private db: DatabaseManager
  private derivedKey: Buffer | null = null
  private initialized = false

  constructor(db: DatabaseManager) {
    this.db = db
    this.initialized = this.db.getConfig('salt') !== null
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
    const keys = await deriveVaultKeys(masterPassword, salt)
    this.db.setConfigMany({ salt, password_hash: keys.verifier })
    this.derivedKey = keys.encKey
    this.initialized = true
  }

  async unlock(masterPassword: string): Promise<boolean> {
    const salt = this.db.getConfig('salt')
    const storedVerifier = this.db.getConfig('password_hash')
    if (!salt || !storedVerifier) return false

    if (!(await verifyMasterPassword(masterPassword, storedVerifier, salt))) return false

    const keys = await deriveVaultKeys(masterPassword, salt)
    if (this.derivedKey) this.derivedKey.fill(0)
    this.derivedKey = keys.encKey
    return true
  }

  lock(): void {
    if (this.derivedKey) this.derivedKey.fill(0)
    this.derivedKey = null
  }

  private assertUnlocked(): Buffer {
    if (!this.derivedKey) throw new Error('Vault is locked')
    return this.derivedKey
  }

  private decryptRow(row: VaultEntryRow, key: Buffer): VaultEntry {
    // Legacy rows share one nonce across all fields and carry it in the `nonce` column.
    const legacyNonce = row.enc_version === ENC_VERSION_LEGACY ? row.nonce : undefined
    return {
      id: row.id,
      title: row.title,
      username: decryptField(row.username, key, legacyNonce),
      password: decryptField(row.password, key, legacyNonce),
      url: row.url,
      notes: row.notes ? decryptField(row.notes, key, legacyNonce) : null,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }
  }

  async listEntries(): Promise<VaultEntry[]> {
    const key = this.assertUnlocked()
    return this.db.getAllEntries().map(row => this.decryptRow(row, key))
  }

  async getEntry(id: string): Promise<VaultEntry | null> {
    const key = this.assertUnlocked()
    const row = this.db.getEntryById(id)
    return row ? this.decryptRow(row, key) : null
  }

  async addEntry(data: VaultEntryInput): Promise<VaultEntry> {
    const key = this.assertUnlocked()
    const now = Date.now()
    const id = randomUUID()

    this.db.insertEntry({
      id,
      title: data.title,
      username: encryptField(data.username, key),
      password: encryptField(data.password, key),
      url: data.url ?? null,
      notes: data.notes ? encryptField(data.notes, key) : null,
      // The envelope carries its own per-field nonces; the column stays for legacy rows.
      nonce: '',
      enc_version: ENC_VERSION_ENVELOPE,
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

    const now = Date.now()
    this.db.updateEntry(id, {
      title: data.title,
      username: encryptField(data.username, key),
      password: encryptField(data.password, key),
      url: data.url ?? null,
      notes: data.notes ? encryptField(data.notes, key) : null,
      nonce: '',
      enc_version: ENC_VERSION_ENVELOPE,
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
    return this.db.searchEntries(query).map(row => this.decryptRow(row, key))
  }

  async changeMasterPassword(oldPassword: string, newPassword: string): Promise<boolean> {
    const salt = this.db.getConfig('salt')
    const storedVerifier = this.db.getConfig('password_hash')
    if (!salt || !storedVerifier) return false

    if (!(await verifyMasterPassword(oldPassword, storedVerifier, salt))) return false

    // Decrypt everything with the in-memory key first, then re-encrypt and swap
    // the salt+verifier inside one transaction, so a failure leaves the vault intact.
    const oldKey = this.assertUnlocked()
    const plaintexts = this.db.getAllEntries().map(row => ({
      id: row.id,
      data: this.decryptRow(row, oldKey)
    }))

    const newSalt = generateSalt()
    const newKeys = await deriveVaultKeys(newPassword, newSalt)
    const now = Date.now()

    this.db.transaction(() => {
      for (const { id, data } of plaintexts) {
        this.db.updateEntry(id, {
          title: data.title,
          username: encryptField(data.username, newKeys.encKey),
          password: encryptField(data.password, newKeys.encKey),
          url: data.url,
          notes: data.notes ? encryptField(data.notes, newKeys.encKey) : null,
          nonce: '',
          enc_version: ENC_VERSION_ENVELOPE,
          updated_at: now
        })
      }
      this.db.setConfigMany({ salt: newSalt, password_hash: newKeys.verifier })
    })

    if (this.derivedKey) this.derivedKey.fill(0)
    this.derivedKey = newKeys.encKey
    return true
  }
}
```

- [ ] **Step 4: 修正既有测试里手工构造的 entry 字面量**

`tests/main/database.test.ts` 里所有 `db.insertEntry({...})` 字面量都**无需**改动——`enc_version` 已是可选字段。先确认：

```bash
grep -n "insertEntry" tests/main/database.test.ts
```

Expected: 7 处调用，均不含 `enc_version`，全部依赖默认值 1。运行 Step 5 的测试即可验证。

- [ ] **Step 5: 运行全部测试**

```bash
pnpm test
```

Expected:
```
Test Files  4 passed (4)
     Tests  56 passed (56)
```

分布：crypto 16 + database 15 + vault 20 + sync 5 = 56。若实际数字与此不同，先用 `grep -c "^  it(" tests/main/*.test.ts tests/sync.test.ts` 核对各文件用例数，再排查是否漏写。

- [ ] **Step 6: Commit**

```bash
git add src/main/vault.ts tests/main/vault.test.ts
git commit -m "feat(vault): keep only the encryption subkey in memory and give every field its own nonce"
```

---

### Task 4: 抽出 ApiServer 并加 token + Origin 鉴权

**Files:**
- Create: `src/main/api-server.ts`
- Modify: `src/main/index.ts`（删除内联 server，改为装配）
- Test: `tests/main/api-server.test.ts`（新建）

**Interfaces:**
- Consumes: 任何满足 `VaultSource` 的对象；`VaultManager` 天然满足
- Produces:
  - `interface VaultSource { getStatus(): { initialized: boolean; unlocked: boolean }; listEntries(): Promise<VaultEntry[]>; getEntry(id: string): Promise<VaultEntry | null> }`
  - `interface ApiServerOptions { port: number; vault: VaultSource; allowedOrigins: string[] }`
  - `class ApiServer { readonly token: string; constructor(o: ApiServerOptions); handle(req, res): void; start(): Promise<number>; stop(): Promise<void> }`

**鉴权设计（实施者必须理解）：**

1. **token**：`start()` 之前由构造函数 `randomBytes(32).toString('base64url')` 生成，只存内存，应用退出即失效（每次启动都换新）。
2. **Origin 白名单**：扩展请求的 Origin 形如 `chrome-extension://<id>`。`allowedOrigins` 为空时**拒绝一切带 Origin 的请求**；命中才回显该 Origin。**绝不使用 `*`**。
3. **路由与鉴权矩阵**：

| 路由 | Origin 白名单 | Bearer token | 返回 |
|---|---|---|---|
| `GET /status` | 否 | 否 | `{ initialized, unlocked }`（无敏感信息） |
| `GET /token` | **是** | 否 | `{ token }` |
| `GET /entries` | 否 | **是** | `{ entries: [{ id, title, username, url, hasPassword }] }`——**不含 password** |
| `GET /entries/:id/credentials` | 否 | **是** | `{ username, password }`——一次一条 |
| 其他 | — | — | `404` |

- [ ] **Step 1: 写失败的测试**

新建 `tests/main/api-server.test.ts`：

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { ApiServer } from '../../src/main/api-server'
import type { VaultEntry } from '../../src/shared/types'

const ENTRIES: VaultEntry[] = [
  {
    id: 'e1', title: 'GitHub', username: 'user@example.com', password: 'secret',
    url: 'https://github.com', notes: null, createdAt: 1, updatedAt: 1
  }
]

function fakeVault(unlocked = true) {
  return {
    getStatus: () => ({ initialized: true, unlocked }),
    listEntries: async () => (unlocked ? ENTRIES : []),
    getEntry: async (id: string) => ENTRIES.find(e => e.id === id) ?? null
  }
}

interface Res {
  status: number
  headers: Record<string, string>
  body: any
}

function call(server: ApiServer, path: string, headers: Record<string, string> = {}): Promise<Res> {
  return new Promise(resolve => {
    const req: any = { method: 'GET', url: path, headers }
    const res: any = {
      statusCode: 0,
      headers: {} as Record<string, string>,
      setHeader(k: string, v: string) { this.headers[k.toLowerCase()] = v },
      writeHead(code: number, h?: Record<string, string>) {
        this.statusCode = code
        if (h) for (const [k, v] of Object.entries(h)) this.headers[k.toLowerCase()] = v
        return this
      },
      end(payload?: string) {
        resolve({
          status: this.statusCode,
          headers: this.headers,
          body: payload ? JSON.parse(payload) : null
        })
      }
    }
    server.handle(req, res)
  })
}

describe('ApiServer', () => {
  let server: ApiServer
  const EXT = 'chrome-extension://abcdefghijklmnop'

  beforeEach(() => {
    server = new ApiServer({ port: 0, vault: fakeVault(), allowedOrigins: [EXT] })
  })

  it('generates a fresh high-entropy token per instance', () => {
    const other = new ApiServer({ port: 0, vault: fakeVault(), allowedOrigins: [EXT] })
    expect(other.token).not.toBe(server.token)
    expect(server.token.length).toBeGreaterThanOrEqual(40)
  })

  it('issues a token only to an allow-listed origin', async () => {
    const ok = await call(server, '/token', { origin: EXT })
    expect(ok.status).toBe(200)
    expect(ok.body.token).toBe(server.token)

    const denied = await call(server, '/token', { origin: 'https://evil.example' })
    expect(denied.status).toBe(403)
    expect(denied.body.token).toBeUndefined()

    const noOrigin = await call(server, '/token')
    expect(noOrigin.status).toBe(403)
  })

  it('echoes the matched origin and never a wildcard', async () => {
    const res = await call(server, '/status', { origin: EXT })
    expect(res.headers['access-control-allow-origin']).toBe(EXT)
    expect(res.headers['access-control-allow-origin']).not.toBe('*')
  })

  it('omits CORS headers for unknown origins', async () => {
    const res = await call(server, '/status', { origin: 'https://evil.example' })
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })

  it('rejects /entries without a token', async () => {
    const res = await call(server, '/entries', { origin: EXT })
    expect(res.status).toBe(401)
  })

  it('rejects /entries with a wrong token', async () => {
    const res = await call(server, '/entries', { origin: EXT, authorization: 'Bearer nope' })
    expect(res.status).toBe(401)
  })

  it('rejects /entries when the origin is not allow-listed even with a valid token', async () => {
    const res = await call(server, '/entries', {
      origin: 'https://evil.example',
      authorization: `Bearer ${server.token}`
    })
    expect(res.status).toBe(401)
  })

  it('returns metadata without passwords when authenticated', async () => {
    const res = await call(server, '/entries', {
      origin: EXT,
      authorization: `Bearer ${server.token}`
    })
    expect(res.status).toBe(200)
    expect(res.body.entries).toHaveLength(1)
    expect(res.body.entries[0].title).toBe('GitHub')
    expect(res.body.entries[0].hasPassword).toBe(true)
    expect(JSON.stringify(res.body)).not.toContain('secret')
  })

  it('serves one credential at a time', async () => {
    const res = await call(server, '/entries/e1/credentials', {
      origin: EXT,
      authorization: `Bearer ${server.token}`
    })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ username: 'user@example.com', password: 'secret' })
  })

  it('returns 404 for a credential request on a missing entry', async () => {
    const res = await call(server, '/entries/nope/credentials', {
      origin: EXT,
      authorization: `Bearer ${server.token}`
    })
    expect(res.status).toBe(404)
  })

  it('returns 403 when the vault is locked', async () => {
    const locked = new ApiServer({ port: 0, vault: fakeVault(false), allowedOrigins: [EXT] })
    const res = await call(locked, '/entries', {
      origin: EXT,
      authorization: `Bearer ${locked.token}`
    })
    expect(res.status).toBe(403)
  })

  it('returns 404 for unknown routes', async () => {
    const res = await call(server, '/nope', { origin: EXT })
    expect(res.status).toBe(404)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
pnpm test -- tests/main/api-server.test.ts
```

Expected: FAIL，`Cannot find module '../../src/main/api-server'`。

- [ ] **Step 3: 新建 `src/main/api-server.ts`**

```ts
import { createServer, IncomingMessage, ServerResponse, Server } from 'http'
import { randomBytes, timingSafeEqual } from 'crypto'
import type { VaultEntry } from '../shared/types'

export interface VaultSource {
  getStatus(): { initialized: boolean; unlocked: boolean }
  listEntries(): Promise<VaultEntry[]>
  getEntry(id: string): Promise<VaultEntry | null>
}

export interface ApiServerOptions {
  port: number
  vault: VaultSource
  allowedOrigins: string[]
}

export class ApiServer {
  /** Rotates on every app start; never persisted. */
  readonly token: string
  private options: ApiServerOptions
  private server: Server | null = null

  constructor(options: ApiServerOptions) {
    this.options = options
    this.token = randomBytes(32).toString('base64url')
  }

  private isAllowedOrigin(origin: string | undefined): boolean {
    return !!origin && this.options.allowedOrigins.includes(origin)
  }

  private tokenMatches(header: string | undefined): boolean {
    if (!header?.startsWith('Bearer ')) return false
    const provided = Buffer.from(header.slice(7))
    const expected = Buffer.from(this.token)
    if (provided.length !== expected.length) return false
    return timingSafeEqual(provided, expected)
  }

  private json(res: ServerResponse, status: number, body: unknown): void {
    if (res.writableEnded) return
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  }

  private fail(res: ServerResponse, err: unknown): void {
    this.json(res, 500, { error: err instanceof Error ? err.message : 'Internal error' })
  }

  handle(req: IncomingMessage, res: ServerResponse): void {
    const origin = req.headers.origin
    const allowed = this.isAllowedOrigin(origin)

    // Never emit a wildcard; echo the matched origin only.
    if (allowed) {
      res.setHeader('Access-Control-Allow-Origin', origin as string)
      res.setHeader('Vary', 'Origin')
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')

    if (req.method === 'OPTIONS') {
      res.writeHead(allowed ? 204 : 403)
      res.end()
      return
    }

    const url = new URL(req.url || '/', `http://127.0.0.1:${this.options.port}`)
    const path = url.pathname
    const auth = req.headers.authorization

    if (path === '/status' && req.method === 'GET') {
      this.json(res, 200, this.options.vault.getStatus())
      return
    }

    if (path === '/token' && req.method === 'GET') {
      if (!allowed) {
        this.json(res, 403, { error: 'Origin not allowed' })
        return
      }
      this.json(res, 200, { token: this.token })
      return
    }

    if (path === '/entries' && req.method === 'GET') {
      // A valid token alone is not enough: the caller must also be an allow-listed origin.
      if (!allowed || !this.tokenMatches(auth)) {
        this.json(res, 401, { error: 'Unauthorized' })
        return
      }
      this.serveEntries(res).catch(err => this.fail(res, err))
      return
    }

    const credentialsMatch = path.match(/^\/entries\/([^/]+)\/credentials$/)
    if (credentialsMatch && req.method === 'GET') {
      if (!allowed || !this.tokenMatches(auth)) {
        this.json(res, 401, { error: 'Unauthorized' })
        return
      }
      this.serveCredentials(res, decodeURIComponent(credentialsMatch[1]))
        .catch(err => this.fail(res, err))
      return
    }

    this.json(res, 404, { error: 'Not found' })
  }

  private async serveEntries(res: ServerResponse): Promise<void> {
    if (!this.options.vault.getStatus().unlocked) {
      this.json(res, 403, { error: 'Vault is locked' })
      return
    }
    const entries = await this.options.vault.listEntries()
    this.json(res, 200, {
      entries: entries.map(e => ({
        id: e.id,
        title: e.title,
        username: e.username,
        url: e.url,
        hasPassword: e.password.length > 0
      }))
    })
  }

  private async serveCredentials(res: ServerResponse, id: string): Promise<void> {
    if (!this.options.vault.getStatus().unlocked) {
      this.json(res, 403, { error: 'Vault is locked' })
      return
    }
    const entry = await this.options.vault.getEntry(id)
    if (!entry) {
      this.json(res, 404, { error: 'Entry not found' })
      return
    }
    this.json(res, 200, { username: entry.username, password: entry.password })
  }

  start(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server = createServer((req, res) => {
        try {
          this.handle(req, res)
        } catch (err) {
          this.fail(res, err)
        }
      })
      this.server.on('error', reject)
      this.server.listen(this.options.port, '127.0.0.1', () => {
        const address = this.server!.address()
        const port = typeof address === 'object' && address ? address.port : this.options.port
        console.log(`Extension API server listening on http://127.0.0.1:${port}`)
        resolve(port)
      })
    })
  }

  stop(): Promise<void> {
    return new Promise(resolve => {
      if (!this.server) return resolve()
      this.server.close(() => resolve())
      this.server = null
    })
  }
}
```

- [ ] **Step 4: 改造 `src/main/index.ts` 的装配**

删除第 93-145 行整块（`const EXTENSION_PORT = 18945` 与 `function startApiServer()`），删除第 3 行的 `import { createServer, IncomingMessage, ServerResponse } from 'http'`，改为：

```ts
import { ApiServer } from './api-server'
```

把模块级变量 `let apiServer: ReturnType<typeof createServer> | null = null` 改为：

```ts
let apiServer: ApiServer | null = null
const EXTENSION_PORT = 18945
```

在 `app.whenReady()` 回调里，把 `startApiServer()` 这一行替换为：

```ts
  apiServer = new ApiServer({
    port: EXTENSION_PORT,
    vault,
    // Comma-separated chrome-extension://<id> entries; empty means "deny all".
    allowedOrigins: (process.env.EXTENSION_ORIGINS || '').split(',').filter(Boolean)
  })
  apiServer.start().catch(err => console.error('Extension API server error:', err))
```

把 `app.on('window-all-closed')` 里的 `apiServer?.close()` 改为 `apiServer?.stop()`。

注意：`registerIpcHandlers(...)` 在 `apiServer` 赋值之前调用是可以的——Task 5 传入的是闭包 `() => apiServer?.token ?? ''`，调用时才求值。

- [ ] **Step 5: 运行测试确认通过**

```bash
pnpm test -- tests/main/api-server.test.ts
```

Expected: `Tests  12 passed (12)`。

- [ ] **Step 6: 全量回归**

```bash
pnpm test
```

Expected: `Tests  68 passed (68)`（56 + 12）。
- [ ] **Step 7: Commit**

```bash
git add src/main/api-server.ts src/main/index.ts tests/main/api-server.test.ts
git commit -m "feat(api): require bearer token and allow-listed origin on the local HTTP server"
```

---

### Task 5: 扩展改用 token + 按需取凭据

**Files:**
- Modify: `extension/manifest.json`（新增 `storage` 权限）
- Modify: `extension/background.js`（整文件替换）
- Modify: `extension/content.js:151-180`（气泡渲染与点击）
- Modify: `extension/popup/popup.js:51-70`（列表渲染与点击）
- Modify: `src/shared/types.ts`、`src/preload/index.ts`、`src/main/ipc.ts`、`src/main/index.ts`（新增 `EXTENSION_TOKEN` 通道）

**Interfaces:**
- Consumes: Task 4 的 `/token`、`/entries`、`/entries/:id/credentials`
- Produces: `chrome.runtime.sendMessage({ type: 'getCredentials', id })` → `{ credentials: { username, password } }` 或 `{ error }`

- [ ] **Step 1: 给 manifest 加 `storage` 权限**

修改 `extension/manifest.json` 的 `permissions`（第 6-8 行）为：

```json
  "permissions": [
    "activeTab",
    "storage"
  ],
```

`chrome.storage.session` 需要该权限，且 session 区在浏览器重启后自动清空——正好与「token 每次应用启动轮换」的语义对齐。

- [ ] **Step 2: 整文件替换 `extension/background.js`**

```js
const API_BASE = 'http://127.0.0.1:18945'
const TOKEN_KEY = 'pm_api_token'

function getDomain(url) {
  try {
    return new URL(url).hostname
  } catch {
    return null
  }
}

function matchesDomain(entryUrl, tabDomain) {
  if (!entryUrl || !tabDomain) return false
  const entryDomain = getDomain(entryUrl)
  if (!entryDomain) return false
  return tabDomain === entryDomain || tabDomain.endsWith('.' + entryDomain)
}

async function readToken() {
  const stored = await chrome.storage.session.get(TOKEN_KEY)
  return stored[TOKEN_KEY] || null
}

async function fetchToken() {
  const res = await fetch(`${API_BASE}/token`, { credentials: 'omit' })
  if (!res.ok) {
    throw new Error(
      'Password Manager app rejected this extension. Set EXTENSION_ORIGINS to this extension id.'
    )
  }
  const { token } = await res.json()
  await chrome.storage.session.set({ [TOKEN_KEY]: token })
  return token
}

async function authedFetch(path) {
  let token = await readToken()
  if (!token) token = await fetchToken()

  let res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'omit'
  })

  if (res.status === 401) {
    // The token rotates on every app start; refresh once and retry.
    token = await fetchToken()
    res = await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'omit'
    })
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Request failed (${res.status})`)
  }
  return res.json()
}

async function fetchEntries() {
  const statusRes = await fetch(`${API_BASE}/status`)
  if (!statusRes.ok) {
    throw new Error('Cannot connect to Password Manager app. Is it running?')
  }
  const status = await statusRes.json()
  if (!status.unlocked) {
    throw new Error('Vault is locked. Please unlock it in the app first.')
  }
  const data = await authedFetch('/entries')
  return data.entries || []
}

async function fetchCredentials(id) {
  return authedFetch(`/entries/${encodeURIComponent(id)}/credentials`)
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'query') {
    fetchEntries()
      .then(entries => sendResponse({ entries }))
      .catch(err => sendResponse({ error: err.message }))
    return true
  }

  if (message.type === 'queryForDomain') {
    fetchEntries()
      .then(entries => {
        const matched = entries.filter(e => matchesDomain(e.url, message.domain))
        sendResponse({ entries: matched })
      })
      .catch(err => sendResponse({ error: err.message }))
    return true
  }

  if (message.type === 'getCredentials') {
    fetchCredentials(message.id)
      .then(credentials => sendResponse({ credentials }))
      .catch(err => sendResponse({ error: err.message }))
    return true
  }

  if (message.type === 'fill') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, message)
      }
    })
  }
})
```

- [ ] **Step 3: 修改 `extension/content.js` 的气泡渲染**

把第 151-180 行的 `entries.forEach(...)` 整块替换为：

```js
  entries.forEach(entry => {
    const item = document.createElement('div')
    item.className = 'entry'
    item.innerHTML = `
      <div class="icon"></div>
      <div class="info">
        <div class="title"></div>
        <div class="username"></div>
      </div>
      <div class="actions">
        <button class="action-btn action-user" title="Fill username">👤</button>
        <button class="action-btn action-pass" title="Fill password">🔑</button>
      </div>
    `
    // Vault strings go through textContent so imported entries cannot inject markup.
    item.querySelector('.icon').textContent = entry.title.charAt(0).toUpperCase()
    item.querySelector('.title').textContent = entry.title
    item.querySelector('.username').textContent = entry.username || ''

    const withCredentials = async (apply) => {
      const res = await chrome.runtime.sendMessage({ type: 'getCredentials', id: entry.id })
      if (res?.error || !res?.credentials) return
      apply(res.credentials)
      removeBubble()
    }

    item.querySelector('.action-user').addEventListener('click', (e) => {
      e.stopPropagation()
      withCredentials(c => setInputValue(input, c.username))
    })
    item.querySelector('.action-pass').addEventListener('click', (e) => {
      e.stopPropagation()
      withCredentials(c => setInputValue(input, c.password))
    })
    item.addEventListener('click', () => {
      withCredentials(c => fillCredentials(c.username, c.password, input))
    })
    bubble.appendChild(item)
  })
```

- [ ] **Step 4: 修改 `extension/popup/popup.js` 的渲染与点击**

把第 51-70 行的 `matched.forEach(...)` 整块替换为：

```js
      matched.forEach(entry => {
        const item = document.createElement('div')
        item.className = 'entry-item'
        item.innerHTML = `
          <div class="entry-icon"></div>
          <div class="entry-info">
            <div class="entry-title"></div>
            <div class="entry-username"></div>
          </div>
        `
        item.querySelector('.entry-icon').textContent = entry.title.charAt(0).toUpperCase()
        item.querySelector('.entry-title').textContent = entry.title
        item.querySelector('.entry-username').textContent = entry.username || ''

        item.addEventListener('click', () => {
          chrome.runtime.sendMessage({ type: 'getCredentials', id: entry.id }, (res) => {
            if (res?.credentials) {
              chrome.runtime.sendMessage({
                type: 'fill',
                username: res.credentials.username,
                password: res.credentials.password
              })
            }
            window.close()
          })
        })
        entriesEl.appendChild(item)
      })
```

- [ ] **Step 5: 给 preload 补上 token 通道**

在 `src/shared/types.ts` 的 `IPC` 常量里 `SYNC_CLEAR_CONFIG: 'sync:clearConfig'` 后追加一行（注意补逗号）：

```ts
  EXTENSION_TOKEN: 'extension:token'
```

在 `PasswordManagerAPI` 接口末尾追加：

```ts
  extensionToken(): Promise<string>
```

在 `src/preload/index.ts` 的 `IPC` 常量同样追加 `EXTENSION_TOKEN: 'extension:token'`，并在 `contextBridge.exposeInMainWorld('api', {...})` 对象末尾追加：

```ts
  extensionToken: () =>
    ipcRenderer.invoke(IPC.EXTENSION_TOKEN)
```

修改 `src/main/ipc.ts`：把 `registerIpcHandlers` 签名改为三参数，并在函数体末尾（最后一个 `ipcMain.handle` 之后）追加：

```ts
export function registerIpcHandlers(
  vault: VaultManager,
  quickPanel: QuickPanelManager,
  getExtensionToken: () => string
): void {
  // ... 既有 handlers 保持不变 ...

  ipcMain.handle(IPC.EXTENSION_TOKEN, async () => getExtensionToken())
}
```

修改 `src/main/index.ts` 里的调用为：

```ts
  registerIpcHandlers(vault, quickPanel, () => apiServer?.token ?? '')
```

- [ ] **Step 6: 手工验证扩展链路**

先切回 Electron ABI（**关键，否则应用起不来**）：

```bash
pnpm rebuild:electron && EXTENSION_ORIGINS=chrome-extension://<your-extension-id> pnpm dev
```

在 Chrome `chrome://extensions` 打开开发者模式，加载 `extension/` 目录，记下扩展 ID，填入上面的 `EXTENSION_ORIGINS`。然后在应用内解锁保险库，打开任意登录页聚焦输入框。

Expected:
1. 气泡出现，且只列出与当前域名匹配的条目。
2. 点击 🔑 后密码被填入目标输入框。
3. DevTools → Network 里 `/entries` 响应体**不含** `password` 字段。
4. `/entries/<id>/credentials` 请求带 `Authorization: Bearer ...` 头。

若 `/token` 返回 403，说明 Chrome 未按预期发送 `Origin`。打开 DevTools → Network → `/token` → Request Headers，确认是否有 `Origin: chrome-extension://<id>`；若缺失，把该扩展 ID 加入 `allowedOrigins` 白名单不适用，应改为在 `extension/manifest.json` 中设置 `"key"` 字段固定扩展 ID，并在验收记录里注明该限制。

- [ ] **Step 7: Commit**

```bash
git add extension/ src/preload/index.ts src/main/ipc.ts src/main/index.ts src/shared/types.ts
git commit -m "feat(extension): authenticate with a bearer token and fetch credentials on demand"
```

---

### Task 6: 端到端验证与旧库升级演练

**Files:**
- Create: `docs/superpowers/plans/2026-11-04-phase1-verification.md`

**Interfaces:**
- Consumes: 全部前置 Task
- Produces: 一份可复现的验收记录

- [ ] **Step 1: 全量测试 + 类型检查（切回 Node ABI）**

```bash
pnpm rebuild:node && pnpm test && pnpm typecheck
```

Expected:
- `Tests  68 passed (68)`
- `typecheck` 报错条数与 Task 0 Step 6 记录的**基线一致（6 条）**，不新增。

若有新增错误，先修掉再继续。

- [ ] **Step 2: 备份真实旧库**

```bash
DB="$HOME/Library/Application Support/password-manager/vault.db"
[ -f "$DB" ] || DB="$HOME/Library/Application Support/Password Manager/vault.db"
[ -f "$DB" ] && cp "$DB" /tmp/vault-backup.db && echo "backed up: $DB" || echo "no historical vault found"
```

若输出 `no historical vault found`，跳过 Step 3 与 Step 4，在验收记录里注明「本机无历史库，升级路径由 `tests/main/database.test.ts` 的迁移用例覆盖」。

- [ ] **Step 3: 演练旧库升级（切回 Electron ABI）**

```bash
pnpm rebuild:electron && pnpm dev
```

Expected: 应用启动后要求输入主密码；输入**旧主密码**后成功解锁；条目列表完整；随机点开 3 条，用户名/密码与升级前一致；任意编辑其中一条并保存（触发重写）。

- [ ] **Step 4: 确认磁盘上已无解密材料**

```bash
sqlite3 /tmp/vault-backup.db "select key, substr(value,1,20) from crypto_config where key in ('password_hash','salt')"
sqlite3 /tmp/vault-backup.db "select id, enc_version, substr(password,1,4) from vault_entries"
```

Expected:
- `password_hash` 的值以 `pmv1:` 开头
- 被编辑过的那条 `enc_version = 2` 且 `password` 以 `pm1:` 开头
- 未被编辑的条目仍为 `enc_version = 1`（预期，下次编辑时自动迁移）

- [ ] **Step 5: 确认 HTTP 通路已封堵**

保持应用运行且保险库解锁，在任意普通网页的控制台执行：

```js
fetch('http://127.0.0.1:18945/entries').then(r => console.log('status', r.status)).catch(e => console.log('blocked', e.message))
```

Expected: `status 401`（无 token）或 `403`（Origin 不在白名单）。**绝不能是 200。**

再验证通配 CORS 已消失：

```js
fetch('http://127.0.0.1:18945/status').then(r => console.log(r.headers.get('access-control-allow-origin')))
```

Expected: 打印 `null`（普通网页 Origin 不在白名单，不返回该头）。

- [ ] **Step 6: 写验收记录并提交**

把 Step 1-5 的实际输出整理进 `docs/superpowers/plans/2026-11-04-phase1-verification.md`：

```markdown
# 第一阶段验收记录

日期：YYYY-MM-DD
Node：vX.Y.Z
类型错误基线：6（Task 0 Step 6）

## 1. 测试与类型检查
<pnpm test 摘要 + typecheck 错误条数>

## 2. 旧库升级
<是否有历史库 / 解锁结果 / 条目抽查结果>

## 3. 磁盘材料检查
<sqlite3 两条命令的实际输出>

## 4. HTTP 通路
</entries 返回码 / access-control-allow-origin 值>

## 5. 扩展链路
<气泡是否出现 / 密码是否填入 / 列表是否含 password 字段>

## 结论
- [ ] 缺陷 1（校验值即密钥）已消除
- [ ] 缺陷 2（HTTP 无鉴权）已消除
- [ ] 缺陷 3（nonce 复用）已消除
- [ ] 旧库升级无损
```

```bash
git add docs/superpowers/plans/2026-11-04-phase1-verification.md
git commit -m "docs: record phase 1 security hardening verification"
```

---

## 自检清单（Self-Review）

**1. 规格覆盖**

| 缺陷 | 修复任务 | 验证位置 |
|---|---|---|
| 缺陷 1：`password_hash` 即 AES 密钥 | Task 1（HKDF 双密钥）+ Task 3（`VaultManager` 只持 `encKey`） | `vault.test.ts`「never persists anything usable as an AES key」；Task 6 Step 4 |
| 缺陷 2：HTTP 无鉴权 + CORS 通配 | Task 4（`ApiServer`）+ Task 5（扩展带 token） | `api-server.test.ts` 12 条；Task 6 Step 5 |
| 缺陷 3：GCM nonce 复用 | Task 1（`pm1:` 信封）+ Task 3（三个字段各自加密） | `crypto.test.ts`「distinct nonce」；`vault.test.ts`「distinct nonce per field」 |
| 旧库不丢数据 | Task 2（`user_version` 迁移）+ Task 1/3（`decryptField` 兼容旧格式） | `database.test.ts` 迁移用例；`vault.test.ts` legacy 用例；Task 6 Step 3 |

**2. 占位符扫描**：无 TBD / TODO / "类似 Task N" / "适当处理错误"。每个改动步骤都给出了完整代码。

**3. 类型一致性核对**
- `VaultKeys { encKey: Buffer; verifier: string }` — Task 1 定义，Task 3 使用，字段名一致。
- `deriveVaultKeys(masterPassword, salt): Promise<VaultKeys>` — Task 3 的 `create`/`unlock`/`changeMasterPassword` 三处调用签名一致。
- `encryptField(plaintext, key): string` — Task 3 三个字段调用均不传 nonce（nonce 由函数内部生成）。
- `decryptField(payload, key, legacyNonce?)` — Task 3 `decryptRow` 与 Task 1 legacy 用例传参一致。
- `DatabaseManager.transaction<T>(fn): T` / `setConfigMany(pairs)` — Task 2 定义，Task 3 的 `changeMasterPassword` 使用一致。
- `EntryInsert.enc_version?: number` — Task 2 设为可选并 `?? 1` 兜底；Task 3 显式传 `2`，legacy 测试传 `1`，均一致。
- `ApiServer.token` — Task 4 定义，Task 5 Step 5 通过闭包 `() => apiServer?.token ?? ''` 读取。
- `VaultSource` 三方法 — `VaultManager` 的 `getStatus`/`listEntries`/`getEntry` 签名与之逐字匹配。

**4. 明确不在本阶段范围（留给后续阶段，避免实施者误以为遗漏）**
- `typecheck` 的 6 条既有错误（错误 import 路径、`sync.ts:124` 类型收窄、`SyncDialog.tsx:75` 参数不匹配）→ 第三阶段。
- 同步逻辑（WAL checkpoint、整库覆盖、salt 冲突）→ 第二阶段。本阶段改动不影响它：`decryptField` 兼容旧格式，`listEntries` 按 `enc_version` 分支。
- 扩展 ID 目前靠 `EXTENSION_ORIGINS` 环境变量注入；正式发布应写入 `extension/manifest.json` 的 `key` 字段固定 ID。
- `unlock()` 的 4 次 Argon2id 运算（约 0.6-1.2s）本阶段接受，优化延后。
