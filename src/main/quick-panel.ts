import { BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { getForegroundWindow } from './fill'

export class QuickPanelManager {
  private window: BrowserWindow | null = null
  private preloadPath: string
  private rendererUrl: string | undefined
  private previousForegroundWindow: string | null = null

  constructor(preloadPath: string, rendererUrl?: string) {
    this.preloadPath = preloadPath
    this.rendererUrl = rendererUrl
  }

  private createWindow(): BrowserWindow {
    const { width, height } = screen.getPrimaryDisplay().workAreaSize
    const winWidth = 400
    const winHeight = 500

    const win = new BrowserWindow({
      width: winWidth,
      height: winHeight,
      x: Math.round((width - winWidth) / 2),
      y: Math.round((height - winHeight) / 2),
      frame: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      show: false,
      webPreferences: {
        preload: this.preloadPath,
        contextIsolation: true,
        nodeIntegration: false
      }
    })

    win.on('blur', () => {
      win.hide()
    })

    if (this.rendererUrl) {
      win.loadURL(`${this.rendererUrl}#/quick-panel`)
    } else {
      win.loadFile(join(__dirname, '../renderer/index.html'), {
        hash: '/quick-panel'
      })
    }

    return win
  }

  async toggle(): Promise<void> {
    if (this.window && this.window.isVisible()) {
      this.window.hide()
    } else {
      await this.show()
    }
  }

  async show(): Promise<void> {
    // Save the current foreground window before showing the panel
    try {
      this.previousForegroundWindow = await getForegroundWindow()
      console.log('[quick-panel] Saved foreground window:', this.previousForegroundWindow)
    } catch (err) {
      console.warn('[quick-panel] Failed to get foreground window:', err)
      this.previousForegroundWindow = null
    }

    if (!this.window) {
      this.window = this.createWindow()
    }
    this.window.show()
    this.window.focus()
  }

  hide(): void {
    if (this.window) {
      this.window.hide()
    }
  }

  destroy(): void {
    if (this.window) {
      this.window.destroy()
      this.window = null
    }
    this.previousForegroundWindow = null
  }

  isVisible(): boolean {
    return this.window?.isVisible() ?? false
  }

  getWindow(): BrowserWindow | null {
    return this.window
  }

  getPreviousForegroundWindow(): string | null {
    return this.previousForegroundWindow
  }
}
