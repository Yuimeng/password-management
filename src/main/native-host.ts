import { DatabaseManager } from './database'
import { VaultManager } from './vault'
import { join } from 'path'
import { app } from 'electron'

function readMessage(): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let totalLength = 0

    process.stdin.on('data', (chunk: Buffer) => {
      chunks.push(chunk)
      totalLength += chunk.length

      if (totalLength >= 4) {
        const header = Buffer.concat(chunks).slice(0, 4)
        const messageLength = header.readUInt32LE(0)

        if (totalLength >= 4 + messageLength) {
          const fullBuffer = Buffer.concat(chunks)
          const json = fullBuffer.slice(4, 4 + messageLength).toString('utf8')
          resolve(JSON.parse(json))
        }
      }
    })

    process.stdin.on('error', reject)
    process.stdin.on('end', () => reject(new Error('stdin closed')))
  })
}

function sendMessage(message: any): void {
  const json = JSON.stringify(message)
  const buffer = Buffer.from(json, 'utf8')
  const header = Buffer.alloc(4)
  header.writeUInt32LE(buffer.length, 0)
  process.stdout.write(Buffer.concat([header, buffer]))
}

async function main() {
  const dbPath = join(app.getPath('userData'), 'vault.db')
  const db = new DatabaseManager(dbPath)
  const vault = new VaultManager(db)

  while (true) {
    try {
      const message = await readMessage()

      if (message.type === 'query') {
        const status = vault.getStatus()
        if (!status.unlocked) {
          sendMessage({ type: 'error', message: 'Vault is locked' })
          continue
        }
        const entries = await vault.listEntries()
        sendMessage({ type: 'entries', entries })
      }
    } catch (err) {
      break
    }
  }

  db.close()
}

main()
