import { ipcMain } from 'electron'
import { IPC } from '../shared/types'
import type { VaultEntryInput } from '../shared/types'
import { VaultManager } from './vault'
import { fillText, getForegroundWindow, setForegroundWindow } from './fill'
import { QuickPanelManager } from './quick-panel'

export function registerIpcHandlers(vault: VaultManager, quickPanel: QuickPanelManager): void {
  // Vault lifecycle
  ipcMain.handle(IPC.VAULT_CREATE, async (_event, masterPassword: string) => {
    await vault.create(masterPassword)
  })

  ipcMain.handle(IPC.VAULT_UNLOCK, async (_event, masterPassword: string) => {
    return vault.unlock(masterPassword)
  })

  ipcMain.handle(IPC.VAULT_LOCK, async () => {
    vault.lock()
    quickPanel.destroy()
  })

  ipcMain.handle(IPC.VAULT_STATUS, async () => {
    return vault.getStatus()
  })

  // Entry CRUD
  ipcMain.handle(IPC.ENTRY_LIST, async () => {
    return vault.listEntries()
  })

  ipcMain.handle(IPC.ENTRY_GET, async (_event, id: string) => {
    return vault.getEntry(id)
  })

  ipcMain.handle(IPC.ENTRY_CREATE, async (_event, data: VaultEntryInput) => {
    return vault.addEntry(data)
  })

  ipcMain.handle(IPC.ENTRY_UPDATE, async (_event, id: string, data: VaultEntryInput) => {
    return vault.updateEntry(id, data)
  })

  ipcMain.handle(IPC.ENTRY_DELETE, async (_event, id: string) => {
    return vault.deleteEntry(id)
  })

  ipcMain.handle(IPC.ENTRY_SEARCH, async (_event, query: string) => {
    return vault.searchEntries(query)
  })

  // Settings
  ipcMain.handle(IPC.SETTINGS_CHANGE_PASSWORD, async (_event, oldPwd: string, newPwd: string) => {
    return vault.changeMasterPassword(oldPwd, newPwd)
  })

  // Quick Panel Fill
  ipcMain.handle(IPC.QUICKPANEL_FILL_PASSWORD, async (_event, id: string) => {
    const entry = await vault.getEntry(id)
    if (!entry) throw new Error('Entry not found')
    const prevWindow = quickPanel.getPreviousForegroundWindow()
    quickPanel.hide()
    if (prevWindow) {
      await setForegroundWindow(prevWindow)
    }
    return fillText(entry.password)
  })

  ipcMain.handle(IPC.QUICKPANEL_FILL_USERNAME, async (_event, id: string) => {
    const entry = await vault.getEntry(id)
    if (!entry) throw new Error('Entry not found')
    const prevWindow = quickPanel.getPreviousForegroundWindow()
    quickPanel.hide()
    if (prevWindow) {
      await setForegroundWindow(prevWindow)
    }
    return fillText(entry.username)
  })
}
