import { app, BrowserWindow, globalShortcut, Tray, Menu } from 'electron'
import { join } from 'path'
import { createServer, IncomingMessage, ServerResponse } from 'http'
import { DatabaseManager } from './database'
import { VaultManager } from './vault'
import { registerIpcHandlers } from './ipc'
import { QuickPanelManager } from './quick-panel'
import { SyncManager } from './sync'
import { registerSyncIpcHandlers } from './sync-ipc'

let db: DatabaseManager
let vault: VaultManager
let apiServer: ReturnType<typeof createServer> | null = null
let quickPanel: QuickPanelManager
let sync: SyncManager
let tray: Tray | null = null
let isQuitting = false

function showOrCreateWindow() {
  const wins = BrowserWindow.getAllWindows()
  if (wins.length > 0) {
    wins[0].show()
    wins[0].focus()
  } else {
    createWindow()
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.removeMenu()

  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault()
      win.hide()
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createTray() {
  const iconPath = app.isPackaged
    ? join(process.resourcesPath, 'icon.ico')
    : join(__dirname, '../../build/icon.ico')
  try {
    tray = new Tray(iconPath)
  } catch (err) {
    console.error('Failed to create tray icon:', err)
    return
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '打开主窗口',
      click: () => {
        showOrCreateWindow()
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isQuitting = true
        tray?.destroy()
        app.quit()
      }
    }
  ])

  tray.setToolTip('Password Manager')
  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    showOrCreateWindow()
  })
}

const EXTENSION_PORT = 18945

function startApiServer() {
  apiServer = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    const url = new URL(req.url || '/', `http://localhost:${EXTENSION_PORT}`)

    try {
      if (url.pathname === '/status' && req.method === 'GET') {
        const status = vault.getStatus()
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(status))
        return
      }

      if (url.pathname === '/entries' && req.method === 'GET') {
        const status = vault.getStatus()
        if (!status.unlocked) {
          res.writeHead(403, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Vault is locked' }))
          return
        }
        const entries = await vault.listEntries()
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ entries }))
        return
      }

      res.writeHead(404, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'Not found' }))
    } catch (err: any) {
      res.writeHead(500, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: err.message || 'Internal error' }))
    }
  })

  apiServer.listen(EXTENSION_PORT, '127.0.0.1', () => {
    console.log(`Extension API server listening on http://127.0.0.1:${EXTENSION_PORT}`)
  })

  apiServer.on('error', (err) => {
    console.error('Extension API server error:', err)
  })
}

app.whenReady().then(() => {
  const dbPath = join(app.getPath('userData'), 'vault.db')
  db = new DatabaseManager(dbPath)
  vault = new VaultManager(db)
  sync = new SyncManager(db, dbPath)
  const preloadPath = join(__dirname, '../preload/index.js')
  quickPanel = new QuickPanelManager(preloadPath, process.env.ELECTRON_RENDERER_URL)
  registerIpcHandlers(vault, quickPanel)
  registerSyncIpcHandlers(sync)
  startApiServer()
  createTray()
  createWindow()

  globalShortcut.register('CommandOrControl+Shift+Space', async () => {
    const status = vault.getStatus()
    if (!status.initialized) return

    if (!status.unlocked) {
      quickPanel.destroy()
      showOrCreateWindow()
      return
    }

    await quickPanel.toggle()
  })
})

app.on('window-all-closed', () => {
  globalShortcut.unregisterAll()
  apiServer?.close()
  db?.close()
  app.quit()
})

app.on('before-quit', () => {
  isQuitting = true
  tray?.destroy()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})
